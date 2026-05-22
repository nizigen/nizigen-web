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

export async function fetchLibraryCards(module: ModuleType): Promise<LibraryCardApi[]> {
  return apiRequest<LibraryCardApi[]>(`/api/v1/library/${module}`);
}
