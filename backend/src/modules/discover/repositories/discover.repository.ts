import { Injectable } from "@nestjs/common";
import { ModuleType, Prisma } from "@prisma/client";
import { PrismaService } from "@/infra/prisma/prisma.service";

@Injectable()
export class DiscoverRepository {
  constructor(private readonly prisma: PrismaService) {}

  async searchByModule(ownerUserId: string, module: ModuleType, keyword?: string) {
    return this.prisma.contentItem.findMany({
      where: {
        ownerUserId,
        module,
        deletedAt: null,
        ...(keyword
          ? {
              OR: [
                { title: { contains: keyword, mode: "insensitive" } },
                { subtitle: { contains: keyword, mode: "insensitive" } }
              ]
            }
          : {})
      },
      orderBy: { updatedAt: "desc" },
      take: 30
    });
  }

  async findImportConflict(ownerUserId: string, module: ModuleType, source: string, sourceItemId: string) {
    return this.prisma.discoverImportRecord.findFirst({
      where: { ownerUserId, module, source, sourceItemId, deletedAt: null }
    });
  }

  async findImportedItemId(ownerUserId: string, module: ModuleType, source: string, sourceItemId: string) {
    const record = await this.prisma.discoverImportRecord.findFirst({
      where: { ownerUserId, module, source, sourceItemId, deletedAt: null },
      select: { importedItemId: true }
    });
    return record?.importedItemId ?? null;
  }

  async importWithOutbox(ownerUserId: string, dto: {
    module: ModuleType;
    source: string;
    sourceItemId: string;
    payload: { title: string; subtitle?: string; coverUrl?: string; summary?: string; meta?: Record<string, unknown> };
  }) {
    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const created = await tx.contentItem.create({
        data: {
          ownerUserId,
          createdByUserId: ownerUserId,
          updatedByUserId: ownerUserId,
          module: dto.module,
          title: dto.payload.title,
          subtitle: dto.payload.subtitle,
          status: "planned",
          source: dto.source,
          sourceItemId: dto.sourceItemId,
          coverUrl: dto.payload.coverUrl,
          notes: dto.payload.summary,
          metadata: (dto.payload.meta ?? {}) as Prisma.InputJsonValue,
          favorite: false
        }
      });

      const record = await tx.discoverImportRecord.create({
        data: {
          ownerUserId,
          module: dto.module,
          source: dto.source,
          sourceItemId: dto.sourceItemId,
          importedItemId: created.id,
          payloadJson: dto.payload as unknown as Prisma.InputJsonValue
        }
      });

      await tx.outboxEvent.create({
        data: {
          ownerUserId,
          eventType: "discover_imported",
          aggregateType: "discover_import_record",
          aggregateId: record.id,
          payloadJson: {
            itemId: created.id,
            module: dto.module,
            title: created.title,
            occurredAt: new Date().toISOString()
          },
          status: "pending"
        }
      });

      return { created, record };
    });
  }

  async saveSourceHealthSnapshot(ownerUserId: string, source: string, snapshot: {
    healthy: boolean;
    latencyMs: number;
    at: string;
    errorCode?: string;
  }) {
    const settings = await this.prisma.settingsProfile.findUnique({ where: { ownerUserId } });
    const current = ((settings?.discoverSourcesJson as Record<string, unknown> | null) ?? {}) as Record<string, unknown>;
    const next = {
      ...current,
      health: {
        ...((current.health as Record<string, unknown> | undefined) ?? {}),
        [source]: snapshot
      }
    } as Prisma.InputJsonValue;

    await this.prisma.settingsProfile.upsert({
      where: { ownerUserId },
      create: {
        ownerUserId,
        generalJson: {},
        appearanceJson: {},
        notificationsJson: {},
        dataBackupJson: {},
        discoverSourcesJson: next,
        accountSecurityJson: {},
        cloudStorageJson: {}
      },
      update: {
        discoverSourcesJson: next
      }
    });
  }
}
