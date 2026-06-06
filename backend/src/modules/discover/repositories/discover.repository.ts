import { Injectable } from "@nestjs/common";
import { ModuleType, Prisma } from "@prisma/client";
import { PrismaService } from "@/infra/prisma/prisma.service";
import { readCalendarScheduleMeta } from "@/modules/discover/services/calendar-schedule-meta";

function readRecurrence(meta: Record<string, unknown> | undefined): string | undefined {
  if (!meta) {
    return undefined;
  }
  const raw = meta.nextAiringEpisode;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return undefined;
  }
  const row = raw as Record<string, unknown>;
  return typeof row.recurrence === "string" ? row.recurrence : undefined;
}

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
      where: { ownerUserId, module, source, sourceItemId }
    });
  }

  async findImportedItemId(ownerUserId: string, module: ModuleType, source: string, sourceItemId: string) {
    const record = await this.prisma.discoverImportRecord.findFirst({
      where: { ownerUserId, module, source, sourceItemId, deletedAt: null },
      select: { importedItemId: true }
    });
    return record?.importedItemId ?? null;
  }

  async getComicSourceAccount(ownerUserId: string, source: string) {
    const settings = await this.prisma.settingsProfile.findUnique({
      where: { ownerUserId },
      select: { discoverSourcesJson: true }
    });
    const discover = (settings?.discoverSourcesJson as Record<string, unknown> | null) ?? {};
    const comic = discover.comic && typeof discover.comic === "object" ? discover.comic as Record<string, unknown> : {};
    const accounts = comic.accounts && typeof comic.accounts === "object" ? comic.accounts as Record<string, unknown> : {};
    const account = accounts[source];
    return account && typeof account === "object" ? account as Record<string, unknown> : null;
  }

  async savePreviewCache(ownerUserId: string, hit: {
    module: ModuleType;
    source: string;
    sourceItemId: string;
    title: string;
    subtitle?: string | null;
    coverUrl?: string | null;
    summary?: string | null;
    tags?: string[];
    score?: number | null;
    releaseDate?: string | null;
    meta?: Record<string, unknown>;
  }) {
    const settings = await this.prisma.settingsProfile.findUnique({ where: { ownerUserId } });
    const current = ((settings?.discoverSourcesJson as Record<string, unknown> | null) ?? {}) as Record<string, unknown>;
    const previewCache = ((current.previewCache as Record<string, unknown> | undefined) ?? {}) as Record<string, unknown>;
    const key = `${hit.module}:${hit.source}:${hit.sourceItemId}`;
    const next = {
      ...current,
      previewCache: {
        ...previewCache,
        [key]: {
          ...hit,
          cachedAt: new Date().toISOString()
        }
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

  async getPreviewCache(ownerUserId: string, module: ModuleType, source: string, sourceItemId: string) {
    const settings = await this.prisma.settingsProfile.findUnique({
      where: { ownerUserId },
      select: { discoverSourcesJson: true }
    });
    const current = ((settings?.discoverSourcesJson as Record<string, unknown> | null) ?? {}) as Record<string, unknown>;
    const previewCache = current.previewCache && typeof current.previewCache === "object"
      ? current.previewCache as Record<string, unknown>
      : {};
    const cached = previewCache[`${module}:${source}:${sourceItemId}`];
    if (!cached || typeof cached !== "object" || Array.isArray(cached)) {
      return null;
    }
    return cached as Record<string, unknown>;
  }

  async findImportedItem(ownerUserId: string, module: ModuleType, source: string, sourceItemId: string) {
    return this.prisma.discoverImportRecord.findFirst({
      where: { ownerUserId, module, source, sourceItemId, deletedAt: null },
      select: { id: true, importedItemId: true }
    });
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

      const schedule = readCalendarScheduleMeta(dto.payload.meta, { sourceUpdates: dto.module === "comic" });
      const recurrence = readRecurrence(dto.payload.meta);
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
            coverUrl: dto.payload.coverUrl,
            occurredAt: schedule?.occurAt ?? new Date().toISOString(),
            episodeNumber: schedule?.episodeNumber,
            episodeLabel: schedule?.episodeLabel,
            scheduleProvider: schedule?.provider ?? dto.source,
            recurrence
          },
          status: "pending"
        }
      });

      return { created, record };
    });
  }

  async refreshImportedItem(ownerUserId: string, dto: {
    itemId: string;
    recordId: string;
    module: ModuleType;
    payload: { title: string; subtitle?: string; coverUrl?: string; summary?: string; meta?: Record<string, unknown> };
  }) {
    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const item = await tx.contentItem.findFirst({
        where: {
          id: dto.itemId,
          ownerUserId,
          module: dto.module
        },
        select: {
          metadata: true,
          deletedAt: true
        }
      });
      const currentMeta = item?.metadata && typeof item.metadata === "object" ? (item.metadata as Record<string, unknown>) : {};
      await tx.contentItem.updateMany({
        where: {
          id: dto.itemId,
          ownerUserId,
          module: dto.module
        },
        data: {
          title: dto.payload.title,
          subtitle: dto.payload.subtitle,
          status: item?.deletedAt ? "planned" : undefined,
          coverUrl: dto.payload.coverUrl,
          notes: dto.payload.summary,
          metadata: {
            ...currentMeta,
            ...(dto.payload.meta ?? {})
          } as Prisma.InputJsonValue,
          deletedAt: null,
          updatedByUserId: ownerUserId
        }
      });
      await tx.discoverImportRecord.updateMany({
        where: {
          id: dto.recordId,
          ownerUserId
        },
        data: {
          importedItemId: dto.itemId,
          deletedAt: null,
          payloadJson: dto.payload as unknown as Prisma.InputJsonValue
        }
      });
    });
  }

  async enqueueCalendarScheduleForImportedItem(ownerUserId: string, dto: {
    module: ModuleType;
    source: string;
    sourceItemId: string;
    importedItemId: string;
    title: string;
    coverUrl?: string;
    meta?: Record<string, unknown>;
  }) {
    const record = await this.findImportedItem(ownerUserId, dto.module, dto.source, dto.sourceItemId);
    const aggregateId = record?.id;
    if (!aggregateId) {
      return;
    }

    const schedule = readCalendarScheduleMeta(dto.meta, { sourceUpdates: dto.module === "comic" });
    const recurrence = readRecurrence(dto.meta);
    await this.prisma.outboxEvent.create({
      data: {
        ownerUserId,
        eventType: "discover_imported",
        aggregateType: "discover_import_record",
        aggregateId,
        payloadJson: {
          itemId: dto.importedItemId,
          module: dto.module,
          title: dto.title,
          coverUrl: dto.coverUrl,
          occurredAt: schedule?.occurAt ?? new Date().toISOString(),
          episodeNumber: schedule?.episodeNumber,
          episodeLabel: schedule?.episodeLabel,
          scheduleProvider: schedule?.provider ?? dto.source,
          recurrence
        },
        status: "pending"
      }
    });
  }

  async updateImportedMetadata(ownerUserId: string, itemId: string, metadataPatch: Record<string, unknown>) {
    const item = await this.prisma.contentItem.findFirst({
      where: {
        id: itemId,
        ownerUserId,
        deletedAt: null
      },
      select: {
        metadata: true
      }
    });

    const current = item?.metadata && typeof item.metadata === "object" ? (item.metadata as Record<string, unknown>) : {};
    const next = {
      ...current,
      ...metadataPatch
    } as Prisma.InputJsonValue;

    await this.prisma.contentItem.updateMany({
      where: {
        id: itemId,
        ownerUserId,
        deletedAt: null
      },
      data: {
        metadata: next
      }
    });
  }

  async upsertImportedProgressTotal(ownerUserId: string, itemId: string, input: { total: number; unit: string; status: string }) {
    if (!Number.isFinite(input.total) || input.total <= 0) {
      return;
    }

    const current = await this.prisma.progressRecord.findUnique({
      where: { ownerUserId_itemId: { ownerUserId, itemId } }
    });
    if (current) {
      await this.prisma.progressRecord.update({
        where: { ownerUserId_itemId: { ownerUserId, itemId } },
        data: {
          total: input.total,
          unit: input.unit,
          deletedAt: null,
          updatedByUserId: ownerUserId
        }
      });
      return;
    }

    await this.prisma.progressRecord.create({
      data: {
        ownerUserId,
        createdByUserId: ownerUserId,
        updatedByUserId: ownerUserId,
        itemId,
        current: 0,
        total: input.total,
        unit: input.unit,
        status: input.status,
        lastProgressAt: new Date()
      }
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
