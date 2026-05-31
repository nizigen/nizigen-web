import { ModuleType } from "@/domain/entities/common";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import {
  AlbumAssetApiFull,
  createAlbumAsset,
  createAlbumFolder,
  createAlbumReference,
  fetchAlbumAssetsPaginated,
  fetchAlbumFolders,
  fetchAlbumOverview,
  fetchAlbumReferences,
  fetchAlbumCustomFolderAssets,
  fetchAlbumSystemAssets,
  purgeAlbumAsset,
  restoreAlbumAsset,
  trashAlbumAsset,
  verifyAlbumCleanup
} from "@/modules/album/api/album-api";

export type AlbumAssetVm = {
  id: string;
  hash: string;
  title: string;
  url: string;
  sourceType: "circle_local_upload" | "circle_album_ref" | "detail_capture" | "album_local_upload" | "external_import" | "mine_showcase";
  synced: boolean;
  importedAt?: string;
  width?: number | null;
  height?: number | null;
};

export type AlbumReferenceVm = {
  id: string;
  folderName: string;
  folderId?: string;
  refType: string;
  module?: string;
  itemId?: string;
  createdAt?: string;
};

export type AlbumActionResult = {
  message: string;
  references?: AlbumReferenceVm[];
};

export type AlbumCollectionVm = {
  title: string;
  subtitle: string;
  href: string;
  countLabel: string;
  coverUrls: string[];
  kind: "system" | "custom" | "smart";
  dateRangeLabel?: string;
};

export type AlbumHomeVm = {
  featuredCollections: AlbumCollectionVm[];
  systemCollections: AlbumCollectionVm[];
  customCollections: AlbumCollectionVm[];
  apiCollections: AlbumCollectionVm[];
  totalAssets: number;
};

export type AlbumDetailVm = {
  title: string;
  subtitle: string;
  dateRangeLabel: string;
  items: AlbumAssetVm[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    hasMore: boolean;
  };
};

export type WriteState = "idle" | "pending" | "success" | "error";

export type WriteActionResult = {
  state: WriteState;
  message: string;
};

function mapApiAssetToVm(asset: AlbumAssetApiFull): AlbumAssetVm {
  return {
    id: asset.id,
    hash: asset.hash,
    title: asset.originalFilename ?? `asset-${asset.id.slice(0, 8)}`,
    url: asset.thumbnailUrl ?? "",
    sourceType: asset.sourceType,
    synced: !asset.deletedAt,
    importedAt: asset.importedAt,
    width: asset.width,
    height: asset.height
  };
}

export function computeDateRangeLabel(items: Pick<AlbumAssetVm, "importedAt">[]): string {
  const dates = items
    .map((item) => item.importedAt)
    .filter((date): date is string => Boolean(date))
    .sort();
  if (dates.length === 0) {
    return "";
  }
  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
  };
  const first = formatDate(dates[0]);
  const last = formatDate(dates[dates.length - 1]);
  return first === last ? first : `${first} - ${last}`;
}

export async function getAlbumAssetsForPage(opts?: {
  scope?: "active" | "trash";
  page?: number;
  pageSize?: number;
}): Promise<{
  items: AlbumAssetVm[];
  meta: { page: number; pageSize: number; total: number; hasMore: boolean };
}> {
  if (!shouldUseBackendMainPath()) {
    return { items: [], meta: { page: 1, pageSize: 24, total: 0, hasMore: false } };
  }

  try {
    const res = await fetchAlbumAssetsPaginated({
      scope: opts?.scope ?? "active",
      page: opts?.page ?? 1,
      pageSize: opts?.pageSize ?? 24,
      sort: "importedAt_desc"
    });
    return {
      items: res.items.map(mapApiAssetToVm),
      meta: res.meta
    };
  } catch {
    return { items: [], meta: { page: 1, pageSize: 24, total: 0, hasMore: false } };
  }
}

export async function getAlbumHomeVm(): Promise<AlbumHomeVm> {
  if (!shouldUseBackendMainPath()) {
    return {
      featuredCollections: [],
      systemCollections: [],
      customCollections: [],
      apiCollections: [],
      totalAssets: 0
    };
  }

  try {
    const d = await fetchAlbumOverview();
    return {
      featuredCollections: d.featuredCollections.map((collection) => ({
        title: collection.title,
        subtitle: collection.subtitle,
        href: collection.href,
        countLabel: collection.countLabel,
        coverUrls: collection.coverThumbnails,
        kind: "smart",
        dateRangeLabel: collection.dateRangeLabel
      })),
      systemCollections: d.systemCollections.map((collection) => ({
        title: collection.title,
        subtitle: `系统相册 · ${collection.module}`,
        href: collection.href,
        countLabel: `${collection.itemCount} 项`,
        coverUrls: collection.coverThumbnails,
        kind: "system"
      })),
      customCollections: d.customCollections.map((collection) => ({
        title: collection.name,
        subtitle: "自定义相册",
        href: collection.href,
        countLabel: `${collection.itemCount} 项`,
        coverUrls: collection.coverThumbnails,
        kind: "custom"
      })),
      apiCollections: [
        {
          title: "回收站",
          subtitle: "恢复或彻底清理素材",
          href: "/album/trash",
          countLabel: `${d.totals.totalTrashed ?? 0} 项`,
          coverUrls: [],
          kind: "smart"
        }
      ],
      totalAssets: d.totals.totalAssets
    };
  } catch {
    return {
      featuredCollections: [],
      systemCollections: [],
      customCollections: [],
      apiCollections: [],
      totalAssets: 0
    };
  }
}

export async function getAlbumTrashAssetsForPage(opts?: {
  page?: number;
  pageSize?: number;
}): Promise<{
  items: AlbumAssetVm[];
  meta: { page: number; pageSize: number; total: number; hasMore: boolean };
}> {
  return getAlbumAssetsForPage({
    scope: "trash",
    page: opts?.page ?? 1,
    pageSize: opts?.pageSize ?? 24
  });
}

export async function getAlbumDetailVm(input: {
  module: string;
  itemId: string;
  title: string;
  page?: number;
}): Promise<AlbumDetailVm> {
  if (!shouldUseBackendMainPath()) {
    return {
      title: input.title,
      subtitle: "系统相册",
      dateRangeLabel: "",
      items: [],
      meta: { page: 1, pageSize: 24, total: 0, hasMore: false }
    };
  }
  try {
    const res = await fetchAlbumSystemAssets(input.module, input.itemId, {
      page: input.page ?? 1,
      pageSize: 24,
      sort: "importedAt_desc"
    });
    const items = res.items.map(mapApiAssetToVm);
    return {
      title: input.title,
      subtitle: `系统相册 · ${input.module}`,
      dateRangeLabel: computeDateRangeLabel(items),
      items,
      meta: res.meta
    };
  } catch {
    return {
      title: input.title,
      subtitle: "系统相册",
      dateRangeLabel: "",
      items: [],
      meta: { page: 1, pageSize: 24, total: 0, hasMore: false }
    };
  }
}

export async function getAlbumCustomDetailVm(input: {
  folderId: string;
  title?: string;
  page?: number;
}): Promise<AlbumDetailVm> {
  if (!shouldUseBackendMainPath()) {
    return {
      title: input.title ?? input.folderId,
      subtitle: "自定义相册",
      dateRangeLabel: "",
      items: [],
      meta: { page: 1, pageSize: 24, total: 0, hasMore: false }
    };
  }
  try {
    const res = await fetchAlbumCustomFolderAssets(input.folderId, {
      page: input.page ?? 1,
      pageSize: 24,
      sort: "importedAt_desc"
    });
    const items = res.items.map(mapApiAssetToVm);
    return {
      title: input.title ?? input.folderId,
      subtitle: "自定义相册",
      dateRangeLabel: computeDateRangeLabel(items),
      items,
      meta: res.meta
    };
  } catch {
    return {
      title: input.title ?? input.folderId,
      subtitle: "自定义相册",
      dateRangeLabel: "",
      items: [],
      meta: { page: 1, pageSize: 24, total: 0, hasMore: false }
    };
  }
}

function formatAlbumWriteError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return `操作失败: ${error.code ?? error.message}`;
  }
  return "操作失败: UNKNOWN_ERROR";
}

export async function runAlbumWriteAction(action?: string, id?: string): Promise<AlbumActionResult | null> {
  if (!action) {
    return null;
  }

  if (!shouldUseBackendMainPath()) {
    return { message: "无法连接后端" };
  }

  try {
    if (action === "create-demo-asset") {
      const now = Date.now();
      const hash = `sha256:demo-${now}`;
      const created = await createAlbumAsset({
        hash,
        storageKey: `uploads/demo-${now}.jpg`,
        cloudProvider: "quark",
        originalFilename: `demo-${now}.jpg`,
        mimeType: "image/jpeg",
        sizeBytes: 1024,
        width: 300,
        height: 300,
        sourceType: "album_local_upload"
      });
      return { message: `已创建资产: ${created.id}` };
    }

    if (action === "trash-asset" && id) {
      await trashAlbumAsset(id);
      return { message: `已移入回收站: ${id}` };
    }

    if (action === "restore-asset" && id) {
      await restoreAlbumAsset(id);
      return { message: `已恢复资产: ${id}` };
    }

    if (action === "purge-asset" && id) {
      await purgeAlbumAsset(id);
      return { message: `已永久删除资产: ${id}` };
    }

    if (action === "create-folder-demo") {
      const created = await createAlbumFolder(`demo-folder-${Date.now().toString().slice(-6)}`);
      return { message: `已创建目录: ${created.id}` };
    }

    if (action === "create-reference-demo" && id) {
      const folders = await fetchAlbumFolders();
      const folder = folders.find((entry) => entry.folderType === "custom") ?? folders[0];
      if (!folder) {
        return { message: "操作失败: NO_FOLDER_AVAILABLE" };
      }
      const created = await createAlbumReference(id, folder.id);
      return { message: `已创建引用: ${created.id}` };
    }

    if (action === "verify-cleanup-demo" && id) {
      const summary = await verifyAlbumCleanup(id, true);
      return {
        message: `清理校验: canPurge=${summary.canPurge} refs=${summary.referenceCount} cleaned=${summary.cleanedReferences}`
      };
    }

    if (action === "show-references" && id) {
      const refs = await fetchAlbumReferences(id);
      return {
        message: `引用列表已读取: ${refs.length} 条`,
        references: refs.map((entry) => ({
          id: entry.id,
          folderName: entry.folder?.name ?? "unknown-folder",
          folderId: entry.folderId ?? entry.folder?.id,
          refType: entry.refType ?? "custom",
          module: entry.module ?? undefined,
          itemId: entry.itemId ?? undefined,
          createdAt: entry.createdAt
        }))
      };
    }
  } catch (error) {
    return { message: formatAlbumWriteError(error) };
  }

  return null;
}

export const albumModuleLabels: Record<ModuleType, string> = {
  anime: "动画",
  comic: "漫画",
  novel: "小说",
  game: "游戏",
  goods: "周边",
  circle: "动态"
};
