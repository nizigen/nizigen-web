import { ConflictException, Injectable, InternalServerErrorException } from "@nestjs/common";
import { ProviderAccountRepository } from "@/modules/cloud-provider/repositories/provider-account.repository";

const BAIDU_DEVICE_CODE_URL = "https://openapi.baidu.com/oauth/2.0/device/code";
const BAIDU_TOKEN_URL = "https://openapi.baidu.com/oauth/2.0/token";
const BAIDU_API_BASE = "https://pan.baidu.com/rest/2.0/xpan";

/** Our registered Baidu app credentials — embedded for direct user-facing auth (device code flow) */
const BAIDU_APP_KEY = process.env.BAIDU_APP_KEY || "EVaI5x0U6lEmP125G0Su55ROEXZtItdD";
const BAIDU_SECRET_KEY = process.env.BAIDU_SECRET_KEY || "VPgfmrt8UBM5kgkeUemwRVmr5AjhFuEV";

interface DeviceCodeResponse {
  device_code: string;
  user_code: string;
  verification_url: string;
  qrcode_url: string;
  expires_in: number;
  interval: number;
}

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  scope: string;
  error?: string;
  error_description?: string;
}

@Injectable()
export class BaiduOAuthService {
  constructor(private readonly repo: ProviderAccountRepository) {}

  async startDeviceCodeFlow(ownerUserId: string) {
    const existing = await this.repo.findByUserAndType(ownerUserId, "baidu");
    if (existing?.isActive) {
      throw new ConflictException("BAIDU_ACCOUNT_ALREADY_BOUND");
    }

    const url = `${BAIDU_DEVICE_CODE_URL}?response_type=device_code&client_id=${BAIDU_APP_KEY}&scope=basic,netdisk`;
    const res = await fetch(url, { headers: { "User-Agent": "pan.baidu.com" } });
    if (!res.ok) throw new InternalServerErrorException("BAIDU_DEVICE_CODE_FAILED");

    const data = (await res.json()) as DeviceCodeResponse;
    if (!data.device_code) throw new InternalServerErrorException("BAIDU_DEVICE_CODE_INVALID");

    // Store device_code temporarily for polling
    await this.repo.upsert(ownerUserId, "baidu", {
      appKey: BAIDU_APP_KEY,
      appSecret: BAIDU_SECRET_KEY,
      providerLabel: "百度网盘",
      isActive: false,
      accessToken: JSON.stringify({
        device_code: data.device_code,
        expires_at: Date.now() + data.expires_in * 1000
      })
    });

    return {
      deviceCode: data.device_code,
      userCode: data.user_code,
      verificationUrl: data.verification_url,
      qrcodeUrl: data.qrcode_url,
      expiresIn: data.expires_in
    };
  }

  async pollForToken(ownerUserId: string, deviceCode: string) {
    const url = `${BAIDU_TOKEN_URL}?grant_type=device_token&code=${deviceCode}&client_id=${BAIDU_APP_KEY}&client_secret=${BAIDU_SECRET_KEY}`;
    const res = await fetch(url, { headers: { "User-Agent": "pan.baidu.com" } });
    const data = (await res.json()) as TokenResponse;

    if (data.error === "authorization_pending") {
      return { status: "pending" };
    }
    if (data.error === "slow_down") {
      return { status: "slow_down" };
    }
    if (data.error === "expired_token") {
      return { status: "expired" };
    }
    if (data.error) {
      return { status: "error", message: data.error_description || data.error };
    }
    if (!data.access_token) {
      return { status: "error", message: "No access_token in response" };
    }

    // Fetch user info from Baidu
    const userInfo = await this.fetchUserInfo(data.access_token);

    await this.repo.upsert(ownerUserId, "baidu", {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      tokenExpiresAt: new Date(Date.now() + (data.expires_in || 2592000) * 1000),
      tokenScope: data.scope,
      userName: (userInfo?.baidu_name as string) ?? "百度网盘用户",
      avatarUrl: (userInfo?.avatar_url as string) ?? null,
      storageUsed: userInfo?.used ? BigInt(userInfo.used as number) : undefined,
      storageCapacity: userInfo?.total ? BigInt(userInfo.total as number) : undefined,
      isActive: true,
      lastUsedAt: new Date()
    });

    return {
      status: "success",
      account: {
        providerType: "baidu",
        providerLabel: "百度网盘",
        userName: userInfo?.baidu_name ?? "百度网盘用户",
        storageUsed: userInfo?.used ? Number(userInfo.used) : null,
        storageCapacity: userInfo?.total ? Number(userInfo.total) : null
      }
    };
  }

  async refreshAccessToken(ownerUserId: string, refreshToken: string) {
    const url = `${BAIDU_TOKEN_URL}?grant_type=refresh_token&refresh_token=${refreshToken}&client_id=${BAIDU_APP_KEY}&client_secret=${BAIDU_SECRET_KEY}`;
    const res = await fetch(url, { headers: { "User-Agent": "pan.baidu.com" } });
    const data = (await res.json()) as TokenResponse;

    if (data.error || !data.access_token) return null;

    await this.repo.upsert(ownerUserId, "baidu", {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      tokenExpiresAt: new Date(Date.now() + (data.expires_in || 2592000) * 1000),
      lastUsedAt: new Date()
    });

    return { refreshed: true };
  }

  async testConnection(accessToken: string) {
    try {
      const info = await this.fetchUserInfo(accessToken);
      return { connected: !!info?.baidu_name, userName: info?.baidu_name ?? null };
    } catch {
      return { connected: false, userName: null };
    }
  }

  async listFiles(accessToken: string, dir: string) {
    const listUrl = `${BAIDU_API_BASE}/file?method=list&access_token=${accessToken}&dir=${encodeURIComponent(dir || "/")}&order=time&desc=1&limit=50`;
    const res = await fetch(listUrl, { headers: { "User-Agent": "pan.baidu.com" } });
    const data = await res.json();

    if (data.errno !== 0) {
      throw new InternalServerErrorException(`Baidu API error: ${data.errno} ${data.errmsg || ""}`);
    }

    return {
      items: (data.list ?? []).map((item: Record<string, unknown>) => ({
        name: item.filename,
        path: item.path,
        isDir: item.isdir === 1,
        size: Number(item.size ?? 0),
        mtime: new Date(Number(item.mtime ?? 0) * 1000).toISOString()
      })),
      hasMore: !!data.has_more,
      cursor: data.cursor ?? null
    };
  }

  private async fetchUserInfo(accessToken: string): Promise<Record<string, unknown> | null> {
    try {
      const url = `${BAIDU_API_BASE}/nas?method=uinfo&access_token=${accessToken}`;
      const res = await fetch(url, { headers: { "User-Agent": "pan.baidu.com" } });
      const data = await res.json();
      return data.errno === 0 ? data : null;
    } catch {
      return null;
    }
  }
}
