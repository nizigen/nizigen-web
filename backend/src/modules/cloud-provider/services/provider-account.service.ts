import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { ProviderAccountRepository } from "@/modules/cloud-provider/repositories/provider-account.repository";
import { BaiduOAuthService } from "@/modules/cloud-provider/providers/baidu/baidu-oauth.service";
import { GoogleDriveOAuthService } from "@/modules/cloud-provider/providers/google/google-drive-oauth.service";

export function buildWebDavUrl(endpoint: string, path: string) {
  const base = endpoint.replace(/\/+$/, "");
  const cleanPath = path.replace(/^\/+/, "");
  if (!base.startsWith("https://") && !base.startsWith("http://localhost") && !base.startsWith("http://127.0.0.1")) {
    throw new BadRequestException("WEBDAV_HTTPS_REQUIRED");
  }
  return `${base}/${cleanPath.split("/").map(encodeURIComponent).join("/")}`;
}

@Injectable()
export class ProviderAccountService {
  constructor(
    private readonly repo: ProviderAccountRepository,
    private readonly baiduOAuth: BaiduOAuthService,
    private readonly googleDriveOAuth: GoogleDriveOAuthService
  ) {}

  async listAccounts(ownerUserId: string) {
    const accounts = await this.repo.findByUser(ownerUserId);
    return accounts.map((a) => ({
      id: a.id,
      providerType: a.providerType,
      providerLabel: a.providerLabel ?? a.providerType,
      userName: a.userName,
      avatarUrl: a.avatarUrl,
      storageUsed: a.storageUsed ? Number(a.storageUsed) : null,
      storageCapacity: a.storageCapacity ? Number(a.storageCapacity) : null,
      isActive: a.isActive,
      boundAt: a.boundAt.toISOString(),
      lastUsedAt: a.lastUsedAt?.toISOString() ?? null,
      tokenExpired: a.tokenExpiresAt ? a.tokenExpiresAt < new Date() : true
    }));
  }

  async startAuth(ownerUserId: string, providerType: string) {
    if (providerType === "baidu") {
      return this.baiduOAuth.startDeviceCodeFlow(ownerUserId);
    }
    if (providerType === "google-drive") {
      return this.googleDriveOAuth.startAuth(ownerUserId);
    }
    throw new BadRequestException(`Unsupported provider: ${providerType}`);
  }

  async pollToken(ownerUserId: string, providerType: string, deviceCode: string) {
    if (providerType === "baidu") {
      return this.baiduOAuth.pollForToken(ownerUserId, deviceCode);
    }
    if (providerType === "google-drive") {
      return { status: "unsupported_flow", message: "Google Drive uses browser OAuth callback." };
    }
    throw new BadRequestException(`Unsupported provider: ${providerType}`);
  }

  async handleGoogleDriveCallback(code: string | undefined, state: string | undefined) {
    return this.googleDriveOAuth.handleCallback(code, state);
  }

  async unlinkAccount(ownerUserId: string, providerType: string) {
    const existing = await this.repo.findByUserAndType(ownerUserId, providerType);
    if (!existing) throw new NotFoundException("PROVIDER_ACCOUNT_NOT_FOUND");
    await this.repo.softDelete(ownerUserId, providerType);
    return { unlinked: true, providerType };
  }

  async testConnection(ownerUserId: string, providerType: string) {
    const account = await this.repo.findByUserAndType(ownerUserId, providerType);
    if (!account) throw new NotFoundException("PROVIDER_ACCOUNT_NOT_FOUND");
    if (!account.accessToken) throw new BadRequestException("NO_TOKEN");

    if (providerType === "baidu") {
      return this.baiduOAuth.testConnection(account.accessToken);
    }
    if (providerType === "google-drive") {
      return this.googleDriveOAuth.testConnection(ownerUserId, account);
    }
    throw new BadRequestException(`Unsupported provider: ${providerType}`);
  }

  async listFiles(ownerUserId: string, providerType: string, dir: string) {
    const account = await this.repo.findByUserAndType(ownerUserId, providerType);
    if (!account) throw new NotFoundException("PROVIDER_ACCOUNT_NOT_FOUND");
    if (!account.accessToken) throw new BadRequestException("NO_TOKEN");

    if (providerType === "baidu") {
      return this.baiduOAuth.listFiles(account.accessToken, dir);
    }
    if (providerType === "google-drive") {
      return this.googleDriveOAuth.listFiles(ownerUserId, account);
    }
    throw new BadRequestException(`Unsupported provider: ${providerType}`);
  }

  async uploadText(ownerUserId: string, providerType: string, path: string, content: string) {
    const account = await this.repo.findByUserAndType(ownerUserId, providerType);
    if (!account) throw new NotFoundException("PROVIDER_ACCOUNT_NOT_FOUND");
    if (!account.accessToken) throw new BadRequestException("NO_TOKEN");

    if (providerType === "baidu") {
      return this.baiduOAuth.uploadJson(account.accessToken, path, content);
    }
    if (providerType === "google-drive") {
      return this.googleDriveOAuth.uploadJson(ownerUserId, account, path, content);
    }
    throw new BadRequestException(`Unsupported provider: ${providerType}`);
  }

  async downloadText(ownerUserId: string, providerType: string, path: string) {
    const account = await this.repo.findByUserAndType(ownerUserId, providerType);
    if (!account) throw new NotFoundException("PROVIDER_ACCOUNT_NOT_FOUND");
    if (!account.accessToken) throw new BadRequestException("NO_TOKEN");

    if (providerType === "baidu") {
      return this.baiduOAuth.downloadJson(account.accessToken, path);
    }
    if (providerType === "google-drive") {
      return this.googleDriveOAuth.downloadJson(ownerUserId, account, path);
    }
    throw new BadRequestException(`Unsupported provider: ${providerType}`);
  }

  async uploadWebDav(input: { endpoint: string; username: string; password: string; path: string; content: string }) {
    const url = buildWebDavUrl(input.endpoint, input.path);
    const response = await fetch(url, {
      method: "PUT",
      headers: {
        authorization: `Basic ${Buffer.from(`${input.username}:${input.password}`, "utf8").toString("base64")}`,
        "content-type": "application/json; charset=utf-8"
      },
      body: input.content
    });
    if (!response.ok) {
      throw new BadRequestException(`WEBDAV_UPLOAD_FAILED:${response.status}`);
    }
    return {
      path: input.path,
      size: Buffer.byteLength(input.content, "utf8"),
      status: response.status
    };
  }

  async downloadWebDav(input: { endpoint: string; username: string; password: string; path: string }) {
    const url = buildWebDavUrl(input.endpoint, input.path);
    const response = await fetch(url, {
      method: "GET",
      headers: {
        authorization: `Basic ${Buffer.from(`${input.username}:${input.password}`, "utf8").toString("base64")}`
      }
    });
    if (!response.ok) {
      throw new BadRequestException(`WEBDAV_DOWNLOAD_FAILED:${response.status}`);
    }
    return response.text();
  }

  async refreshTokenIfNeeded(ownerUserId: string, providerType: string) {
    const account = await this.repo.findByUserAndType(ownerUserId, providerType);
    if (!account || !account.refreshToken) return null;
    if (account.tokenExpiresAt && account.tokenExpiresAt > new Date()) return null;

    if (providerType === "baidu") {
      return this.baiduOAuth.refreshAccessToken(ownerUserId, account.refreshToken);
    }
    if (providerType === "google-drive") {
      return this.googleDriveOAuth.refreshAccessToken(ownerUserId, account.refreshToken);
    }
    return null;
  }
}
