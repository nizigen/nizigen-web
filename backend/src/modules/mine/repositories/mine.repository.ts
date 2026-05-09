import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "@/infra/prisma/prisma.service";

@Injectable()
export class MineRepository {
  constructor(private readonly prisma: PrismaService) {}

  getProfile(ownerUserId: string) {
    return this.prisma.mineProfile.findUnique({ where: { ownerUserId } });
  }

  upsertProfile(ownerUserId: string, input: {
    displayName: string;
    avatarUrl?: string | null;
    headline: string;
    bio: string;
    identityTags: Prisma.InputJsonValue;
  }) {
    return this.prisma.mineProfile.upsert({
      where: { ownerUserId },
      create: {
        ownerUserId,
        displayName: input.displayName,
        avatarUrl: input.avatarUrl,
        headline: input.headline,
        bio: input.bio,
        identityTags: input.identityTags
      },
      update: {
        displayName: input.displayName,
        avatarUrl: input.avatarUrl,
        headline: input.headline,
        bio: input.bio,
        identityTags: input.identityTags
      }
    });
  }

  getSettings(ownerUserId: string) {
    return this.prisma.settingsProfile.findUnique({ where: { ownerUserId } });
  }

  upsertSettings(ownerUserId: string, input: {
    generalJson: Prisma.InputJsonValue;
    appearanceJson: Prisma.InputJsonValue;
    notificationsJson: Prisma.InputJsonValue;
    dataBackupJson: Prisma.InputJsonValue;
    discoverSourcesJson: Prisma.InputJsonValue;
    accountSecurityJson: Prisma.InputJsonValue;
    cloudStorageJson: Prisma.InputJsonValue;
  }) {
    return this.prisma.settingsProfile.upsert({
      where: { ownerUserId },
      create: {
        ownerUserId,
        generalJson: input.generalJson,
        appearanceJson: input.appearanceJson,
        notificationsJson: input.notificationsJson,
        dataBackupJson: input.dataBackupJson,
        discoverSourcesJson: input.discoverSourcesJson,
        accountSecurityJson: input.accountSecurityJson,
        cloudStorageJson: input.cloudStorageJson
      },
      update: {
        generalJson: input.generalJson,
        appearanceJson: input.appearanceJson,
        notificationsJson: input.notificationsJson,
        dataBackupJson: input.dataBackupJson,
        discoverSourcesJson: input.discoverSourcesJson,
        accountSecurityJson: input.accountSecurityJson,
        cloudStorageJson: input.cloudStorageJson
      }
    });
  }
}
