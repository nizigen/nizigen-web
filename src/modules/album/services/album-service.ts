import { ModuleType } from "@/domain/entities/common";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { createAlbumAsset, createAlbumFolder, createAlbumReference, fetchAlbumAssets, fetchAlbumFolders, fetchAlbumReferences, purgeAlbumAsset, restoreAlbumAsset, trashAlbumAsset, verifyAlbumCleanup } from "@/modules/album/api/album-api";

export type AlbumAssetVm = {
  id: string;
  hash: string;
  title: string;
  url: string;
  sourceType: "circle_local_upload" | "circle_album_ref" | "detail_capture" | "album_local_upload" | "external_import";
  synced: boolean;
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
  sampleAssetId?: string;
};

export type AlbumDetailVm = {
  title: string;
  subtitle: string;
  dateRangeLabel: string;
  items: AlbumAssetVm[];
};

const systemModules: ModuleType[] = ["anime", "comic", "novel", "game", "goods"];
const moduleLabels: Record<ModuleType, string> = {
  anime: "动画",
  comic: "漫画",
  novel: "小说",
  game: "游戏",
  goods: "周边"
};

const assets: AlbumAssetVm[] = [
  {
    id: "asset-1",
    hash: "sha256:111",
    title: "20260509_event_rem",
    url: "https://placehold.co/300x300",
    sourceType: "circle_local_upload",
    synced: true
  },
  {
    id: "asset-2",
    hash: "sha256:222",
    title: "20260509_event_emilia",
    url: "https://placehold.co/300x300",
    sourceType: "detail_capture",
    synced: true
  }
];

export function getAlbumAssets(): AlbumAssetVm[] {
  return assets;
}

function pickCoverUrls(input: AlbumAssetVm[], startIndex = 0, take = 4): string[] {
  if (input.length === 0) {
    return [];
  }

  return Array.from({ length: Math.min(take, input.length) }, (_, index) => {
    const asset = input[(startIndex + index) % input.length];
    return asset?.url ?? "";
  }).filter((entry) => entry.length > 0);
}

function getAlbumDateRangeLabel(): string {
  return "2023年12月10日 - 2025年9月18日";
}

export async function getAlbumAssetsForPage(): Promise<AlbumAssetVm[]> {
  if (!shouldUseBackendMainPath()) {
    return getAlbumAssets();
  }

  try {
    const remote = await fetchAlbumAssets();
    if (remote.length === 0) {
      return getAlbumAssets();
    }
    return remote.map((asset) => ({
      id: asset.id,
      hash: asset.hash,
      title: asset.originalFilename ?? `asset-${asset.id.slice(0, 8)}`,
      url: "https://placehold.co/300x300",
      sourceType: asset.sourceType,
      synced: !asset.deletedAt
    }));
  } catch {
    return getAlbumAssets();
  }
}

export async function getAlbumHomeVm(): Promise<AlbumHomeVm> {
  const allAssets = await getAlbumAssetsForPage();
  const activeAssets = allAssets.filter((asset) => asset.synced);
  const deletedAssets = allAssets.filter((asset) => !asset.synced);

  let customFolderNames: string[] = [];
  if (shouldUseBackendMainPath()) {
    try {
      const folders = await fetchAlbumFolders();
      customFolderNames = folders.filter((folder) => folder.folderType === "custom").map((folder) => folder.name);
    } catch {
      customFolderNames = [];
    }
  }

  const featuredCollections: AlbumCollectionVm[] = [
    {
      title: "全部",
      subtitle: "按最近导入的素材汇总浏览",
      href: "/album/system/anime/all-assets",
      countLabel: `${activeAssets.length} 项`,
      coverUrls: pickCoverUrls(activeAssets, 0, 4),
      kind: "smart",
      dateRangeLabel: getAlbumDateRangeLabel()
    },
    {
      title: "最近导入",
      subtitle: "保留 API 入口但弱化操作边界",
      href: "/album/system/anime/recent-imports",
      countLabel: `${Math.min(activeAssets.length, 12)} 项`,
      coverUrls: pickCoverUrls(activeAssets, 1, 4),
      kind: "smart",
      dateRangeLabel: getAlbumDateRangeLabel()
    }
  ];

  const systemCollections = systemModules.map((module, index) => ({
    title: moduleLabels[module],
    subtitle: `系统相册 · ${module}`,
    href: `/album/system/${module}/${module}`,
    countLabel: `${activeAssets.length} 项`,
    coverUrls: pickCoverUrls(activeAssets, index, 4),
    kind: "system" as const,
    dateRangeLabel: getAlbumDateRangeLabel()
  }));

  const customCollections =
    customFolderNames.length > 0
      ? customFolderNames.map((name, index) => ({
          title: name,
          subtitle: "自定义相册",
          href: `/album/custom/custom-${index + 1}`,
          countLabel: `${activeAssets.length} 项`,
          coverUrls: pickCoverUrls(activeAssets, index + 2, 4),
          kind: "custom" as const,
          dateRangeLabel: getAlbumDateRangeLabel()
        }))
      : [
          {
            title: "我的相册",
            subtitle: "创建后会出现在这里",
            href: "/album/custom/my-album",
            countLabel: "0 项",
            coverUrls: pickCoverUrls(activeAssets, 2, 4),
            kind: "custom" as const,
            dateRangeLabel: getAlbumDateRangeLabel()
          }
        ];

  const apiCollections: AlbumCollectionVm[] = [
    {
      title: "创建相册",
      subtitle: "保留 POST /album/assets/folders",
      href: "/album?action=create-folder-demo",
      countLabel: "API",
      coverUrls: pickCoverUrls(activeAssets, 3, 4),
      kind: "smart",
      dateRangeLabel: getAlbumDateRangeLabel()
    },
    {
      title: "回收站",
      subtitle: "恢复或彻底清理素材",
      href: "/album/trash",
      countLabel: `${deletedAssets.length} 项`,
      coverUrls: pickCoverUrls(deletedAssets.length > 0 ? deletedAssets : activeAssets, 4, 4),
      kind: "smart",
      dateRangeLabel: getAlbumDateRangeLabel()
    }
  ];

  return {
    featuredCollections,
    systemCollections,
    customCollections,
    apiCollections,
    totalAssets: activeAssets.length,
    sampleAssetId: activeAssets[0]?.id
  };
}

export async function getAlbumTrashAssetsForPage(): Promise<AlbumAssetVm[]> {
  const allAssets = await getAlbumAssetsForPage();
  return allAssets.filter((asset) => !asset.synced);
}

export async function getAlbumDetailAssetsForPage(): Promise<AlbumAssetVm[]> {
  const allAssets = await getAlbumAssetsForPage();
  return allAssets.filter((asset) => asset.synced);
}

export async function getAlbumDetailVm(input: {
  title: string;
  subtitle: string;
}): Promise<AlbumDetailVm> {
  return {
    title: input.title,
    subtitle: input.subtitle,
    dateRangeLabel: getAlbumDateRangeLabel(),
    items: await getAlbumDetailAssetsForPage()
  };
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
    return { message: "当前为 mock 模式，未执行真实写入。" };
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
      return { message: `清理校验: canPurge=${summary.canPurge} refs=${summary.referenceCount} cleaned=${summary.cleanedReferences}` };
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
