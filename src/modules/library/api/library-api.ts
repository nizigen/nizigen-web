import { ModuleType } from "@/domain/entities/common";
import { apiRequest } from "@/lib/api/client";

export type LibraryCardApi = {
  id: string;
  module: ModuleType;
  title: string;
  coverUrl?: string | null;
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
  itemCount: number;
  createdAt: string;
  updatedAt: string;
};

export async function fetchLibraryCards(module: ModuleType): Promise<LibraryCardApi[]> {
  return apiRequest<LibraryCardApi[]>(`/api/v1/library/${module}`);
}

export async function fetchLibraryFolderCards(
  module: ModuleType,
  folderId: string,
  input?: { page?: number; pageSize?: number }
): Promise<{ items: LibraryCardApi[]; page: number; pageSize: number; total: number; hasMore: boolean }> {
  return apiRequest<{ items: LibraryCardApi[]; page: number; pageSize: number; total: number; hasMore: boolean }>(
    `/api/v1/library/${module}/folders/${folderId}/items`,
    {
      query: {
        page: input?.page,
        pageSize: input?.pageSize
      }
    }
  );
}

export async function fetchLibraryFolders(module: ModuleType): Promise<LibraryFolderApi[]> {
  return apiRequest<LibraryFolderApi[]>(`/api/v1/library/${module}/folders`);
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

export async function deleteLibraryFolder(module: ModuleType, folderId: string): Promise<{ id: string; deleted: boolean }> {
  return apiRequest<{ id: string; deleted: boolean }>(`/api/v1/library/${module}/folders/${folderId}`, {
    method: "DELETE",
    body: { cleanupReferences: true }
  });
}
