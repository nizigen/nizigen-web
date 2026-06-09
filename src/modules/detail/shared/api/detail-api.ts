import { ModuleType } from "@/domain/entities/common";
import { apiRequest } from "@/lib/api/client";

export type DetailApiEpisode = {
  id: number;
  type: number;
  sort: number;
  title: string;
  airdate: string | null;
  sourceChapterId?: string | null;
};

export type DetailApiCharacter = {
  id: number;
  name: string;
  role: string;
  cv: string | null;
  avatarUrl: string | null;
};

export type DetailApiRelationItem = {
  id: number;
  title: string;
  subtitle: string | null;
  releaseDate: string | null;
  coverUrl: string | null;
};

export type DetailApiRelationGroup = {
  relation: string;
  items: DetailApiRelationItem[];
};

export type DetailApiMomentAttachment = {
  assetId: string;
  thumbnailUrl: string;
  caption?: string | null;
};

export type DetailApiMomentSuggestions = {
  mood: "happy" | "calm" | "sad" | "excited" | "tired";
  tags: string[];
  ocr?: {
    status: "no_screenshot" | "not_available" | "text_detected";
    attachmentCount: number;
    text: string | null;
    boundEpisode?: number | null;
    reason?: "OCR_ENGINE_NOT_CONFIGURED";
    source?: "provided-metadata";
  };
};

export type DetailApiCollectionState = {
  key: string;
  label: string;
};

export type DetailApiAiringInfo = {
  nextEpisode?: {
    occurAt: string;
    episodeNumber?: number;
    episodeLabel?: string;
    provider?: string;
    recurrence?: string;
  } | null;
  recurrence?: string | null;
  provider?: string | null;
  hasFutureAiring: boolean;
};

export type DetailApiAnimeDetail = {
  subject: {
    id: string;
    module: ModuleType;
    title: string;
    subtitle?: string | null;
    coverUrl?: string | null;
    source?: string | null;
    sourceItemId?: string | null;
    summary?: string | null;
    totalEpisodes?: number | null;
  };
  collection: {
    favorite: boolean;
    rawStatus: string;
    state?: DetailApiCollectionState | null;
  };
  progressState: {
    current: number;
    total?: number | null;
    unit: string;
    rawStatus: string;
    updatedAt?: string | null;
    state?: DetailApiCollectionState | null;
  };
  airing: DetailApiAiringInfo;
  episodeList: {
    total?: number | null;
    items: DetailApiEpisode[];
  };
  characters: DetailApiCharacter[];
  relations: DetailApiRelationGroup[];
};

export type DetailApiVm = {
  id: string;
  module: ModuleType;
  title: string;
  subtitle?: string | null;
  coverUrl?: string | null;
  status: string;
  collectionState?: {
    key: string;
    label: string;
  } | null;
  animeDetail?: DetailApiAnimeDetail | null;
  progressSummary: string;
  score?: number | null;
  scoreDimensions?: Record<string, number | null> | null;
  favorite: boolean;
  tags: string[];
  source?: string | null;
  sourceItemId?: string | null;
  sourceProgress?: {
    current: number;
    unit: string;
    chapterTitle?: string | null;
    chapterId?: string | null;
    updatedAt?: string | null;
  } | null;
  summary?: string | null;
  totalEpisodes?: number | null;
  episodes?: DetailApiEpisode[];
  characters?: DetailApiCharacter[];
  relations?: DetailApiRelationGroup[];
  progressUpdatedAt?: string | null;
  ratingUpdatedAt?: string | null;
  nextAiringEpisode?: {
    occurAt: string;
    episodeNumber?: number;
    episodeLabel?: string;
    provider?: string;
    recurrence?: string;
  } | null;
  moments: Array<{ id: string; text?: string | null; anchor?: unknown; attachments?: DetailApiMomentAttachment[] }>;
};

export async function fetchDetailVm(module: ModuleType, id: string, nonce?: string): Promise<DetailApiVm> {
  return apiRequest<DetailApiVm>(`/api/v1/detail/${module}/${id}`, {
    query: nonce ? { _r: nonce } : undefined
  });
}

export type PatchDetailProgressPayload = {
  current: number;
  total?: number;
  unit: string;
  status: string;
  expectedUpdatedAt: string;
  page?: number;
  maxPage?: number;
  chapterGroup?: string;
  readEpisodes?: string[];
};

export type PatchDetailRatingPayload = {
  score: number;
  dimensions?: Record<string, number | null>;
  expectedUpdatedAt: string;
};

export type CreateDetailMomentPayload = {
  contentText?: string;
  anchor?: Record<string, unknown>;
  attachments?: Array<{
    assetId: string;
    thumbnailUrl: string;
    caption?: string;
    ocrText?: string;
  }>;
};

export async function patchDetailProgress(module: ModuleType, id: string, payload: PatchDetailProgressPayload): Promise<{ id?: string; updatedAt?: string }> {
  return apiRequest<{ id?: string; updatedAt?: string }>(`/api/v1/detail/${module}/${id}/progress`, {
    method: "PATCH",
    body: payload
  });
}

export async function syncDetailChapters(
  module: ModuleType,
  id: string,
  options?: { page?: number; pageSize?: number }
): Promise<{ total: number; fetched?: number; page?: number; pageSize?: number; hasMore?: boolean; syncedAt: string }> {
  return apiRequest<{ total: number; fetched?: number; page?: number; pageSize?: number; hasMore?: boolean; syncedAt: string }>(
    `/api/v1/detail/${module}/${id}/chapters/sync`,
    {
      method: "POST",
      query: {
        page: options?.page,
        pageSize: options?.pageSize
      }
    }
  );
}

export async function patchDetailRating(module: ModuleType, id: string, payload: PatchDetailRatingPayload): Promise<{ id?: string; updatedAt?: string }> {
  return apiRequest<{ id?: string; updatedAt?: string }>(`/api/v1/detail/${module}/${id}/rating`, {
    method: "PATCH",
    body: payload
  });
}

export async function createDetailMoment(module: ModuleType, id: string, payload: CreateDetailMomentPayload): Promise<{ id: string; text?: string; anchor?: unknown; suggestions?: DetailApiMomentSuggestions }> {
  return apiRequest<{ id: string; text?: string; anchor?: unknown; suggestions?: DetailApiMomentSuggestions }>(`/api/v1/detail/${module}/${id}/moments`, {
    method: "POST",
    body: payload
  });
}

export async function patchDetailMoment(
  module: ModuleType,
  id: string,
  momentId: string,
  payload: { contentText?: string }
): Promise<{ id: string; text?: string; anchor?: unknown }> {
  return apiRequest<{ id: string; text?: string; anchor?: unknown }>(`/api/v1/detail/${module}/${id}/moments/${momentId}`, {
    method: "PATCH",
    body: payload
  });
}

export async function deleteDetailMoment(module: ModuleType, id: string, momentId: string): Promise<{ id: string; deleted: boolean }> {
  return apiRequest<{ id: string; deleted: boolean }>(`/api/v1/detail/${module}/${id}/moments/${momentId}`, {
    method: "DELETE"
  });
}

export async function patchDetailFavorite(module: ModuleType, id: string, favorite: boolean): Promise<{ id: string; favorite: boolean }> {
  return apiRequest<{ id: string; favorite: boolean }>(`/api/v1/detail/${module}/${id}/favorite`, {
    method: "PATCH",
    body: { favorite }
  });
}

export async function deleteDetailItem(module: ModuleType, id: string): Promise<{ id: string; removed: boolean }> {
  return apiRequest<{ id: string; removed: boolean }>(`/api/v1/detail/${module}/${id}`, {
    method: "DELETE"
  });
}
