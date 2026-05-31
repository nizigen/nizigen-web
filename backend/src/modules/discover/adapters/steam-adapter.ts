import { Injectable } from "@nestjs/common";
import {
  DiscoverAdapterQuery,
  DiscoverAdapterResult,
  DiscoverHit,
  DiscoverSourceAdapter
} from "@/modules/discover/adapters/discover-adapter.types";
import { fetchWithProxyFallback } from "@/modules/discover/adapters/proxy-fetch";

type SteamStoreSearchResponse = {
  items?: SteamSearchItem[];
};

type SteamSearchItem = {
  id?: number;
  name?: string;
  tiny_image?: string;
  large_capsule_image?: string;
};

type SteamFeaturedCategoriesResponse = {
  top_sellers?: {
    items?: SteamFeaturedItem[];
  };
  new_releases?: {
    items?: SteamFeaturedItem[];
  };
};

type SteamFeaturedItem = {
  id?: number;
  name?: string;
  large_capsule_image?: string;
  header_image?: string;
};

type SteamAppDetailsResponse = Record<string, { success?: boolean; data?: SteamAppDetails }>;

type SteamAppDetails = {
  steam_appid?: number;
  name?: string;
  short_description?: string;
  header_image?: string;
  capsule_image?: string;
  capsule_imagev5?: string;
  publishers?: string[];
  developers?: string[];
  genres?: Array<{ description?: string }>;
  categories?: Array<{ description?: string }>;
  release_date?: {
    date?: string;
  };
  platforms?: {
    windows?: boolean;
    mac?: boolean;
    linux?: boolean;
  };
  recommendations?: {
    total?: number;
  };
};

const STEAM_PLAY_MODE_LABELS = new Set([
  "Single-player",
  "Multi-player",
  "PvP",
  "Online PvP",
  "LAN PvP",
  "Co-op",
  "Online Co-op",
  "LAN Co-op",
  "Shared/Split Screen",
  "Shared/Split Screen PvP",
  "Shared/Split Screen Co-op",
  "MMO",
  "Cross-Platform Multiplayer",
  "Remote Play Together"
]);

function getSteamStoreBaseUrl(): string {
  return process.env.STEAM_STORE_BASE_URL?.trim() || "https://store.steampowered.com";
}

function getSteamStoreLanguage(): string {
  return process.env.STEAM_STORE_LANGUAGE?.trim() || "schinese";
}

function getSteamStoreCountryCode(): string {
  return process.env.STEAM_STORE_COUNTRY_CODE?.trim() || "us";
}

function getSteamTimeoutMs(): number {
  const configured = Number.parseInt(process.env.STEAM_TIMEOUT_MS ?? "6000", 10);
  if (Number.isNaN(configured) || configured <= 0) {
    return 6000;
  }
  return configured;
}

function buildSteamStoreUrl(appId: number): string {
  return `https://store.steampowered.com/app/${appId}`;
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0);
}

function resolvePlatforms(details?: SteamAppDetails): string[] {
  const platforms = details?.platforms;
  if (!platforms) {
    return [];
  }

  const labels: string[] = [];
  if (platforms.windows) {
    labels.push("Windows");
  }
  if (platforms.mac) {
    labels.push("macOS");
  }
  if (platforms.linux) {
    labels.push("Linux");
  }
  return labels;
}

function resolvePlayModes(details?: SteamAppDetails): string[] {
  if (!details?.categories) {
    return [];
  }

  return details.categories
    .map((entry) => entry.description?.trim())
    .filter((entry): entry is string => Boolean(entry && STEAM_PLAY_MODE_LABELS.has(entry)));
}

function resolveTags(details?: SteamAppDetails): string[] {
  if (!details?.genres) {
    return [];
  }

  return details.genres
    .map((entry) => entry.description?.trim())
    .filter((entry): entry is string => Boolean(entry));
}

function toBaseHit(item: SteamSearchItem | SteamFeaturedItem): DiscoverHit | null {
  if (typeof item.id !== "number" || !item.name?.trim()) {
    return null;
  }

  const coverUrl =
    ("large_capsule_image" in item ? item.large_capsule_image : undefined) ??
    ("header_image" in item ? item.header_image : undefined) ??
    ("tiny_image" in item ? item.tiny_image : undefined) ??
    null;

  return {
    module: "game",
    source: "steam",
    sourceItemId: `steam-${item.id}`,
    title: item.name.trim(),
    subtitle: "Steam",
    coverUrl,
    summary: null,
    tags: [],
    score: null,
    releaseDate: null,
    meta: {
      steamAppId: item.id,
      storeUrl: buildSteamStoreUrl(item.id)
    }
  };
}

function mergeDetails(base: DiscoverHit, details?: SteamAppDetails): DiscoverHit {
  if (!details) {
    return base;
  }

  const baseMeta = base.meta ?? {};
  const steamAppId =
    typeof details.steam_appid === "number"
      ? details.steam_appid
      : typeof baseMeta.steamAppId === "number"
        ? baseMeta.steamAppId
        : null;
  const resolvedTags = resolveTags(details);

  return {
    ...base,
    coverUrl: details.header_image ?? details.capsule_imagev5 ?? details.capsule_image ?? base.coverUrl ?? null,
    summary: details.short_description?.trim() || base.summary,
    tags: resolvedTags.length > 0 ? resolvedTags : base.tags,
    releaseDate: details.release_date?.date?.trim() || base.releaseDate,
    meta: {
      ...baseMeta,
      steamAppId,
      storeUrl: steamAppId ? buildSteamStoreUrl(steamAppId) : baseMeta.storeUrl,
      platforms: resolvePlatforms(details),
      developers: normalizeStringArray(details.developers),
      publishers: normalizeStringArray(details.publishers),
      playModes: resolvePlayModes(details),
      recommendationTotal: details.recommendations?.total ?? null
    }
  };
}

@Injectable()
export class SteamAdapter implements DiscoverSourceAdapter {
  readonly source = "steam";

  private async fetchJson<T>(path: string, signal: AbortSignal): Promise<T> {
    const response = await fetchWithProxyFallback(`${getSteamStoreBaseUrl()}${path}`, {
      method: "GET",
      headers: {
        accept: "application/json",
        "user-agent": "nizigen-web/1.0"
      },
      signal
    }, getSteamTimeoutMs());

    if (!response.ok) {
      throw new Error(`HTTP_${response.status}`);
    }

    return (await response.json()) as T;
  }

  private async fetchSearchItems(input: DiscoverAdapterQuery, signal: AbortSignal): Promise<DiscoverHit[]> {
    const keyword = input.q?.trim();
    const page = Math.max(1, input.page ?? 1);
    const pageSize = Math.max(1, Math.min(12, input.pageSize ?? 12));
    if (keyword) {
      const params = new URLSearchParams({
        term: keyword,
        l: getSteamStoreLanguage(),
        cc: getSteamStoreCountryCode()
      });
      const payload = await this.fetchJson<SteamStoreSearchResponse>(`/api/storesearch?${params.toString()}`, signal);
      return (payload.items ?? [])
        .slice((page - 1) * pageSize, page * pageSize)
        .map((item) => toBaseHit(item))
        .filter((item): item is DiscoverHit => item !== null);
    }

    const params = new URLSearchParams({
      l: getSteamStoreLanguage(),
      cc: getSteamStoreCountryCode()
    });
    const payload = await this.fetchJson<SteamFeaturedCategoriesResponse>(`/api/featuredcategories?${params.toString()}`, signal);
    const featured = [...(payload.top_sellers?.items ?? []), ...(payload.new_releases?.items ?? [])];

    const deduped = new Map<number, SteamFeaturedItem>();
    for (const item of featured) {
      if (typeof item.id === "number" && !deduped.has(item.id)) {
        deduped.set(item.id, item);
      }
      if (deduped.size >= page * pageSize) {
        break;
      }
    }

    return Array.from(deduped.values())
      .slice((page - 1) * pageSize, page * pageSize)
      .map((item) => toBaseHit(item))
      .filter((item): item is DiscoverHit => item !== null);
  }

  private async enrichHits(hits: DiscoverHit[], signal: AbortSignal): Promise<DiscoverHit[]> {
    return Promise.all(
      hits.map(async (hit) => {
        const meta = hit.meta ?? {};
        const appId = typeof meta.steamAppId === "number" ? meta.steamAppId : Number.NaN;
        if (!Number.isFinite(appId)) {
          return hit;
        }

        try {
          const params = new URLSearchParams({
            appids: String(appId),
            l: getSteamStoreLanguage(),
            cc: getSteamStoreCountryCode()
          });
          const payload = await this.fetchJson<SteamAppDetailsResponse>(`/api/appdetails?${params.toString()}`, signal);
          const details = payload[String(appId)]?.success ? payload[String(appId)]?.data : undefined;
          return mergeDetails(hit, details);
        } catch {
          return hit;
        }
      })
    );
  }

  async search(input: DiscoverAdapterQuery): Promise<DiscoverAdapterResult> {
    const start = Date.now();
    if (input.module !== "game") {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: "UNSUPPORTED_MODULE"
      };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), getSteamTimeoutMs());

    try {
      const baseHits = await this.fetchSearchItems(input, controller.signal);
      const hits = await this.enrichHits(baseHits, controller.signal);
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        hits
      };
    } catch (error) {
      const errorCode =
        error instanceof Error && error.name === "AbortError"
          ? "TIMEOUT"
          : error instanceof Error && error.message.startsWith("HTTP_")
            ? error.message
            : "NETWORK_ERROR";
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}
