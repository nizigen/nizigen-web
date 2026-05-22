import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { ModuleType, Prisma } from "@prisma/client";
import {
  AlbumListQueryDto,
  AlbumSystemQueryDto,
  CreateAlbumAssetDto,
  CreateAlbumFolderDto,
  CreateAlbumReferenceDto,
  DeleteAlbumFolderDto,
  VerifyCleanupPolicyDto
} from "@/modules/album/dto/album.dto";
import { AlbumRepository } from "@/modules/album/repositories/album.repository";
import { ObservabilityService } from "@/common/observability/observability.service";

@Injectable()
export class AlbumService {
  constructor(
    private readonly repo: AlbumRepository,
    private readonly observability: ObservabilityService
  ) {}

  private mapAsset(item: {
    id: string;
    hash: string;
    storageKey: string;
    originalFilename: string | null;
    sourceType: string;
    importedAt: Date;
    createdAt: Date;
    deletedAt: Date | null;
    width: number | null;
    height: number | null;
  }) {
    return {
      id: item.id,
      hash: item.hash,
      thumbnailUrl: item.storageKey ? `/api/v1/storage/${item.storageKey}/thumbnail` : null,
      originalFilename: item.originalFilename,
      sourceType: item.sourceType,
      importedAt: item.importedAt.toISOString(),
      createdAt: item.createdAt.toISOString(),
      deletedAt: item.deletedAt?.toISOString() ?? null,
      width: item.width,
      height: item.height
    };
  }

  private shouldAutoLinkSystemReference(sourceType?: string): boolean {
    if (!sourceType) {
      return false;
    }
    return sourceType === "detail_capture" || sourceType.startsWith("circle_");
  }

  private computeDateRangeLabel(dates: Date[]): string | undefined {
    if (dates.length === 0) {
      return undefined;
    }
    const sorted = [...dates].sort((a, b) => a.getTime() - b.getTime());
    const fmt = (d: Date) => `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
    const first = fmt(sorted[0]);
    const last = fmt(sorted[sorted.length - 1]);
    return first === last ? first : `${first} - ${last}`;
  }

  async listPaginated(ownerUserId: string, opts: AlbumListQueryDto) {
    const page = opts.page ?? 1;
    const pageSize = opts.pageSize ?? 24;
    const sort = opts.sort ?? "importedAt_desc";
    const scope = opts.scope ?? "active";
    const [items, total] = await this.repo.listAssetsPaginated(ownerUserId, {
      scope,
      page,
      pageSize,
      sort
    });

    return {
      items: items.map((item) => this.mapAsset(item)),
      meta: {
        page,
        pageSize,
        total,
        hasMore: page * pageSize < total
      }
    };
  }

  async listSystem(
    ownerUserId: string,
    module: ModuleType,
    itemId: string | undefined,
    opts: AlbumSystemQueryDto
  ) {
    const page = opts.page ?? 1;
    const pageSize = opts.pageSize ?? 24;
    const sort = opts.sort ?? "importedAt_desc";

    if (itemId === "all-assets") {
      return this.listPaginated(ownerUserId, { scope: "active", page, pageSize, sort });
    }

    if (itemId === "recent-imports") {
      return this.listPaginated(ownerUserId, { scope: "active", page, pageSize, sort: "importedAt_desc" });
    }

    const scopedItemId = itemId === module ? undefined : itemId;
    const [items, total] = await this.repo.listSystemAssets(ownerUserId, module, scopedItemId, {
      page,
      pageSize,
      sort
    });

    return {
      items: items.map((item) => this.mapAsset(item)),
      meta: {
        page,
        pageSize,
        total,
        hasMore: page * pageSize < total
      }
    };
  }

  async listCustomFolder(ownerUserId: string, folderId: string, opts: AlbumSystemQueryDto) {
    const page = opts.page ?? 1;
    const pageSize = opts.pageSize ?? 24;
    const sort = opts.sort ?? "importedAt_desc";
    const [items, total] = await this.repo.listCustomFolderAssets(ownerUserId, folderId, {
      page,
      pageSize,
      sort
    });
    return {
      items: items.map((item) => this.mapAsset(item)),
      meta: {
        page,
        pageSize,
        total,
        hasMore: page * pageSize < total
      }
    };
  }

  async getOverview(ownerUserId: string) {
    const data = await this.repo.getOverviewData(ownerUserId);
    const systemModules: ModuleType[] = ["anime", "comic", "novel", "game", "goods", "circle"];
    const moduleLabels: Record<ModuleType, string> = {
      anime: "动画",
      comic: "漫画",
      novel: "小说",
      game: "游戏",
      goods: "周边",
      circle: "动态"
    };

    const moduleCoverMap = new Map<string, string[]>();
    for (const module of systemModules) {
      const [items] = await this.repo.listSystemAssets(ownerUserId, module, undefined, {
        page: 1,
        pageSize: 4,
        sort: "importedAt_desc"
      });
      moduleCoverMap.set(
        module,
        items.map((asset) => `/api/v1/storage/${asset.storageKey}/thumbnail`)
      );
    }

    const customCountMap = new Map<string, number>();
    for (const entry of data.customFolderCounts) {
      customCountMap.set(entry.folderId, entry._count.assetId);
    }

    const recentCovers = data.recentImports
      .filter((asset) => !!asset.storageKey)
      .slice(0, 4)
      .map((asset) => `/api/v1/storage/${asset.storageKey}/thumbnail`);
    const dateRangeLabel = this.computeDateRangeLabel(data.recentImports.map((asset) => asset.importedAt));

    return {
      featuredCollections: [
        {
          id: "all",
          title: "全部",
          subtitle: "按最近导入的素材汇总浏览",
          href: "/album/system/anime/all-assets",
          countLabel: `${data.activeAssets} 项`,
          coverThumbnails: recentCovers,
          dateRangeLabel
        },
        {
          id: "recent",
          title: "最近导入",
          subtitle: "最近 12 项",
          href: "/album/system/anime/recent-imports",
          countLabel: `${Math.min(data.activeAssets, 12)} 项`,
          coverThumbnails: recentCovers,
          dateRangeLabel
        }
      ],
      systemCollections: systemModules.map((module) => {
        const count = data.moduleCounts.find((entry) => entry.module === module);
        return {
          id: module,
          title: moduleLabels[module],
          module,
          href: `/album/system/${module}/${module}`,
          itemCount: count?._count.assetId ?? 0,
          coverThumbnails: moduleCoverMap.get(module) ?? []
        };
      }),
      customCollections: data.folders
        .filter((folder) => folder.folderType === "custom")
        .map((folder) => ({
          id: folder.id,
          name: folder.name,
          href: `/album/custom/${folder.id}`,
          itemCount: customCountMap.get(folder.id) ?? 0,
          coverThumbnails: []
        })),
      recentImports: data.recentImports.map((asset) => ({
        id: asset.id,
        thumbnailUrl: `/api/v1/storage/${asset.storageKey}/thumbnail`,
        originalFilename: asset.originalFilename,
        importedAt: asset.importedAt.toISOString()
      })),
      totals: {
        totalAssets: data.activeAssets,
        totalCollections: data.folders.length,
        totalTrashed: data.trashAssets
      }
    };
  }

  async trash(ownerUserId: string, id: string) {
    const r = await this.repo.trashAsset(ownerUserId, id);
    if (!r.count) {
      throw new NotFoundException("NOT_FOUND");
    }
    return { id, trashed: true };
  }

  async restore(ownerUserId: string, id: string) {
    const r = await this.repo.restoreAsset(ownerUserId, id);
    if (!r.count) {
      throw new NotFoundException("NOT_FOUND");
    }
    return { id, restored: true };
  }

  async purge(ownerUserId: string, id: string) {
    const r = await this.repo.purgeAsset(ownerUserId, id);
    if (!r.count) {
      throw new NotFoundException("NOT_FOUND");
    }
    return { id, purged: true };
  }

  async listFolders(ownerUserId: string) {
    return this.repo.listFolders(ownerUserId);
  }

  async createFolder(ownerUserId: string, dto: CreateAlbumFolderDto) {
    const created = await this.repo.createFolder(ownerUserId, dto);
    return { id: created.id };
  }

  async deleteFolder(ownerUserId: string, folderId: string, dto: DeleteAlbumFolderDto) {
    const result = await this.repo.deleteCustomFolder(ownerUserId, folderId, dto.cleanupReferences ?? true);
    if (!result.found) {
      throw new NotFoundException("NOT_FOUND");
    }
    if (!result.deleted) {
      throw new ConflictException("SYSTEM_FOLDER_DELETE_FORBIDDEN");
    }
    return { id: folderId, deleted: true };
  }

  async listReferences(ownerUserId: string, assetId: string) {
    return this.repo.listReferences(ownerUserId, assetId);
  }

  async createReference(ownerUserId: string, assetId: string, dto: CreateAlbumReferenceDto) {
    const [asset, folder] = await Promise.all([
      this.repo.getAsset(ownerUserId, assetId),
      this.repo.getFolder(ownerUserId, dto.folderId)
    ]);
    if (!asset || !folder) {
      throw new NotFoundException("NOT_FOUND");
    }

    try {
      const created = await this.repo.createReference(ownerUserId, assetId, dto);
      return { id: created.id };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException("ALBUM_REFERENCE_CONFLICT");
      }
      throw error;
    }
  }

  async create(ownerUserId: string, dto: CreateAlbumAssetDto) {
    this.observability.increment("album_upload_requests");
    try {
      const created = await this.repo.createAsset(ownerUserId, dto);
      if (this.shouldAutoLinkSystemReference(dto.sourceType) && dto.module && dto.itemId) {
        await this.repo.ensureSystemReference(ownerUserId, created.id, dto.module, dto.itemId);
      }
      return { id: created.id };
    } catch (error) {
      this.observability.increment("album_upload_failures");
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException("ALBUM_ASSET_CONFLICT");
      }
      throw error;
    }
  }

  async verifyCleanupPolicy(ownerUserId: string, assetId: string, dto: VerifyCleanupPolicyDto) {
    const asset = await this.repo.getAsset(ownerUserId, assetId);
    if (!asset) {
      throw new NotFoundException("NOT_FOUND");
    }

    const referenceCount = await this.repo.countReferences(ownerUserId, assetId);
    const canPurge = referenceCount === 0;
    let cleanedReferences = 0;
    if (!canPurge && dto.cleanupDanglingReferences) {
      const result = await this.repo.cleanupReferences(ownerUserId, assetId);
      cleanedReferences = result.count;
    }

    return {
      assetId,
      canPurge: canPurge || cleanedReferences > 0,
      referenceCount,
      cleanedReferences
    };
  }
}
