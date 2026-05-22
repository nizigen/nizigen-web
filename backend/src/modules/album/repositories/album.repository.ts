import { Injectable } from "@nestjs/common";
import { ModuleType, Prisma } from "@prisma/client";
import { PrismaService } from "@/infra/prisma/prisma.service";
import {
  CreateAlbumAssetDto,
  CreateAlbumFolderDto,
  CreateAlbumReferenceDto
} from "@/modules/album/dto/album.dto";

@Injectable()
export class AlbumRepository {
  constructor(private readonly prisma: PrismaService) {}

  listAssets(ownerUserId: string) {
    return this.prisma.albumAsset.findMany({
      where: { ownerUserId, deletedAt: null },
      orderBy: { createdAt: "desc" }
    });
  }

  listAssetsPaginated(
    ownerUserId: string,
    opts: {
      scope?: "active" | "trash";
      page: number;
      pageSize: number;
      sort: string;
    }
  ) {
    const where: Prisma.AlbumAssetWhereInput = { ownerUserId };
    if (opts.scope === "trash") {
      where.deletedAt = { not: null };
    } else {
      where.deletedAt = null;
    }
    const orderBy: Prisma.AlbumAssetOrderByWithRelationInput =
      opts.sort === "importedAt_desc" ? { importedAt: "desc" } : { createdAt: "desc" };

    return Promise.all([
      this.prisma.albumAsset.findMany({
        where,
        orderBy,
        skip: (opts.page - 1) * opts.pageSize,
        take: opts.pageSize
      }),
      this.prisma.albumAsset.count({ where })
    ]);
  }

  listSystemAssets(
    ownerUserId: string,
    module: ModuleType,
    itemId: string | undefined,
    opts: {
      page: number;
      pageSize: number;
      sort: string;
    }
  ) {
    const refWhere: Prisma.AlbumReferenceWhereInput = {
      ownerUserId,
      refType: "system",
      module,
      deletedAt: null
    };
    if (itemId) {
      refWhere.itemId = itemId;
    }

    const orderBy: Prisma.AlbumAssetOrderByWithRelationInput =
      opts.sort === "importedAt_desc" ? { importedAt: "desc" } : { createdAt: "desc" };

    return Promise.all([
      this.prisma.albumAsset.findMany({
        where: {
          ownerUserId,
          deletedAt: null,
          references: { some: refWhere }
        },
        orderBy,
        skip: (opts.page - 1) * opts.pageSize,
        take: opts.pageSize
      }),
      this.prisma.albumAsset.count({
        where: {
          ownerUserId,
          deletedAt: null,
          references: { some: refWhere }
        }
      })
    ]);
  }

  listCustomFolderAssets(
    ownerUserId: string,
    folderId: string,
    opts: {
      page: number;
      pageSize: number;
      sort: string;
    }
  ) {
    const orderBy: Prisma.AlbumAssetOrderByWithRelationInput =
      opts.sort === "importedAt_desc" ? { importedAt: "desc" } : { createdAt: "desc" };

    return Promise.all([
      this.prisma.albumAsset.findMany({
        where: {
          ownerUserId,
          deletedAt: null,
          references: {
            some: {
              ownerUserId,
              folderId,
              refType: "custom",
              deletedAt: null
            }
          }
        },
        orderBy,
        skip: (opts.page - 1) * opts.pageSize,
        take: opts.pageSize
      }),
      this.prisma.albumAsset.count({
        where: {
          ownerUserId,
          deletedAt: null,
          references: {
            some: {
              ownerUserId,
              folderId,
              refType: "custom",
              deletedAt: null
            }
          }
        }
      })
    ]);
  }

  async getOverviewData(ownerUserId: string) {
    const [activeAssets, trashAssets, folders, recentImports] = await Promise.all([
      this.prisma.albumAsset.count({ where: { ownerUserId, deletedAt: null } }),
      this.prisma.albumAsset.count({ where: { ownerUserId, deletedAt: { not: null } } }),
      this.prisma.albumFolder.findMany({
        where: { ownerUserId, deletedAt: null },
        orderBy: { createdAt: "asc" }
      }),
      this.prisma.albumAsset.findMany({
        where: { ownerUserId, deletedAt: null },
        orderBy: { importedAt: "desc" },
        take: 12
      })
    ]);

    const [moduleCounts, customFolderCounts] = await Promise.all([
      this.prisma.albumReference.groupBy({
        by: ["module"],
        where: { ownerUserId, refType: "system", deletedAt: null },
        _count: { assetId: true }
      }),
      this.prisma.albumReference.groupBy({
        by: ["folderId"],
        where: { ownerUserId, refType: "custom", deletedAt: null },
        _count: { assetId: true }
      })
    ]);

    return { activeAssets, trashAssets, folders, recentImports, moduleCounts, customFolderCounts };
  }

  async ensureSystemReference(
    ownerUserId: string,
    assetId: string,
    module: ModuleType,
    itemId: string
  ) {
    const folder = await this.prisma.albumFolder.findFirst({
      where: {
        ownerUserId,
        folderType: "system",
        module,
        itemId,
        deletedAt: null
      }
    });

    const targetFolder =
      folder ??
      (await this.prisma.albumFolder.create({
        data: {
          ownerUserId,
          name: `${module}/${itemId}`,
          folderType: "system",
          module,
          itemId
        }
      }));

    try {
      await this.prisma.albumReference.create({
        data: {
          ownerUserId,
          assetId,
          folderId: targetFolder.id,
          refType: "system",
          module,
          itemId
        }
      });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")) {
        throw error;
      }
    }
  }

  async createAsset(ownerUserId: string, dto: CreateAlbumAssetDto) {
    const existing = await this.prisma.albumAsset.findFirst({
      where: { ownerUserId, hash: dto.hash, deletedAt: null }
    });
    if (existing) {
      return existing;
    }

    try {
      return await this.prisma.albumAsset.create({
        data: {
          ownerUserId,
          createdByUserId: ownerUserId,
          updatedByUserId: ownerUserId,
          hash: dto.hash,
          storageKey: dto.storageKey,
          cloudProvider: dto.cloudProvider,
          originalFilename: dto.originalFilename,
          mimeType: dto.mimeType,
          sizeBytes: dto.sizeBytes,
          width: dto.width,
          height: dto.height,
          sourceType: dto.sourceType ?? "album_local_upload",
          importedAt: new Date()
        }
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const deduped = await this.prisma.albumAsset.findFirst({
          where: { ownerUserId, hash: dto.hash, deletedAt: null }
        });
        if (deduped) {
          return deduped;
        }
      }
      throw error;
    }
  }

  trashAsset(ownerUserId: string, id: string) {
    return this.prisma.albumAsset.updateMany({
      where: { id, ownerUserId, deletedAt: null },
      data: { deletedAt: new Date() }
    });
  }

  restoreAsset(ownerUserId: string, id: string) {
    return this.prisma.albumAsset.updateMany({
      where: { id, ownerUserId },
      data: { deletedAt: null }
    });
  }

  purgeAsset(ownerUserId: string, id: string) {
    return this.prisma.albumAsset.deleteMany({ where: { id, ownerUserId } });
  }

  listFolders(ownerUserId: string) {
    return this.prisma.albumFolder.findMany({
      where: { ownerUserId, deletedAt: null },
      orderBy: [{ folderType: "asc" }, { createdAt: "asc" }]
    });
  }

  createFolder(ownerUserId: string, dto: CreateAlbumFolderDto) {
    return this.prisma.albumFolder.create({
      data: {
        ownerUserId,
        name: dto.name,
        folderType: dto.folderType ?? "custom",
        parentId: dto.parentId,
        module: dto.module,
        itemId: dto.itemId
      }
    });
  }

  async deleteCustomFolder(ownerUserId: string, folderId: string, cleanupReferences = true) {
    return this.prisma.$transaction(async (tx) => {
      const folder = await tx.albumFolder.findFirst({
        where: { id: folderId, ownerUserId, deletedAt: null }
      });
      if (!folder) {
        return { found: false, deleted: false };
      }
      if (folder.folderType !== "custom") {
        return { found: true, deleted: false };
      }

      const deletedAt = new Date();

      if (cleanupReferences) {
        await tx.albumReference.updateMany({
          where: {
            ownerUserId,
            folderId,
            refType: "custom",
            deletedAt: null
          },
          data: { deletedAt }
        });
      }

      await tx.albumFolder.update({
        where: { id: folderId },
        data: { deletedAt }
      });

      return { found: true, deleted: true };
    });
  }

  listReferences(ownerUserId: string, assetId: string) {
    return this.prisma.albumReference.findMany({
      where: { ownerUserId, assetId, deletedAt: null },
      include: { folder: true },
      orderBy: { createdAt: "desc" }
    });
  }

  getAsset(ownerUserId: string, assetId: string) {
    return this.prisma.albumAsset.findFirst({
      where: { id: assetId, ownerUserId, deletedAt: null }
    });
  }

  countReferences(ownerUserId: string, assetId: string) {
    return this.prisma.albumReference.count({
      where: { ownerUserId, assetId, deletedAt: null }
    });
  }

  cleanupReferences(ownerUserId: string, assetId: string) {
    return this.prisma.albumReference.updateMany({
      where: { ownerUserId, assetId, deletedAt: null },
      data: { deletedAt: new Date() }
    });
  }

  getFolder(ownerUserId: string, folderId: string) {
    return this.prisma.albumFolder.findFirst({
      where: { id: folderId, ownerUserId, deletedAt: null }
    });
  }

  createReference(ownerUserId: string, assetId: string, dto: CreateAlbumReferenceDto) {
    return this.prisma.albumReference.create({
      data: {
        ownerUserId,
        assetId,
        folderId: dto.folderId,
        refType: dto.refType ?? "custom",
        module: dto.module,
        itemId: dto.itemId
      }
    });
  }
}
