import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { ProviderAccountRepository } from "@/modules/cloud-provider/repositories/provider-account.repository";
import { BaiduOAuthService } from "@/modules/cloud-provider/providers/baidu/baidu-oauth.service";

@Injectable()
export class ProviderAccountService {
  constructor(
    private readonly repo: ProviderAccountRepository,
    private readonly baiduOAuth: BaiduOAuthService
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
    throw new BadRequestException(`Unsupported provider: ${providerType}`);
  }

  async pollToken(ownerUserId: string, providerType: string, deviceCode: string) {
    if (providerType === "baidu") {
      return this.baiduOAuth.pollForToken(ownerUserId, deviceCode);
    }
    throw new BadRequestException(`Unsupported provider: ${providerType}`);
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
    throw new BadRequestException(`Unsupported provider: ${providerType}`);
  }

  async listFiles(ownerUserId: string, providerType: string, dir: string) {
    const account = await this.repo.findByUserAndType(ownerUserId, providerType);
    if (!account) throw new NotFoundException("PROVIDER_ACCOUNT_NOT_FOUND");
    if (!account.accessToken) throw new BadRequestException("NO_TOKEN");

    if (providerType === "baidu") {
      return this.baiduOAuth.listFiles(account.accessToken, dir);
    }
    throw new BadRequestException(`Unsupported provider: ${providerType}`);
  }

  async refreshTokenIfNeeded(ownerUserId: string, providerType: string) {
    const account = await this.repo.findByUserAndType(ownerUserId, providerType);
    if (!account || !account.refreshToken) return null;
    if (account.tokenExpiresAt && account.tokenExpiresAt > new Date()) return null;

    if (providerType === "baidu") {
      return this.baiduOAuth.refreshAccessToken(ownerUserId, account.refreshToken);
    }
    return null;
  }
}
