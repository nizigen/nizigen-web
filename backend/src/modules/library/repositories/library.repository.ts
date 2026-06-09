import { randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { FolderType, ModuleType, Prisma, RefType } from "@prisma/client";
import { PrismaService } from "@/infra/prisma/prisma.service";
import { shouldApplyImportedEntity } from "@/modules/library/services/library-import-merge";

function readString(input: unknown): string | null {
  return typeof input === "string" && input.trim() ? input : null;
}

function readDate(input: unknown): Date | null {
  if (typeof input !== "string") {
    return null;
  }
  const date = new Date(input);
  return Number.isNaN(date.getTime()) ? null : date;
}

function isUuid(input: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input);
}

function readModule(input: unknown): ModuleType | null {
  return typeof input === "string" && Object.values(ModuleType).includes(input as ModuleType) ? (input as ModuleType) : null;
}

function readFolderType(input: unknown): FolderType {
  return input === "system" || input === "custom" ? input : "custom";
}

function readRefType(input: unknown): RefType {
  return input === "system" || input === "custom" ? input : "custom";
}

@Injectable()
export class LibraryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listByModule(ownerUserId: string, module: ModuleType) {
    return this.prisma.contentItem.findMany({
      where: { ownerUserId, module, deletedAt: null },
      orderBy: { updatedAt: "desc" }
    });
  }

  async listItemsByIds(ownerUserId: string, module: ModuleType, itemIds: string[]) {
    if (itemIds.length === 0) {
      return [];
    }
    return this.prisma.contentItem.findMany({
      where: { id: { in: itemIds }, ownerUserId, module, deletedAt: null }
    });
  }

  async listRatings(ownerUserId: string) {
    return this.prisma.itemRating.findMany({ where: { ownerUserId, deletedAt: null } });
  }

  async listProgress(ownerUserId: string) {
    return this.prisma.progressRecord.findMany({ where: { ownerUserId, deletedAt: null } });
  }

  async patchItemMetadata(ownerUserId: string, itemId: string, metadataPatch: Record<string, unknown>) {
    const item = await this.prisma.contentItem.findFirst({
      where: { id: itemId, ownerUserId, deletedAt: null },
      select: { metadata: true }
    });
    const current = item?.metadata && typeof item.metadata === "object" ? (item.metadata as Record<string, unknown>) : {};
    return this.prisma.contentItem.updateMany({
      where: { id: itemId, ownerUserId, deletedAt: null },
      data: {
        metadata: {
          ...current,
          ...metadataPatch
        } as Prisma.InputJsonValue,
        updatedByUserId: ownerUserId
      }
    });
  }

  async patchItemSourceMetadata(
    ownerUserId: string,
    itemId: string,
    input: {
      title: string;
      subtitle?: string | null;
      coverUrl?: string | null;
      metadata: Record<string, unknown>;
    }
  ) {
    return this.prisma.contentItem.updateMany({
      where: { id: itemId, ownerUserId, deletedAt: null },
      data: {
        title: input.title,
        subtitle: input.subtitle ?? null,
        coverUrl: input.coverUrl ?? null,
        metadata: input.metadata as Prisma.InputJsonValue,
        updatedByUserId: ownerUserId
      }
    });
  }

  async listFolders(ownerUserId: string, module: ModuleType) {
    const [folders, counts] = await Promise.all([
      this.prisma.libraryFolder.findMany({
        where: { ownerUserId, module, deletedAt: null },
        orderBy: [{ createdAt: "asc" }]
      }),
      this.prisma.libraryFolderItem.groupBy({
        by: ["folderId"],
        where: {
          ownerUserId,
          module,
          deletedAt: null,
          item: {
            ownerUserId,
            module,
            deletedAt: null
          }
        },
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

  async listItemFolderIds(ownerUserId: string, module: ModuleType, itemId: string) {
    const refs = await this.prisma.libraryFolderItem.findMany({
      where: {
        ownerUserId,
        module,
        itemId,
        deletedAt: null,
        folder: {
          ownerUserId,
          module,
          deletedAt: null
        },
        item: {
          ownerUserId,
          module,
          deletedAt: null
        }
      },
      select: { folderId: true }
    });
    return refs.map((ref) => ref.folderId);
  }

  async getFolderSourceSync(ownerUserId: string, module: ModuleType, folderId: string) {
    const folder = await this.prisma.libraryFolder.findFirst({
      where: { id: folderId, ownerUserId, module, deletedAt: null },
      select: { sourceSyncJson: true }
    });
    return folder?.sourceSyncJson ?? null;
  }

  async updateFolderSourceSync(ownerUserId: string, module: ModuleType, folderId: string, sourceSync: Record<string, unknown>) {
    const folder = await this.prisma.libraryFolder.findFirst({
      where: { id: folderId, ownerUserId, module, deletedAt: null }
    });
    if (!folder) {
      return null;
    }
    return this.prisma.libraryFolder.update({
      where: { id: folderId },
      data: {
        sourceSyncJson: sourceSync as Prisma.InputJsonValue,
        updatedByUserId: ownerUserId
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
      const maxOrder = await tx.libraryFolderItem.aggregate({
        where: { ownerUserId, folderId, deletedAt: null },
        _max: { displayOrder: true }
      });
      let nextDisplayOrder = (maxOrder._max.displayOrder ?? -1) + 1;
      for (const item of items) {
        const existing = await tx.libraryFolderItem.findFirst({
          where: { ownerUserId, folderId, itemId: item.id }
        });
        if (existing) {
          const shouldAssignOrder = existing.deletedAt !== null || existing.displayOrder === null;
          await tx.libraryFolderItem.update({
            where: { id: existing.id },
            data: {
              deletedAt: null,
              ...(shouldAssignOrder ? { displayOrder: nextDisplayOrder++ } : {})
            }
          });
        } else {
          await tx.libraryFolderItem.create({
            data: {
              ownerUserId,
              folderId,
              itemId: item.id,
              module,
              displayOrder: nextDisplayOrder++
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

  async removeItemFromFolder(ownerUserId: string, module: ModuleType, folderId: string, itemId: string) {
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.libraryFolderItem.updateMany({
        where: { ownerUserId, module, folderId, itemId, deletedAt: null },
        data: { deletedAt: new Date() }
      });
      if (result.count > 0) {
        await tx.libraryFolder.updateMany({
          where: { id: folderId, ownerUserId, module, deletedAt: null },
          data: { updatedByUserId: ownerUserId }
        });
      }
      return { removed: result.count };
    });
  }

  async reorderFolderItems(ownerUserId: string, module: ModuleType, folderId: string, itemIds: string[]) {
    const uniqueIds = Array.from(new Set(itemIds)).filter(Boolean);
    return this.prisma.$transaction(async (tx) => {
      const folder = await tx.libraryFolder.findFirst({
        where: { id: folderId, ownerUserId, module, deletedAt: null },
        select: { id: true }
      });
      if (!folder) {
        return { updated: 0, itemIds: [] as string[] };
      }

      const refs = await tx.libraryFolderItem.findMany({
        where: {
          ownerUserId,
          module,
          folderId,
          deletedAt: null,
          item: {
            ownerUserId,
            module,
            deletedAt: null
          }
        },
        select: { id: true, itemId: true },
        orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }]
      });
      const activeIds = new Set(refs.map((ref) => ref.itemId));
      const requested = uniqueIds.filter((id) => activeIds.has(id));
      const requestedSet = new Set(requested);
      const orderedIds = [
        ...requested,
        ...refs.map((ref) => ref.itemId).filter((id) => !requestedSet.has(id))
      ];
      const refByItemId = new Map(refs.map((ref) => [ref.itemId, ref.id]));

      for (const [index, itemId] of orderedIds.entries()) {
        const refId = refByItemId.get(itemId);
        if (!refId) {
          continue;
        }
        await tx.libraryFolderItem.update({
          where: { id: refId },
          data: { displayOrder: index }
        });
      }
      await tx.libraryFolder.update({
        where: { id: folderId },
        data: { updatedByUserId: ownerUserId }
      });
      return { updated: requested.length, itemIds: orderedIds };
    });
  }

  async listFolderItems(ownerUserId: string, module: ModuleType, folderId: string, opts: { page: number; pageSize: number; sort?: string }) {
    if (opts.sort === "manual") {
      const where: Prisma.LibraryFolderItemWhereInput = {
        ownerUserId,
        module,
        folderId,
        deletedAt: null,
        item: {
          ownerUserId,
          module,
          deletedAt: null
        }
      };
      const [refs, total] = await Promise.all([
        this.prisma.libraryFolderItem.findMany({
          where,
          include: { item: true },
          orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
          skip: (opts.page - 1) * opts.pageSize,
          take: opts.pageSize
        }),
        this.prisma.libraryFolderItem.count({ where })
      ]);
      return { items: refs.map((ref) => ref.item), total };
    }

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

  async exportFolder(ownerUserId: string, module: ModuleType, folderId: string) {
    const folder = await this.prisma.libraryFolder.findFirst({
      where: { id: folderId, ownerUserId, module, deletedAt: null }
    });
    if (!folder) {
      return null;
    }

    const items = await this.prisma.contentItem.findMany({
      where: {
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
      },
      orderBy: { updatedAt: "desc" }
    });
    const itemIds = items.map((item) => item.id);
    const [progressRecords, ratings, moments] = await Promise.all([
      this.prisma.progressRecord.findMany({
        where: { ownerUserId, itemId: { in: itemIds }, deletedAt: null },
        orderBy: { updatedAt: "desc" }
      }),
      this.prisma.itemRating.findMany({
        where: { ownerUserId, itemId: { in: itemIds }, deletedAt: null },
        orderBy: { updatedAt: "desc" }
      }),
      this.prisma.itemMoment.findMany({
        where: { ownerUserId, module, itemId: { in: itemIds }, deletedAt: null },
        orderBy: { updatedAt: "desc" }
      })
    ]);

    return { folder, items, progressRecords, ratings, moments };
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
      albumAssets?: Array<Record<string, unknown>>;
      albumFolders?: Array<Record<string, unknown>>;
      albumReferences?: Array<Record<string, unknown>>;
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
      let albumAssetCount = 0;
      let albumFolderCount = 0;
      let albumReferenceCount = 0;
      let skippedAlbumAssetCount = 0;
      let skippedAlbumFolderCount = 0;
      let skippedAlbumReferenceCount = 0;
      const assetIdMap = new Map<string, string>();
      const folderIdMap = new Map<string, string>();
      const importedItemIds = new Set(payload.items.map((item) => readString(item.id)).filter((id): id is string => Boolean(id)));
      const readMappedItemId = (input: unknown) => {
        const itemId = readString(input);
        if (!itemId) {
          return null;
        }
        return importedItemIds.has(itemId) ? allocateItemId(itemId) : itemId;
      };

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

      for (const asset of payload.albumAssets ?? []) {
        const sourceId = readString(asset.id);
        const hash = readString(asset.hash);
        const storageKey = readString(asset.storageKey);
        if (!sourceId || !hash || !storageKey) {
          continue;
        }
        const existingById = isUuid(sourceId) ? await tx.albumAsset.findUnique({ where: { id: sourceId } }) : null;
        const existingByHash = await tx.albumAsset.findUnique({ where: { ownerUserId_hash: { ownerUserId, hash } } });
        const existing = existingById?.ownerUserId === ownerUserId ? existingById : existingByHash;
        const id = existing?.id ?? (isUuid(sourceId) && !existingById ? sourceId : randomUUID());
        assetIdMap.set(sourceId, id);
        const data = {
          ownerUserId,
          createdByUserId: ownerUserId,
          updatedByUserId: ownerUserId,
          hash,
          storageKey,
          cloudProvider: readString(asset.cloudProvider) ?? "local",
          originalFilename: readString(asset.originalFilename) ?? "restored-asset",
          mimeType: readString(asset.mimeType) ?? "application/octet-stream",
          sizeBytes: typeof asset.sizeBytes === "number" ? asset.sizeBytes : 0,
          width: typeof asset.width === "number" ? asset.width : null,
          height: typeof asset.height === "number" ? asset.height : null,
          caption: typeof asset.caption === "string" ? asset.caption : null,
          sourceType: readString(asset.sourceType) ?? "backup_restore",
          importedAt: readDate(asset.importedAt) ?? new Date(),
          localFileDeletedAt: readDate(asset.localFileDeletedAt),
          deletedAt: readDate(asset.deletedAt)
        };
        if (existing) {
          if (shouldApplyImportedEntity(existing.updatedAt, asset.updatedAt)) {
            await tx.albumAsset.update({ where: { id: existing.id }, data });
            albumAssetCount += 1;
          } else {
            skippedAlbumAssetCount += 1;
          }
        } else {
          await tx.albumAsset.create({ data: { id, ...data } });
          albumAssetCount += 1;
        }
      }

      for (const folder of payload.albumFolders ?? []) {
        const sourceId = readString(folder.id);
        const name = readString(folder.name);
        if (!sourceId || !name) {
          continue;
        }
        const existingById = isUuid(sourceId) ? await tx.albumFolder.findUnique({ where: { id: sourceId } }) : null;
        const existing = existingById?.ownerUserId === ownerUserId ? existingById : null;
        const id = existing?.id ?? (isUuid(sourceId) && !existingById ? sourceId : randomUUID());
        folderIdMap.set(sourceId, id);
        const coverAssetId = readString(folder.coverAssetId);
        const data = {
          ownerUserId,
          name,
          folderType: readFolderType(folder.folderType),
          parentId: readString(folder.parentId) ? folderIdMap.get(String(folder.parentId)) ?? null : null,
          module: readModule(folder.module),
          itemId: readMappedItemId(folder.itemId),
          coverAssetId: coverAssetId ? assetIdMap.get(coverAssetId) ?? null : null,
          deletedAt: readDate(folder.deletedAt)
        };
        if (existing) {
          if (shouldApplyImportedEntity(existing.updatedAt, folder.updatedAt)) {
            await tx.albumFolder.update({ where: { id: existing.id }, data });
            albumFolderCount += 1;
          } else {
            skippedAlbumFolderCount += 1;
          }
        } else {
          await tx.albumFolder.create({ data: { id, ...data } });
          albumFolderCount += 1;
        }
      }

      for (const reference of payload.albumReferences ?? []) {
        const sourceAssetId = readString(reference.assetId);
        const sourceFolderId = readString(reference.folderId);
        const assetId = sourceAssetId ? assetIdMap.get(sourceAssetId) : null;
        const folderId = sourceFolderId ? folderIdMap.get(sourceFolderId) : null;
        if (!assetId || !folderId) {
          continue;
        }
        const existing = await tx.albumReference.findUnique({ where: { ownerUserId_assetId_folderId: { ownerUserId, assetId, folderId } } });
        const sourceReferenceId = readString(reference.id);
        const existingReferenceById = sourceReferenceId && isUuid(sourceReferenceId) ? await tx.albumReference.findUnique({ where: { id: sourceReferenceId } }) : null;
        const id = sourceReferenceId && isUuid(sourceReferenceId) && !existingReferenceById ? sourceReferenceId : randomUUID();
        const data = {
          ownerUserId,
          assetId,
          folderId,
          refType: readRefType(reference.refType),
          module: readModule(reference.module),
          itemId: readMappedItemId(reference.itemId),
          deletedAt: readDate(reference.deletedAt)
        };
        if (existing) {
          if (shouldApplyImportedEntity(existing.updatedAt, reference.updatedAt)) {
            await tx.albumReference.update({ where: { id: existing.id }, data });
            albumReferenceCount += 1;
          } else {
            skippedAlbumReferenceCount += 1;
          }
        } else {
          await tx.albumReference.create({ data: { id, ...data } });
          albumReferenceCount += 1;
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
        skippedMomentCount,
        albumAssetCount,
        albumFolderCount,
        albumReferenceCount,
        skippedAlbumAssetCount,
        skippedAlbumFolderCount,
        skippedAlbumReferenceCount
      };
    });
  }
}
