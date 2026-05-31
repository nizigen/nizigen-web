import { apiRequest } from "@/lib/api/client";

export type AlbumAssetApiFull = {
  id: string;
  hash: string;
  thumbnailUrl: string | null;
  originalFilename: string | null;
  sourceType: "circle_local_upload" | "circle_album_ref" | "detail_capture" | "album_local_upload" | "external_import" | "mine_showcase";
  importedAt: string;
  createdAt: string;
  deletedAt: string | null;
  width: number | null;
  height: number | null;
};

export type PaginationMeta = {
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
};

export type AlbumListData = {
  items: AlbumAssetApiFull[];
  meta: PaginationMeta;
};

export type AlbumFolderApi = {
  id: string;
  name: string;
  folderType: "system" | "custom";
};

export type AlbumReferenceApi = {
  id: string;
  folderId?: string;
  refType?: string;
  module?: string | null;
  itemId?: string | null;
  createdAt?: string;
  folder?: {
    id?: string;
    name?: string;
    folderType?: string;
  } | null;
};

export type AlbumOverviewData = {
  featuredCollections: Array<{
    id: string;
    title: string;
    subtitle: string;
    href: string;
    countLabel: string;
    coverThumbnails: string[];
    dateRangeLabel?: string;
  }>;
  systemCollections: Array<{
    id: string;
    title: string;
    module: string;
    href: string;
    itemCount: number;
    coverThumbnails: string[];
  }>;
  customCollections: Array<{
    id: string;
    name: string;
    href: string;
    itemCount: number;
    coverThumbnails: string[];
  }>;
  recentImports: Array<{
    id: string;
    thumbnailUrl: string;
    originalFilename: string;
    importedAt: string;
  }>;
  totals: {
    totalAssets: number;
    totalCollections: number;
    totalTrashed?: number;
  };
};

export async function fetchAlbumAssetsPaginated(opts: {
  scope?: "active" | "trash";
  page?: number;
  pageSize?: number;
  sort?: string;
}): Promise<AlbumListData> {
  return apiRequest<AlbumListData>("/api/v1/album/assets", {
    query: {
      scope: opts.scope,
      page: opts.page,
      pageSize: opts.pageSize,
      sort: opts.sort
    }
  });
}

export async function fetchAlbumSystemAssets(
  module: string,
  itemId: string,
  opts?: { page?: number; pageSize?: number; sort?: string }
): Promise<AlbumListData> {
  return apiRequest<AlbumListData>(
    `/api/v1/album/assets/system/${encodeURIComponent(module)}/${encodeURIComponent(itemId)}`,
    {
      query: {
        page: opts?.page,
        pageSize: opts?.pageSize,
        sort: opts?.sort
      }
    }
  );
}

export async function fetchAlbumCustomFolderAssets(
  folderId: string,
  opts?: { page?: number; pageSize?: number; sort?: string }
): Promise<AlbumListData> {
  return apiRequest<AlbumListData>(`/api/v1/album/assets/folders/${encodeURIComponent(folderId)}/assets`, {
    query: {
      page: opts?.page,
      pageSize: opts?.pageSize,
      sort: opts?.sort
    }
  });
}

export async function fetchAlbumOverview(): Promise<AlbumOverviewData> {
  return apiRequest<AlbumOverviewData>("/api/v1/album/assets/overview");
}

export async function createAlbumAsset(payload: {
  hash: string;
  storageKey: string;
  cloudProvider: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  sourceType?: string;
  module?: "anime" | "comic" | "novel" | "game" | "goods" | "circle";
  itemId?: string;
}): Promise<{ id: string }> {
  return apiRequest<{ id: string }>("/api/v1/album/assets", {
    method: "POST",
    body: payload
  });
}

export async function trashAlbumAsset(id: string): Promise<{ id: string; trashed: boolean }> {
  return apiRequest<{ id: string; trashed: boolean }>(`/api/v1/album/assets/${id}/trash`, {
    method: "POST"
  });
}

export async function restoreAlbumAsset(id: string): Promise<{ id: string; restored: boolean }> {
  return apiRequest<{ id: string; restored: boolean }>(`/api/v1/album/assets/${id}/restore`, {
    method: "POST"
  });
}

export async function purgeAlbumAsset(id: string): Promise<{ id: string; purged: boolean }> {
  return apiRequest<{ id: string; purged: boolean }>(`/api/v1/album/assets/${id}/purge`, {
    method: "DELETE"
  });
}

export async function fetchAlbumFolders(): Promise<AlbumFolderApi[]> {
  return apiRequest<AlbumFolderApi[]>("/api/v1/album/assets/folders");
}

export async function createAlbumFolder(name: string): Promise<{ id: string }> {
  return apiRequest<{ id: string }>("/api/v1/album/assets/folders", {
    method: "POST",
    body: {
      name,
      folderType: "custom"
    }
  });
}

export async function deleteAlbumFolder(folderId: string): Promise<{ id: string; deleted: boolean }> {
  return apiRequest<{ id: string; deleted: boolean }>(`/api/v1/album/assets/folders/${encodeURIComponent(folderId)}`, {
    method: "DELETE",
    body: {
      cleanupReferences: true
    }
  });
}

export async function createAlbumReference(assetId: string, folderId: string): Promise<{ id: string }> {
  return apiRequest<{ id: string }>(`/api/v1/album/assets/${assetId}/references`, {
    method: "POST",
    body: {
      folderId,
      refType: "custom"
    }
  });
}

export async function fetchAlbumReferences(assetId: string): Promise<AlbumReferenceApi[]> {
  return apiRequest<AlbumReferenceApi[]>(`/api/v1/album/assets/${assetId}/references`);
}

export async function verifyAlbumCleanup(
  assetId: string,
  cleanupDanglingReferences = true
): Promise<{ canPurge: boolean; referenceCount: number; cleanedReferences: number }> {
  return apiRequest<{ canPurge: boolean; referenceCount: number; cleanedReferences: number }>(
    `/api/v1/album/assets/${assetId}/verify-cleanup`,
    {
      method: "POST",
      body: {
        cleanupDanglingReferences
      }
    }
  );
}
