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
