import { Injectable } from "@nestjs/common";
import { ModuleType, Prisma } from "@prisma/client";
import { PrismaService } from "@/infra/prisma/prisma.service";
import { shouldApplyImportedEntity } from "@/modules/library/services/library-import-merge";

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

  async listFolders(ownerUserId: string, module: ModuleType) {
    const [folders, counts] = await Promise.all([
      this.prisma.libraryFolder.findMany({
        where: { ownerUserId, module, deletedAt: null },
        orderBy: [{ createdAt: "asc" }]
      }),
      this.prisma.libraryFolderItem.groupBy({
        by: ["folderId"],
        where: { ownerUserId, module, deletedAt: null },
        _count: { itemId: true }
      })
    ]);
    return { folders, counts };
  }

  async createFolder(ownerUserId: string, module: ModuleType, input: { name: string; parentId?: string }) {
    return this.prisma.libraryFolder.create({
      data: {
        ownerUserId,
        createdByUserId: ownerUserId,
        updatedByUserId: ownerUserId,
        module,
        name: input.name,
        parentId: input.parentId
      }
    });
  }

  async deleteFolder(ownerUserId: string, module: ModuleType, folderId: string, cleanupReferences = true) {
    return this.prisma.$transaction(async (tx) => {
      const folder = await tx.libraryFolder.findFirst({
        where: { id: folderId, ownerUserId, module, deletedAt: null }
      });
      if (!folder) {
        return { found: false, deleted: false };
      }

      const deletedAt = new Date();
      if (cleanupReferences) {
        await tx.libraryFolderItem.updateMany({
          where: { ownerUserId, module, folderId, deletedAt: null },
          data: { deletedAt }
        });
      }
      await tx.libraryFolder.update({
        where: { id: folderId },
        data: { deletedAt, updatedByUserId: ownerUserId }
      });
      return { found: true, deleted: true };
    });
  }

  async moveItemsToFolder(ownerUserId: string, module: ModuleType, folderId: string, itemIds: string[]) {
    const uniqueIds = Array.from(new Set(itemIds)).filter(Boolean);
    return this.prisma.$transaction(async (tx) => {
      const folder = await tx.libraryFolder.findFirst({
        where: { id: folderId, ownerUserId, module, deletedAt: null }
      });
      if (!folder || uniqueIds.length === 0) {
        return { moved: 0 };
      }
      const items = await tx.contentItem.findMany({
        where: { ownerUserId, module, id: { in: uniqueIds }, deletedAt: null },
        select: { id: true }
      });
      for (const item of items) {
        const existing = await tx.libraryFolderItem.findFirst({
          where: { ownerUserId, folderId, itemId: item.id }
        });
        if (existing) {
          await tx.libraryFolderItem.update({
            where: { id: existing.id },
            data: { deletedAt: null }
          });
        } else {
          await tx.libraryFolderItem.create({
            data: {
              ownerUserId,
              folderId,
              itemId: item.id,
              module
            }
          });
        }
      }
      await tx.libraryFolder.update({
        where: { id: folderId },
        data: {
          coverItemId: folder.coverItemId ?? items[0]?.id,
          updatedByUserId: ownerUserId
        }
      });
      return { moved: items.length };
    });
  }

  async listFolderItems(ownerUserId: string, module: ModuleType, folderId: string, opts: { page: number; pageSize: number }) {
    const where: Prisma.ContentItemWhereInput = {
      ownerUserId,
      module,
      deletedAt: null,
      folderReferences: {
        some: {
          ownerUserId,
          module,
          folderId,
          deletedAt: null
        }
      }
    };
    const [items, total] = await Promise.all([
      this.prisma.contentItem.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip: (opts.page - 1) * opts.pageSize,
        take: opts.pageSize
      }),
      this.prisma.contentItem.count({ where })
    ]);
    return { items, total };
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
      let skippedItemCount = 0;
      let skippedProgressCount = 0;
      let skippedRatingCount = 0;
      let skippedMomentCount = 0;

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
          if (shouldApplyImportedEntity(existing.updatedAt, item.updatedAt)) {
            await tx.contentItem.update({ where: { id }, data });
            itemCount += 1;
          } else {
            skippedItemCount += 1;
          }
        } else {
          await tx.contentItem.create({ data: { id, ...data } });
          itemCount += 1;
        }
      }

      for (const progress of payload.progressRecords) {
        const originalItemId = String(progress.itemId ?? "");
        const itemId = allocateItemId(originalItemId);
        if (!itemId) continue;
        const data = {
          current: Number(progress.current ?? 0),
          total: typeof progress.total === "number" ? progress.total : null,
          unit: String(progress.unit ?? "episode"),
          status: String(progress.status ?? "planned"),
          lastProgressAt: typeof progress.lastProgressAt === "string" ? new Date(progress.lastProgressAt) : null,
          updatedByUserId: ownerUserId,
          deletedAt: null
        };
        const existing = await tx.progressRecord.findUnique({ where: { ownerUserId_itemId: { ownerUserId, itemId } } });
        if (existing) {
          if (shouldApplyImportedEntity(existing.updatedAt, progress.updatedAt)) {
            await tx.progressRecord.update({
              where: { ownerUserId_itemId: { ownerUserId, itemId } },
              data
            });
            progressCount += 1;
          } else {
            skippedProgressCount += 1;
          }
        } else {
          await tx.progressRecord.create({
            data: {
              ownerUserId,
              createdByUserId: ownerUserId,
              ...data,
              itemId
            }
          });
          progressCount += 1;
        }
      }

      for (const rating of payload.ratings) {
        const originalItemId = String(rating.itemId ?? "");
        const itemId = allocateItemId(originalItemId);
        if (!itemId) continue;
        const data = {
          score: Number(rating.score ?? 0),
          updatedByUserId: ownerUserId,
          deletedAt: null
        };
        const existing = await tx.itemRating.findUnique({ where: { ownerUserId_itemId: { ownerUserId, itemId } } });
        if (existing) {
          if (shouldApplyImportedEntity(existing.updatedAt, rating.updatedAt)) {
            await tx.itemRating.update({
              where: { ownerUserId_itemId: { ownerUserId, itemId } },
              data
            });
            ratingCount += 1;
          } else {
            skippedRatingCount += 1;
          }
        } else {
          await tx.itemRating.create({
            data: {
              ownerUserId,
              createdByUserId: ownerUserId,
              ...data,
              itemId
            }
          });
          ratingCount += 1;
        }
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
          if (shouldApplyImportedEntity(existing.updatedAt, moment.updatedAt)) {
            await tx.itemMoment.update({ where: { id }, data });
            momentCount += 1;
          } else {
            skippedMomentCount += 1;
          }
        } else if (!existing) {
          await tx.itemMoment.create({ data: { id, ...data } });
          momentCount += 1;
        }
      }

      return {
        itemCount,
        progressCount,
        ratingCount,
        momentCount,
        skippedItemCount,
        skippedProgressCount,
        skippedRatingCount,
        skippedMomentCount
      };
    });
  }
}
