export type AnimeSourceCapability = "aggregate" | "metadata-search" | "rss-search" | "extension-config" | "media-server";

export type AnimeSourceCatalogEntry = {
  source: string;
  label: string;
  upstream: "native" | "animeko" | "aniyomi" | "manual";
  upstreamKey?: string;
  homepage?: string;
  capability: AnimeSourceCapability;
  enabledByDefault: boolean;
  requiresLogin?: boolean;
  accountModes?: Array<"account-password" | "webview" | "cookies">;
  settingsKeys?: string[];
  features?: {
    search?: boolean;
    detail?: boolean;
    episodes?: boolean;
    schedule?: boolean;
    rss?: boolean;
    streaming?: boolean;
  };
};

export const ANIME_SOURCE_CATALOG: AnimeSourceCatalogEntry[] = [
  {
    source: "all",
    label: "All sources",
    upstream: "native",
    capability: "aggregate",
    enabledByDefault: true,
    features: { search: true, detail: true, episodes: true, schedule: true }
  },
  {
    source: "bangumi",
    label: "Bangumi",
    upstream: "native",
    capability: "metadata-search",
    enabledByDefault: true,
    features: { search: true, detail: true, episodes: true, schedule: true }
  },
  {
    source: "anilist",
    label: "AniList",
    upstream: "native",
    capability: "metadata-search",
    enabledByDefault: true,
    features: { search: true, detail: true, episodes: true, schedule: true }
  },
  {
    source: "mikan",
    label: "Mikan",
    upstream: "animeko",
    upstreamKey: "mikan",
    homepage: "https://mikanani.me",
    capability: "rss-search",
    enabledByDefault: true,
    features: { search: true, episodes: true, rss: true }
  },
  {
    source: "dmhy",
    label: "DMHY",
    upstream: "animeko",
    upstreamKey: "dmhy",
    homepage: "https://www.dmhy.org",
    capability: "rss-search",
    enabledByDefault: true,
    features: { search: true, episodes: true, rss: true }
  },
  {
    source: "bangumi-moe",
    label: "Bangumi.moe",
    upstream: "manual",
    upstreamKey: "bangumi-moe",
    homepage: "https://bangumi.moe",
    capability: "rss-search",
    enabledByDefault: true,
    features: { search: true, episodes: true, rss: true }
  },
  {
    source: "nyaa",
    label: "Nyaa",
    upstream: "manual",
    upstreamKey: "nyaa",
    homepage: "https://nyaa.si",
    capability: "rss-search",
    enabledByDefault: false,
    features: { search: true, episodes: true, rss: true }
  },
  {
    source: "acg-rip",
    label: "ACG.RIP",
    upstream: "manual",
    upstreamKey: "acg-rip",
    homepage: "https://acg.rip",
    capability: "rss-search",
    enabledByDefault: true,
    features: { search: true, episodes: true, rss: true }
  },
  {
    source: "jellyfin",
    label: "Jellyfin",
    upstream: "animeko",
    upstreamKey: "jellyfin",
    capability: "media-server",
    enabledByDefault: false,
    requiresLogin: true,
    accountModes: ["account-password"],
    settingsKeys: ["base_url"],
    features: { search: true, detail: true, episodes: true, streaming: true }
  },
  {
    source: "emby",
    label: "Emby",
    upstream: "animeko",
    upstreamKey: "emby",
    capability: "media-server",
    enabledByDefault: false,
    requiresLogin: true,
    accountModes: ["account-password"],
    settingsKeys: ["base_url"],
    features: { search: true, detail: true, episodes: true, streaming: true }
  },
  {
    source: "gogoanime",
    label: "GogoAnime",
    upstream: "aniyomi",
    upstreamKey: "gogoanime",
    homepage: "https://www.gogoanimes.app",
    capability: "metadata-search",
    enabledByDefault: true,
    features: { search: true, detail: true, episodes: true, streaming: true }
  },
  {
    source: "animepahe",
    label: "AnimePahe",
    upstream: "aniyomi",
    upstreamKey: "animepahe",
    homepage: "https://animepahe.ru",
    capability: "metadata-search",
    enabledByDefault: true,
    features: { search: true, detail: true, episodes: true, streaming: true }
  },
  {
    source: "hianime",
    label: "HiAnime",
    upstream: "aniyomi",
    upstreamKey: "hianime",
    homepage: "https://hianime.to",
    capability: "metadata-search",
    enabledByDefault: true,
    settingsKeys: ["preferred_domain"],
    features: { search: true, detail: true, episodes: true, streaming: true }
  },
  {
    source: "allanime",
    label: "AllAnime",
    upstream: "aniyomi",
    upstreamKey: "allanime",
    homepage: "https://allanime.to",
    capability: "metadata-search",
    enabledByDefault: true,
    features: { search: true, detail: true, episodes: true, streaming: true }
  }
];

export const ANIME_DISCOVER_SOURCE_IDS = ANIME_SOURCE_CATALOG.map((entry) => entry.source);

export const ANIME_SEARCHABLE_SOURCE_IDS = ANIME_SOURCE_CATALOG.filter(
  (entry) => entry.capability === "aggregate" || entry.capability === "metadata-search" || entry.capability === "rss-search"
).map((entry) => entry.source);

export function getAnimeSourceCatalogEntry(source: string): AnimeSourceCatalogEntry | undefined {
  return ANIME_SOURCE_CATALOG.find((entry) => entry.source === source);
}
