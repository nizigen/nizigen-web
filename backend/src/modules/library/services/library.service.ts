import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { deriveAnimeCollectionState } from "@/modules/detail/services/anime-collection-state";
import { readCalendarScheduleMeta } from "@/modules/discover/services/calendar-schedule-meta";
import { LibraryRepository } from "@/modules/library/repositories/library.repository";

type LibraryCardRow = {
  id: string;
  module: string;
  title: string;
  status: string;
  score?: number;
  progress: string;
  coverUrl: string | null;
  progressCurrent: number | null;
  progressTotal: number | null;
  totalEpisodes: number | null;
  nextAiringEpisode: {
    occurAt: string;
    episodeNumber?: number;
    episodeLabel?: string;
    provider?: string;
    recurrence?: string;
  } | null;
  collectionStateKey: string | null;
  collectionStateLabel: string | null;
  updatedAt: string;
};

function isRecord(input: unknown): input is Record<string, unknown> {
  return Boolean(input && typeof input === "object" && !Array.isArray(input));
}

function readBangumiTotalEpisodes(metadata: unknown): number | null {
  if (!isRecord(metadata)) {
    return null;
  }
  const bangumi = metadata.bangumi;
  if (!isRecord(bangumi)) {
    return null;
  }
  const totalEpisodes = bangumi.totalEpisodes;
  return typeof totalEpisodes === "number" && Number.isFinite(totalEpisodes) ? totalEpisodes : null;
}

function getNextAiringEpisode(metadata: unknown) {
  if (!isRecord(metadata)) {
    return null;
  }
  return readCalendarScheduleMeta(metadata);
}

function deriveAnimeCollectionFields(row: {
  status: string;
  progressCurrent: number;
  totalEpisodes: number | null;
  nextAiringEpisode: ReturnType<typeof getNextAiringEpisode>;
}): { key: string; label: string } {
  return deriveAnimeCollectionState({
    status: row.status,
    progressCurrent: row.progressCurrent,
    totalEpisodes: row.totalEpisodes,
    hasFutureAiring: Boolean(row.nextAiringEpisode)
  });
}

@Injectable()
export class LibraryService {
  constructor(private readonly repo: LibraryRepository) {}

  async getModuleCards(ownerUserId: string, module: ModuleType) {
    const [items, ratings, progress] = await Promise.all([
      this.repo.listByModule(ownerUserId, module),
      this.repo.listRatings(ownerUserId),
      this.repo.listProgress(ownerUserId)
    ]);

    const ratingMap = new Map(ratings.map((r: { itemId: string; score: unknown }) => [r.itemId, Number(r.score)]));
    const progressMap = new Map(progress.map((p: { itemId: string; current: number; total: number | null; unit: string; status: string }) => [p.itemId, p]));

    return items.map((item: { id: string; module: string; title: string; status: string; coverUrl: string | null; metadata: unknown; updatedAt: Date }) => {
      const progressRow = progressMap.get(item.id);
      const current = progressRow?.current ?? 0;
      const totalEpisodes = module === "anime" ? readBangumiTotalEpisodes(item.metadata) : null;
      const nextAiringEpisode = module === "anime" ? getNextAiringEpisode(item.metadata) : null;
      const collectionState = module === "anime"
        ? deriveAnimeCollectionFields({
            status: item.status,
            progressCurrent: current,
            totalEpisodes,
            nextAiringEpisode
          })
        : null;

      return {
        id: item.id,
        module: item.module,
        title: item.title,
        status: item.status,
        score: ratingMap.get(item.id),
        progress: progressRow ? `${progressRow.current}${progressRow.total ? `/${progressRow.total}` : ""} ${progressRow.unit}` : "未开始",
        coverUrl: item.coverUrl,
        progressCurrent: current,
        progressTotal: progressRow?.total ?? totalEpisodes,
        totalEpisodes,
        nextAiringEpisode,
        collectionStateKey: collectionState?.key ?? null,
        collectionStateLabel: collectionState?.label ?? null,
        updatedAt: item.updatedAt.toISOString()
      } satisfies LibraryCardRow;
    });
  }
}
