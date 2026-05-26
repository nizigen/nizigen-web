import { ConflictException, Injectable, InternalServerErrorException } from "@nestjs/common";
import { createHash } from "node:crypto";
import { ProviderAccountRepository } from "@/modules/cloud-provider/repositories/provider-account.repository";

const BAIDU_DEVICE_CODE_URL = "https://openapi.baidu.com/oauth/2.0/device/code";
const BAIDU_TOKEN_URL = "https://openapi.baidu.com/oauth/2.0/token";
const BAIDU_API_BASE = "https://pan.baidu.com/rest/2.0/xpan";
const BAIDU_PCS_BASE = "https://d.pcs.baidu.com/rest/2.0/pcs";

/** Lazily-load credentials so dot-env has time to initialize */
function baiduCreds() {
  return {
    appKey: process.env.BAIDU_APP_KEY || "",
    secretKey: process.env.BAIDU_SECRET_KEY || ""
  };
}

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
    if (existing?.isActive && !existing.deletedAt) {
      throw new ConflictException("BAIDU_ACCOUNT_ALREADY_BOUND");
    }

    const url = `${BAIDU_DEVICE_CODE_URL}?response_type=device_code&client_id=${baiduCreds().appKey}&scope=basic,netdisk`;
    const res = await fetch(url, { headers: { "User-Agent": "pan.baidu.com" } });
    if (!res.ok) throw new InternalServerErrorException("BAIDU_DEVICE_CODE_FAILED");

    const data = (await res.json()) as DeviceCodeResponse;
    if (!data.device_code) throw new InternalServerErrorException("BAIDU_DEVICE_CODE_INVALID");

    // Store device_code temporarily for polling
    await this.repo.upsert(ownerUserId, "baidu", {
      appKey: baiduCreds().appKey,
      appSecret: baiduCreds().secretKey,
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
    const url = `${BAIDU_TOKEN_URL}?grant_type=device_token&code=${deviceCode}&client_id=${baiduCreds().appKey}&client_secret=${baiduCreds().secretKey}`;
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
    const url = `${BAIDU_TOKEN_URL}?grant_type=refresh_token&refresh_token=${refreshToken}&client_id=${baiduCreds().appKey}&client_secret=${baiduCreds().secretKey}`;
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

  async uploadJson(accessToken: string, path: string, content: string) {
    const bytes = Buffer.from(content, "utf8");
    const md5 = createHash("md5").update(bytes).digest("hex");
    const blockList = JSON.stringify([md5]);
    const commonForm = {
      path,
      size: String(bytes.byteLength),
      isdir: "0",
      block_list: blockList,
      rtype: "3"
    };

    const precreate = await this.postBaiduForm(`${BAIDU_API_BASE}/file?method=precreate&access_token=${accessToken}`, {
      ...commonForm,
      autoinit: "1"
    });
    if (precreate.errno !== 0 || typeof precreate.uploadid !== "string") {
      throw new InternalServerErrorException(`Baidu precreate failed: ${precreate.errno ?? "unknown"}`);
    }

    const form = new FormData();
    form.set("file", new Blob([bytes], { type: "application/json" }), "library-backup.json");
    const uploadUrl = `${BAIDU_PCS_BASE}/superfile2?method=upload&access_token=${accessToken}&type=tmpfile&path=${encodeURIComponent(path)}&uploadid=${encodeURIComponent(precreate.uploadid)}&partseq=0`;
    const uploadRes = await fetch(uploadUrl, {
      method: "POST",
      headers: { "User-Agent": "pan.baidu.com" },
      body: form
    });
    const upload = (await uploadRes.json().catch(() => null)) as Record<string, unknown> | null;
    if (!uploadRes.ok || !upload?.md5) {
      throw new InternalServerErrorException("Baidu upload failed");
    }

    const created = await this.postBaiduForm(`${BAIDU_API_BASE}/file?method=create&access_token=${accessToken}`, {
      ...commonForm,
      uploadid: precreate.uploadid
    });
    if (created.errno !== 0) {
      throw new InternalServerErrorException(`Baidu create failed: ${created.errno ?? "unknown"}`);
    }

    return {
      path,
      size: bytes.byteLength,
      fsId: created.fs_id ?? null,
      md5
    };
  }

  async downloadJson(accessToken: string, path: string) {
    const url = `${BAIDU_PCS_BASE}/file?method=download&access_token=${accessToken}&path=${encodeURIComponent(path)}`;
    const res = await fetch(url, { headers: { "User-Agent": "pan.baidu.com" } });
    if (!res.ok) {
      throw new InternalServerErrorException("Baidu download failed");
    }
    return res.text();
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

  private async postBaiduForm(url: string, fields: Record<string, string>) {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        "User-Agent": "pan.baidu.com"
      },
      body: new URLSearchParams(fields).toString()
    });
    return (await res.json().catch(() => ({}))) as Record<string, unknown>;
  }
}
