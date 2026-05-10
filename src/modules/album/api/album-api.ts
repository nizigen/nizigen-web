import { apiRequest } from "@/lib/api/client";

export type AlbumAssetApi = {
  id: string;
  hash: string;
  originalFilename?: string | null;
  sourceType: "circle_local_upload" | "circle_album_ref" | "detail_capture" | "album_local_upload" | "external_import";
  deletedAt?: string | null;
};

export async function fetchAlbumAssets(): Promise<AlbumAssetApi[]> {
  return apiRequest<AlbumAssetApi[]>("/api/v1/album/assets");
}

export type AlbumFolderApi = {
  id: string;
  name: string;
  folderType: "system" | "custom";
};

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

export async function createAlbumReference(assetId: string, folderId: string): Promise<{ id: string }> {
  return apiRequest<{ id: string }>(`/api/v1/album/assets/${assetId}/references`, {
    method: "POST",
    body: {
      folderId,
      refType: "custom"
    }
  });
}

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

export async function fetchAlbumReferences(assetId: string): Promise<AlbumReferenceApi[]> {
  return apiRequest<AlbumReferenceApi[]>(`/api/v1/album/assets/${assetId}/references`);
}

export async function verifyAlbumCleanup(assetId: string, cleanupDanglingReferences = true): Promise<{ canPurge: boolean; referenceCount: number; cleanedReferences: number }> {
  return apiRequest<{ canPurge: boolean; referenceCount: number; cleanedReferences: number }>(`/api/v1/album/assets/${assetId}/verify-cleanup`, {
    method: "POST",
    body: {
      cleanupDanglingReferences
    }
  });
}
