import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import {
  DiscoverAdapterQuery,
  DiscoverAdapterResult,
  DiscoverHit,
  DiscoverSourceAdapter
} from "@/modules/discover/adapters/discover-adapter.types";

type AniListMediaType = "ANIME" | "MANGA";

type AniListResponse = {
  data?: {
    Page?: {
      media?: AniListMedia[];
    };
  };
  errors?: Array<{ message?: string; status?: number }>;
};

type AniListMedia = {
  id: number;
  title?: {
    romaji?: string | null;
    english?: string | null;
    native?: string | null;
  } | null;
  description?: string | null;
  coverImage?: {
    extraLarge?: string | null;
    large?: string | null;
    medium?: string | null;
  } | null;
  bannerImage?: string | null;
  genres?: string[] | null;
  averageScore?: number | null;
  popularity?: number | null;
  trending?: number | null;
  status?: string | null;
  format?: string | null;
  startDate?: {
    year?: number | null;
    month?: number | null;
    day?: number | null;
  } | null;
  nextAiringEpisode?: {
    airingAt?: number | null;
    episode?: number | null;
    timeUntilAiring?: number | null;
  } | null;
  siteUrl?: string | null;
};

const ANILIST_QUERY = `
  query DiscoverMedia(
    $page: Int!
    $perPage: Int!
    $type: MediaType!
    $search: String
    $sort: [MediaSort]
    $isAdult: Boolean
  ) {
    Page(page: $page, perPage: $perPage) {
      media(type: $type, search: $search, sort: $sort, isAdult: $isAdult) {
        id
        title {
          romaji
          english
          native
        }
        description(asHtml: false)
        coverImage {
          extraLarge
          large
          medium
        }
        bannerImage
        genres
        averageScore
        popularity
        trending
        status
        format
        startDate {
          year
          month
          day
        }
        nextAiringEpisode {
          airingAt
          episode
          timeUntilAiring
        }
        siteUrl
      }
    }
  }
`;

function mapModuleToAniListType(module: ModuleType): AniListMediaType | null {
  switch (module) {
    case "anime":
      return "ANIME";
    case "comic":
      return "MANGA";
    default:
      return null;
  }
}

function getAniListBaseUrl(): string {
  return process.env.ANILIST_API_BASE_URL?.trim() || "https://graphql.anilist.co";
}

function getAniListTimeoutMs(): number {
  const configured = Number.parseInt(process.env.ANILIST_TIMEOUT_MS ?? "6000", 10);
  if (Number.isNaN(configured) || configured <= 0) {
    return 6000;
  }
  return configured;
}

function buildAniListDate(input?: AniListMedia["startDate"] | null): string | null {
  if (!input?.year) {
    return null;
  }
  const month = input.month ? String(input.month).padStart(2, "0") : "01";
  const day = input.day ? String(input.day).padStart(2, "0") : "01";
  return `${input.year}-${month}-${day}`;
}

function stripHtml(input?: string | null): string | null {
  if (!input) {
    return null;
  }
  return input.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() || null;
}

function buildNextAiringMeta(media: AniListMedia): Record<string, unknown> | null {
  const airingAt = media.nextAiringEpisode?.airingAt;
  const episode = media.nextAiringEpisode?.episode;
  if (typeof airingAt !== "number" || airingAt <= 0) {
    return null;
  }

  const occurAt = new Date(airingAt * 1000).toISOString();
  return {
    occurAt,
    episodeNumber: typeof episode === "number" ? episode : null,
    episodeLabel: typeof episode === "number" ? `第 ${episode} 话` : null,
    provider: "anilist"
  };
}

function toDiscoverHit(module: ModuleType, media: AniListMedia): DiscoverHit {
  const title =
    media.title?.english?.trim() ||
    media.title?.romaji?.trim() ||
    media.title?.native?.trim() ||
    `AniList-${media.id}`;

  const subtitleCandidates = [media.title?.romaji?.trim(), media.title?.native?.trim()].filter(
    (value): value is string => Boolean(value && value !== title)
  );

  return {
    module,
    source: "anilist",
    sourceItemId: `anilist-${media.id}`,
    title,
    subtitle: subtitleCandidates[0] ?? null,
    coverUrl: media.coverImage?.extraLarge ?? media.coverImage?.large ?? media.coverImage?.medium ?? media.bannerImage ?? null,
    summary: stripHtml(media.description),
    tags: media.genres?.filter((genre): genre is string => Boolean(genre)) ?? [],
    score: typeof media.averageScore === "number" ? media.averageScore / 10 : null,
    releaseDate: buildAniListDate(media.startDate),
    meta: {
      aniListId: media.id,
      popularity: media.popularity ?? null,
      trending: media.trending ?? null,
      status: media.status ?? null,
      format: media.format ?? null,
      nextAiringEpisode: buildNextAiringMeta(media),
      siteUrl: media.siteUrl ?? null
    }
  };
}

@Injectable()
export class AniListAdapter implements DiscoverSourceAdapter {
  readonly source = "anilist";

  async search(input: DiscoverAdapterQuery): Promise<DiscoverAdapterResult> {
    const start = Date.now();
    const type = mapModuleToAniListType(input.module);
    if (!type) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: "UNSUPPORTED_MODULE"
      };
    }

    const page = Math.max(1, input.page ?? 1);
    const pageSize = Math.max(1, Math.min(20, input.pageSize ?? 20));
    const search = input.q?.trim() || undefined;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), getAniListTimeoutMs());

    try {
      const response = await fetch(getAniListBaseUrl(), {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json"
        },
        body: JSON.stringify({
          query: ANILIST_QUERY,
          variables: {
            page,
            perPage: pageSize,
            type,
            search,
            isAdult: false,
            sort: search ? ["SEARCH_MATCH", "POPULARITY_DESC"] : ["TRENDING_DESC", "POPULARITY_DESC"]
          }
        }),
        signal: controller.signal
      });

      const latencyMs = Date.now() - start;
      const payload = (await response.json()) as AniListResponse;
      if (!response.ok || payload.errors?.length) {
        const status = payload.errors?.[0]?.status ?? response.status;
        const errorCode = status === 429 ? "RATE_LIMITED" : `HTTP_${status || 500}`;
        return {
          source: this.source,
          healthy: false,
          latencyMs,
          hits: [],
          errorCode
        };
      }

      const media = payload.data?.Page?.media ?? [];
      return {
        source: this.source,
        healthy: true,
        latencyMs,
        hits: media.map((item) => toDiscoverHit(input.module, item))
      };
    } catch (error) {
      const latencyMs = Date.now() - start;
      const errorCode = error instanceof Error && error.name === "AbortError" ? "TIMEOUT" : "NETWORK_ERROR";
      return {
        source: this.source,
        healthy: false,
        latencyMs,
        hits: [],
        errorCode
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}
