import { ModuleType } from "@/domain/entities/common";
import { DiscoverFilters, DiscoverItem } from "@/modules/discover/core/types";
import { apiRequest } from "@/lib/api/client";

export async function fetchDiscoverItems(
  module: ModuleType,
  source?: string,
  keyword?: string,
  filters?: DiscoverFilters
): Promise<DiscoverItem[]> {
  return apiRequest<DiscoverItem[]>(`/api/v1/discover/${module}`, {
    query: {
      source,
      q: keyword,
      tag: filters?.tag,
      year: filters?.year,
      form: filters?.form,
      sort: filters?.sort,
      page: filters?.page,
      pageSize: filters?.pageSize
    },
    timeoutMs: 8000
  });
}

export async function importDiscoverItem(payload: {
  module: ModuleType;
  source: string;
  sourceItemId: string;
  payload: {
    title: string;
    subtitle?: string;
    coverUrl?: string;
    tags?: string[];
    summary?: string;
    meta?: Record<string, unknown>;
  };
}): Promise<{ importedItemId: string; importRecordId: string; updatedExisting?: boolean }> {
  return apiRequest<{ importedItemId: string; importRecordId: string; updatedExisting?: boolean }>("/api/v1/discover/import", {
    method: "POST",
    body: payload
  });
}

export async function resolveDiscoverImportedItem(payload: {
  module: ModuleType;
  source: string;
  sourceItemId: string;
}): Promise<{ importedItemId: string | null }> {
  return apiRequest<{ importedItemId: string | null }>(`/api/v1/discover/${payload.module}/imported-item`, {
    query: {
      source: payload.source,
      sourceItemId: payload.sourceItemId
    }
  });
}

export async function fetchDiscoverPreviewItem(payload: {
  module: ModuleType;
  source: string;
  sourceItemId: string;
}): Promise<DiscoverItem | null> {
  return apiRequest<DiscoverItem | null>(`/api/v1/discover/${payload.module}/preview-item`, {
    query: {
      source: payload.source,
      sourceItemId: payload.sourceItemId
    }
  });
}

export async function fetchDiscoverSourceFavorites(payload: {
  module: ModuleType;
  source: string;
  folderId?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}): Promise<DiscoverItem[]> {
  return apiRequest<DiscoverItem[]>(`/api/v1/discover/${payload.module}/source-favorites`, {
    query: {
      source: payload.source,
      folderId: payload.folderId,
      sort: payload.sort,
      page: payload.page,
      pageSize: payload.pageSize
    }
  });
}

export type DiscoverSourceFavoriteFolder = {
  id: string;
  name: string;
  itemCount?: number | null;
  containsCurrent?: boolean;
};

export async function fetchDiscoverSourceFavoriteFolders(payload: {
  module: ModuleType;
  source: string;
  sourceItemId?: string;
}): Promise<DiscoverSourceFavoriteFolder[]> {
  return apiRequest<DiscoverSourceFavoriteFolder[]>(`/api/v1/discover/${payload.module}/source-favorite-folders`, {
    query: {
      source: payload.source,
      sourceItemId: payload.sourceItemId
    }
  });
}

export async function removeDiscoverSourceFavorite(payload: {
  module: ModuleType;
  source: string;
  sourceItemId: string;
  folderId?: string;
}): Promise<{ source: string; sourceItemId: string; favorited: boolean }> {
  return apiRequest<{ source: string; sourceItemId: string; favorited: boolean }>(`/api/v1/discover/${payload.module}/source-favorites`, {
    method: "DELETE",
    query: {
      source: payload.source,
      sourceItemId: payload.sourceItemId,
      folderId: payload.folderId
    }
  });
}

export async function addDiscoverSourceFavorite(payload: {
  module: ModuleType;
  source: string;
  sourceItemId: string;
  folderId?: string;
}): Promise<{ source: string; sourceItemId: string; favorited: boolean }> {
  return apiRequest<{ source: string; sourceItemId: string; favorited: boolean }>(`/api/v1/discover/${payload.module}/source-favorites`, {
    method: "POST",
    query: {
      source: payload.source,
      sourceItemId: payload.sourceItemId,
      folderId: payload.folderId
    }
  });
}

export async function createDiscoverSourceFavoriteFolder(payload: {
  module: ModuleType;
  source: string;
  name: string;
}): Promise<{ source: string; folderId: string | null; folderName: string | null }> {
  return apiRequest<{ source: string; folderId: string | null; folderName: string | null }>(`/api/v1/discover/${payload.module}/source-favorite-folders`, {
    method: "POST",
    query: {
      source: payload.source
    },
    body: {
      name: payload.name
    }
  });
}

export async function deleteDiscoverSourceFavoriteFolder(payload: {
  module: ModuleType;
  source: string;
  folderId: string;
}): Promise<{ source: string; folderId: string | null; folderName: string | null }> {
  return apiRequest<{ source: string; folderId: string | null; folderName: string | null }>(`/api/v1/discover/${payload.module}/source-favorite-folders`, {
    method: "DELETE",
    query: {
      source: payload.source,
      folderId: payload.folderId
    }
  });
}
