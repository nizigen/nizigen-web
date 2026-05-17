import { ModuleType } from "@/domain/entities/common";
import { apiRequest } from "@/lib/api/client";

export type DetailApiEpisode = {
  id: number;
  type: number;
  sort: number;
  title: string;
  airdate: string | null;
};

export type DetailApiCharacter = {
  id: number;
  name: string;
  role: string;
  cv: string | null;
  avatarUrl: string | null;
};

export type DetailApiVm = {
  id: string;
  module: ModuleType;
  title: string;
  subtitle?: string | null;
  coverUrl?: string | null;
  status: string;
  progressSummary: string;
  score?: number | null;
  favorite: boolean;
  tags: string[];
  source?: string | null;
  summary?: string | null;
  totalEpisodes?: number | null;
  episodes?: DetailApiEpisode[];
  characters?: DetailApiCharacter[];
  moments: Array<{ id: string; text?: string | null; anchor?: unknown }>;
};

export async function fetchDetailVm(module: ModuleType, id: string): Promise<DetailApiVm> {
  return apiRequest<DetailApiVm>(`/api/v1/detail/${module}/${id}`);
}

export type PatchDetailProgressPayload = {
  current: number;
  total?: number;
  unit: string;
  status: string;
  expectedUpdatedAt: string;
};

export type PatchDetailRatingPayload = {
  score: number;
  expectedUpdatedAt: string;
};

export type CreateDetailMomentPayload = {
  contentText?: string;
  anchor?: Record<string, unknown>;
};

export async function patchDetailProgress(module: ModuleType, id: string, payload: PatchDetailProgressPayload): Promise<{ id?: string; updatedAt?: string }> {
  return apiRequest<{ id?: string; updatedAt?: string }>(`/api/v1/detail/${module}/${id}/progress`, {
    method: "PATCH",
    body: payload
  });
}

export async function patchDetailRating(module: ModuleType, id: string, payload: PatchDetailRatingPayload): Promise<{ id?: string; updatedAt?: string }> {
  return apiRequest<{ id?: string; updatedAt?: string }>(`/api/v1/detail/${module}/${id}/rating`, {
    method: "PATCH",
    body: payload
  });
}

export async function createDetailMoment(module: ModuleType, id: string, payload: CreateDetailMomentPayload): Promise<{ id: string; text?: string; anchor?: unknown }> {
  return apiRequest<{ id: string; text?: string; anchor?: unknown }>(`/api/v1/detail/${module}/${id}/moments`, {
    method: "POST",
    body: payload
  });
}

export async function patchDetailFavorite(module: ModuleType, id: string, favorite: boolean): Promise<{ id: string; favorite: boolean }> {
  return apiRequest<{ id: string; favorite: boolean }>(`/api/v1/detail/${module}/${id}/favorite`, {
    method: "PATCH",
    body: { favorite }
  });
}
