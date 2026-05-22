import { ModuleType } from "@prisma/client";
import { AnimeCollectionState } from "@/modules/detail/services/anime-collection-state";
import {
  DetailCharacterRow,
  DetailEpisodeRow,
  DetailRelationGroupRow
} from "@/modules/detail/services/bangumi-detail-fetcher";
import { CalendarScheduleMeta } from "@/modules/discover/services/calendar-schedule-meta";

export type AnimeSubjectInfo = {
  id: string;
  module: ModuleType;
  title: string;
  subtitle: string | null;
  coverUrl: string | null;
  source: string | null;
  sourceItemId: string | null;
  summary: string | null;
  totalEpisodes: number | null;
};

export type SubjectCollectionInfo = {
  favorite: boolean;
  rawStatus: string;
  state: AnimeCollectionState | null;
};

export type SubjectProgressInfo = {
  current: number;
  total: number | null;
  unit: string;
  rawStatus: string;
  updatedAt: string | null;
  state: AnimeCollectionState | null;
};

export type SubjectAiringInfo = {
  nextEpisode: CalendarScheduleMeta | null;
  recurrence: string | null;
  provider: string | null;
  hasFutureAiring: boolean;
};

export type EpisodeListInfo = {
  total: number | null;
  items: DetailEpisodeRow[];
};

export type AnimeDetailLayers = {
  subject: AnimeSubjectInfo;
  collection: SubjectCollectionInfo;
  progressState: SubjectProgressInfo;
  airing: SubjectAiringInfo;
  episodeList: EpisodeListInfo;
  characters: DetailCharacterRow[];
  relations: DetailRelationGroupRow[];
};

function buildFallbackRecurrence(nextAiringEpisode: CalendarScheduleMeta | null): string | null {
  if (!nextAiringEpisode?.occurAt) {
    return null;
  }
  return nextAiringEpisode.recurrence ?? `R/${nextAiringEpisode.occurAt}/P7D`;
}

function enrichNextEpisodeFromList(
  nextAiringEpisode: CalendarScheduleMeta | null,
  episodes: DetailEpisodeRow[]
): CalendarScheduleMeta | null {
  if (!nextAiringEpisode) {
    return null;
  }
  const occurDate = nextAiringEpisode.occurAt.slice(0, 10);
  const matched = episodes.find((episode) => episode.airdate === occurDate);
  return {
    ...nextAiringEpisode,
    ...(matched && typeof nextAiringEpisode.episodeNumber !== "number" ? { episodeNumber: matched.sort } : {}),
    ...(matched && !nextAiringEpisode.episodeLabel ? { episodeLabel: `第 ${matched.sort} 话${matched.title ? ` · ${matched.title}` : ""}` } : {})
  };
}

export function buildAnimeDetailLayers(input: {
  item: {
    id: string;
    module: ModuleType;
    title: string;
    subtitle: string | null;
    coverUrl: string | null;
    source: string | null;
    sourceItemId: string | null;
    status: string;
    favorite: boolean;
  };
  progress?: {
    current: number;
    total: number | null;
    unit: string;
    status: string;
    updatedAt: Date;
  } | null;
  summary: string | null;
  totalEpisodes: number | null;
  episodes: DetailEpisodeRow[];
  characters: DetailCharacterRow[];
  relations: DetailRelationGroupRow[];
  collectionState: AnimeCollectionState | null;
  nextAiringEpisode: CalendarScheduleMeta | null;
}): AnimeDetailLayers {
  const progressTotal = input.progress?.total ?? input.totalEpisodes ?? null;
  const nextEpisode = enrichNextEpisodeFromList(input.nextAiringEpisode, input.episodes);
  const recurrence = buildFallbackRecurrence(nextEpisode);

  return {
    subject: {
      id: input.item.id,
      module: input.item.module,
      title: input.item.title,
      subtitle: input.item.subtitle,
      coverUrl: input.item.coverUrl,
      source: input.item.source,
      sourceItemId: input.item.sourceItemId,
      summary: input.summary,
      totalEpisodes: input.totalEpisodes
    },
    collection: {
      favorite: input.item.favorite,
      rawStatus: input.item.status,
      state: input.collectionState
    },
    progressState: {
      current: input.progress?.current ?? 0,
      total: progressTotal,
      unit: input.progress?.unit ?? "episode",
      rawStatus: input.progress?.status ?? input.item.status,
      updatedAt: input.progress?.updatedAt.toISOString() ?? null,
      state: input.collectionState
    },
    airing: {
      nextEpisode,
      recurrence,
      provider: nextEpisode?.provider ?? null,
      hasFutureAiring: Boolean(nextEpisode)
    },
    episodeList: {
      total: input.totalEpisodes,
      items: input.episodes
    },
    characters: input.characters,
    relations: input.relations
  };
}
