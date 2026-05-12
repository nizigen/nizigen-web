import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/infra/prisma/prisma.service";

@Injectable()
export class ProviderAccountRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUser(ownerUserId: string) {
    return this.prisma.cloudProviderAccount.findMany({
      where: { ownerUserId, deletedAt: null },
      orderBy: { boundAt: "desc" }
    });
  }

  findByUserAndType(ownerUserId: string, providerType: string) {
    return this.prisma.cloudProviderAccount.findUnique({
      where: { ownerUserId_providerType: { ownerUserId, providerType } }
    });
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
    return this.prisma.cloudProviderAccount.upsert({
      where: { ownerUserId_providerType: { ownerUserId, providerType } },
      create: { ownerUserId, providerType, ...data },
      update: data
    });
  }

  async softDelete(ownerUserId: string, providerType: string) {
    return this.prisma.cloudProviderAccount.update({
      where: { ownerUserId_providerType: { ownerUserId, providerType } },
      data: { deletedAt: new Date(), isActive: false }
    });
  }
}
