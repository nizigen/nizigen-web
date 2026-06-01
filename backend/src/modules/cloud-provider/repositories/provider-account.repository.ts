import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/infra/prisma/prisma.service";
import { decryptProviderSecret, encryptProviderSecret } from "@/modules/cloud-provider/security/provider-secret-crypto";

type ProviderAccountSecretFields = {
  appSecret: string | null;
  accessToken: string | null;
  refreshToken: string | null;
};

function encryptSecretFields<T extends Partial<ProviderAccountSecretFields>>(data: T): T {
  const next = { ...data };
  if (typeof next.appSecret === "string") {
    next.appSecret = encryptProviderSecret(next.appSecret);
  }
  if (typeof next.accessToken === "string") {
    next.accessToken = encryptProviderSecret(next.accessToken);
  }
  if (typeof next.refreshToken === "string") {
    next.refreshToken = encryptProviderSecret(next.refreshToken);
  }
  return next;
}

function decryptAccount<T extends ProviderAccountSecretFields>(account: T): T {
  return {
    ...account,
    appSecret: decryptProviderSecret(account.appSecret),
    accessToken: decryptProviderSecret(account.accessToken),
    refreshToken: decryptProviderSecret(account.refreshToken)
  };
}

@Injectable()
export class ProviderAccountRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByUser(ownerUserId: string) {
    const accounts = await this.prisma.cloudProviderAccount.findMany({
      where: { ownerUserId, deletedAt: null },
      orderBy: { boundAt: "desc" }
    });
    return accounts.map(decryptAccount);
  }

  async findByUserAndType(ownerUserId: string, providerType: string) {
    const account = await this.prisma.cloudProviderAccount.findUnique({
      where: { ownerUserId_providerType: { ownerUserId, providerType } }
    });
    return account ? decryptAccount(account) : null;
  }

  async upsert(ownerUserId: string, providerType: string, data: Partial<{
    providerLabel: string;
    appKey: string;
    appSecret: string;
    accessToken: string;
    refreshToken: string;
    tokenExpiresAt: Date;
    tokenScope: string;
    userName: string;
    avatarUrl: string;
    storageUsed: bigint;
    storageCapacity: bigint;
    isActive: boolean;
    lastUsedAt: Date;
  }>) {
    const encryptedData = encryptSecretFields(data);
    const account = await this.prisma.cloudProviderAccount.upsert({
      where: { ownerUserId_providerType: { ownerUserId, providerType } },
      create: { ownerUserId, providerType, ...encryptedData },
      update: encryptedData
    });
    return decryptAccount(account);
  }

  async softDelete(ownerUserId: string, providerType: string) {
    return this.prisma.cloudProviderAccount.update({
      where: { ownerUserId_providerType: { ownerUserId, providerType } },
      data: { deletedAt: new Date(), isActive: false }
    });
  }
}
