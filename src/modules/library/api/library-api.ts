import { ModuleType } from "@/domain/entities/common";
import { apiRequest } from "@/lib/api/client";

export type LibraryCardApi = {
  id: string;
  module: ModuleType;
  title: string;
  subtitle?: string | null;
  coverUrl?: string | null;
  tags?: string[];
  aliases?: string[];
  status: string;
  progress?: string;
  score?: number | null;
  updatedAt?: string | null;
  progressCurrent?: number | null;
  progressTotal?: number | null;
  totalEpisodes?: number | null;
  collectionStateKey?: string | null;
  collectionStateLabel?: string | null;
  nextAiringEpisode?: {
    occurAt: string;
    episodeNumber?: number;
    episodeLabel?: string;
    provider?: string;
    recurrence?: string;
  } | null;
};

export type LibraryFolderApi = {
  id: string;
  module: ModuleType;
  name: string;
  parentId?: string | null;
  coverItemId?: string | null;
  sourceSync?: {
    source: string;
    sourceFolderId: string;
    sourceFolderName: string | null;
    pageLimit: number;
    boundAt: string;
    lastSyncedAt: string | null;
    syncHistory: LibraryFolderSourceSyncHistoryApi[];
  } | null;
  itemCount: number;
  createdAt: string;
  updatedAt: string;
};

export type LibraryFolderSourceSyncHistoryApi = {
  syncedAt: string;
  createdCount: number;
  existingCount: number;
  failedCount: number;
  progressSyncedCount: number;
  itemCount: number;
};

export type LibraryItemFolderApi = LibraryFolderApi & {
  containsItem: boolean;
};

export type LibraryFolderBackupPayload = {
  schemaVersion: 1;
  kind: "library-folder";
  exportedAt: string;
  folder: {
    id: string;
    module: ModuleType;
    name: string;
    parentId?: string | null;
    sourceSync?: LibraryFolderApi["sourceSync"];
    itemCount: number;
    createdAt: string;
    updatedAt: string;
  };
  data: {
    items: Array<Record<string, unknown>>;
    progressRecords: Array<Record<string, unknown>>;
    ratings: Array<Record<string, unknown>>;
    moments: Array<Record<string, unknown>>;
  };
};

export type LibraryFolderImportResult = {
  importedAt: string;
  folderItemCount: number;
  itemCount: number;
  progressCount: number;
  ratingCount: number;
  momentCount: number;
  skippedItemCount: number;
  skippedProgressCount: number;
  skippedRatingCount: number;
  skippedMomentCount: number;
};

export async function fetchLibraryCards(module: ModuleType): Promise<LibraryCardApi[]> {
  return apiRequest<LibraryCardApi[]>(`/api/v1/library/${module}`);
}

export async function fetchLibraryFolderCards(
  module: ModuleType,
  folderId: string,
  input?: { page?: number; pageSize?: number; sort?: string }
): Promise<{ items: LibraryCardApi[]; page: number; pageSize: number; total: number; hasMore: boolean }> {
  return apiRequest<{ items: LibraryCardApi[]; page: number; pageSize: number; total: number; hasMore: boolean }>(
    `/api/v1/library/${module}/folders/${folderId}/items`,
    {
      query: {
        page: input?.page,
        pageSize: input?.pageSize,
        sort: input?.sort
      }
    }
  );
}

export async function fetchLibraryFolders(module: ModuleType): Promise<LibraryFolderApi[]> {
  return apiRequest<LibraryFolderApi[]>(`/api/v1/library/${module}/folders`);
}

export async function fetchLibraryItemFolders(module: ModuleType, itemId: string): Promise<LibraryItemFolderApi[]> {
  return apiRequest<LibraryItemFolderApi[]>(`/api/v1/library/${module}/items/${itemId}/folders`);
}

export async function createLibraryFolder(module: ModuleType, name: string): Promise<LibraryFolderApi> {
  return apiRequest<LibraryFolderApi>(`/api/v1/library/${module}/folders`, {
    method: "POST",
    body: { name }
  });
}

export async function moveLibraryItemsToFolder(module: ModuleType, folderId: string, itemIds: string[]): Promise<{ moved: number }> {
  return apiRequest<{ moved: number }>(`/api/v1/library/${module}/folders/${folderId}/items`, {
    method: "POST",
    body: { folderId, itemIds }
  });
}

export async function reorderLibraryFolderItems(module: ModuleType, folderId: string, itemIds: string[]): Promise<{ updated: number; itemIds: string[] }> {
  return apiRequest<{ updated: number; itemIds: string[] }>(`/api/v1/library/${module}/folders/${folderId}/items/reorder`, {
    method: "POST",
    body: { itemIds }
  });
}

export type LibrarySourceRefreshResult = {
  requestedCount: number;
  itemCount: number;
  refreshedCount: number;
  skippedCount: number;
  failedCount: number;
  failures: Array<{ title: string; reason: string }>;
};

export async function refreshLibraryItemsSource(module: ModuleType, itemIds: string[]): Promise<LibrarySourceRefreshResult> {
  return apiRequest<LibrarySourceRefreshResult>(`/api/v1/library/${module}/items/refresh-source`, {
    method: "POST",
    body: { itemIds }
  });
}

export async function removeLibraryItemFromFolder(module: ModuleType, folderId: string, itemId: string): Promise<{ removed: number }> {
  return apiRequest<{ removed: number }>(`/api/v1/library/${module}/folders/${folderId}/items/${itemId}`, {
    method: "DELETE"
  });
}

export async function exportLibraryFolderBackup(module: ModuleType, folderId: string): Promise<LibraryFolderBackupPayload> {
  return apiRequest<LibraryFolderBackupPayload>(`/api/v1/library/${module}/folders/${folderId}/export`);
}

export async function importLibraryFolderBackup(
  module: ModuleType,
  folderId: string,
  payload: LibraryFolderBackupPayload
): Promise<LibraryFolderImportResult> {
  return apiRequest<LibraryFolderImportResult>(`/api/v1/library/${module}/folders/${folderId}/import`, {
    method: "POST",
    body: payload
  });
}

export async function bindLibraryFolderSourceSync(
  module: ModuleType,
  folderId: string,
  input: {
    source: string;
    sourceFolderId: string;
    sourceFolderName?: string;
    pageLimit: number;
    lastSyncedAt?: string | null;
    lastSyncSummary?: Omit<LibraryFolderSourceSyncHistoryApi, "syncedAt">;
  }
): Promise<LibraryFolderApi | null> {
  return apiRequest<LibraryFolderApi | null>(`/api/v1/library/${module}/folders/${folderId}/source-sync`, {
    method: "POST",
    body: input
  });
}

export async function deleteLibraryFolder(module: ModuleType, folderId: string): Promise<{ id: string; deleted: boolean }> {
  return apiRequest<{ id: string; deleted: boolean }>(`/api/v1/library/${module}/folders/${folderId}`, {
    method: "DELETE",
    body: { cleanupReferences: true }
  });
}
