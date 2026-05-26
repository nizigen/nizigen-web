import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { PrismaService } from "@/infra/prisma/prisma.service";

@Injectable()
export class LibraryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listByModule(ownerUserId: string, module: ModuleType) {
    return this.prisma.contentItem.findMany({
      where: { ownerUserId, module, deletedAt: null },
      orderBy: { updatedAt: "desc" }
    });
  }

  async listRatings(ownerUserId: string) {
    return this.prisma.itemRating.findMany({ where: { ownerUserId, deletedAt: null } });
  }

  async listProgress(ownerUserId: string) {
    return this.prisma.progressRecord.findMany({ where: { ownerUserId, deletedAt: null } });
  }

  async exportAll(ownerUserId: string) {
    const [items, progressRecords, ratings, moments, albumAssets, albumFolders, albumReferences] = await Promise.all([
      this.prisma.contentItem.findMany({
        where: { ownerUserId, deletedAt: null },
        orderBy: { updatedAt: "desc" }
      }),
      this.prisma.progressRecord.findMany({
        where: { ownerUserId, deletedAt: null },
        orderBy: { updatedAt: "desc" }
      }),
      this.prisma.itemRating.findMany({
        where: { ownerUserId, deletedAt: null },
        orderBy: { updatedAt: "desc" }
      }),
      this.prisma.itemMoment.findMany({
        where: { ownerUserId, deletedAt: null },
        orderBy: { updatedAt: "desc" }
      }),
      this.prisma.albumAsset.findMany({
        where: { ownerUserId },
        orderBy: { importedAt: "desc" }
      }),
      this.prisma.albumFolder.findMany({
        where: { ownerUserId },
        orderBy: { createdAt: "asc" }
      }),
      this.prisma.albumReference.findMany({
        where: { ownerUserId },
        orderBy: { createdAt: "asc" }
      })
    ]);

    return { items, progressRecords, ratings, moments, albumAssets, albumFolders, albumReferences };
  }

  async importAll(
    ownerUserId: string,
    payload: {
      items: Array<Record<string, unknown>>;
      progressRecords: Array<Record<string, unknown>>;
      ratings: Array<Record<string, unknown>>;
      moments: Array<Record<string, unknown>>;
    },
    allocateItemId: (inputId: string) => string,
    remapItemId: (inputId: string, nextId: string) => void
  ) {
    return this.prisma.$transaction(async (tx) => {
      let itemCount = 0;
      let progressCount = 0;
      let ratingCount = 0;
      let momentCount = 0;

      for (const item of payload.items) {
        const sourceId = String(item.id ?? "");
        let id = allocateItemId(sourceId);
        const module = item.module as ModuleType;
        const existing = await tx.contentItem.findUnique({ where: { id } });
        if (existing && existing.ownerUserId !== ownerUserId) {
          id = allocateItemId(`${sourceId}:owner-conflict`);
          remapItemId(sourceId, id);
        }
        const data = {
          ownerUserId,
          createdByUserId: ownerUserId,
          updatedByUserId: ownerUserId,
          module,
          title: String(item.title ?? "Untitled"),
          subtitle: typeof item.subtitle === "string" ? item.subtitle : null,
          status: String(item.status ?? "planned"),
          source: typeof item.source === "string" ? item.source : null,
          sourceItemId: typeof item.sourceItemId === "string" ? item.sourceItemId : null,
          coverUrl: typeof item.coverUrl === "string" ? item.coverUrl : null,
          notes: typeof item.notes === "string" ? item.notes : null,
          favorite: item.favorite === true,
          metadata: (item.metadata ?? null) as never
        };

        if (existing && existing.ownerUserId === ownerUserId) {
          await tx.contentItem.update({ where: { id }, data });
        } else {
          await tx.contentItem.create({ data: { id, ...data } });
        }
        itemCount += 1;
      }

      for (const progress of payload.progressRecords) {
        const originalItemId = String(progress.itemId ?? "");
        const itemId = allocateItemId(originalItemId);
        if (!itemId) continue;
        await tx.progressRecord.upsert({
          where: { ownerUserId_itemId: { ownerUserId, itemId } },
          update: {
            current: Number(progress.current ?? 0),
            total: typeof progress.total === "number" ? progress.total : null,
            unit: String(progress.unit ?? "episode"),
            status: String(progress.status ?? "planned"),
            lastProgressAt: typeof progress.lastProgressAt === "string" ? new Date(progress.lastProgressAt) : null,
            updatedByUserId: ownerUserId,
            deletedAt: null
          },
          create: {
            ownerUserId,
            createdByUserId: ownerUserId,
            updatedByUserId: ownerUserId,
            itemId,
            current: Number(progress.current ?? 0),
            total: typeof progress.total === "number" ? progress.total : null,
            unit: String(progress.unit ?? "episode"),
            status: String(progress.status ?? "planned"),
            lastProgressAt: typeof progress.lastProgressAt === "string" ? new Date(progress.lastProgressAt) : null
          }
        });
        progressCount += 1;
      }

      for (const rating of payload.ratings) {
        const originalItemId = String(rating.itemId ?? "");
        const itemId = allocateItemId(originalItemId);
        if (!itemId) continue;
        await tx.itemRating.upsert({
          where: { ownerUserId_itemId: { ownerUserId, itemId } },
          update: {
            score: Number(rating.score ?? 0),
            updatedByUserId: ownerUserId,
            deletedAt: null
          },
          create: {
            ownerUserId,
            createdByUserId: ownerUserId,
            updatedByUserId: ownerUserId,
            itemId,
            score: Number(rating.score ?? 0)
          }
        });
        ratingCount += 1;
      }

      for (const moment of payload.moments) {
        const id = String(moment.id ?? "");
        const originalItemId = String(moment.itemId ?? "");
        const itemId = allocateItemId(originalItemId);
        if (!id || !itemId) continue;
        const existing = await tx.itemMoment.findUnique({ where: { id } });
        const data = {
          ownerUserId,
          createdByUserId: ownerUserId,
          updatedByUserId: ownerUserId,
          itemId,
          module: moment.module as ModuleType,
          contentText: typeof moment.contentText === "string" ? moment.contentText : null,
          moodTag: null,
          anchorJson: (moment.anchorJson ?? null) as never,
          deletedAt: null
        };
        if (existing && existing.ownerUserId === ownerUserId) {
          await tx.itemMoment.update({ where: { id }, data });
        } else if (!existing) {
          await tx.itemMoment.create({ data: { id, ...data } });
        }
        momentCount += 1;
      }

      return { itemCount, progressCount, ratingCount, momentCount };
    });
  }
}
