export type NovelSourceCapability = "aggregate" | "metadata-search" | "extension-config" | "catalog-config" | "store-config";

export type NovelSourceCatalogEntry = {
  source: string;
  label: string;
  upstream: "native" | "lnreader" | "ireader" | "manual";
  upstreamKey?: string;
  homepage?: string;
  capability: NovelSourceCapability;
  enabledByDefault: boolean;
  requiresLogin?: boolean;
  accountModes?: Array<"account-password" | "webview" | "cookies">;
  settingsKeys?: string[];
  features?: {
    search?: boolean;
    detail?: boolean;
    chapters?: boolean;
    favorites?: boolean;
    bookstore?: boolean;
  };
};

export const NOVEL_SOURCE_CATALOG: NovelSourceCatalogEntry[] = [
  {
    source: "all",
    label: "全部来源",
    upstream: "native",
    capability: "aggregate",
    enabledByDefault: true,
    features: { search: true, detail: true }
  },
  {
    source: "bangumi",
    label: "Bangumi",
    upstream: "native",
    capability: "metadata-search",
    enabledByDefault: true,
    features: { search: true, detail: true }
  },
  {
    source: "vndb",
    label: "VNDB",
    upstream: "native",
    capability: "metadata-search",
    enabledByDefault: true,
    features: { search: true, detail: true }
  },
  {
    source: "linovelib",
    label: "Linovelib",
    upstream: "lnreader",
    upstreamKey: "linovelib",
    homepage: "https://www.linovelib.com",
    capability: "extension-config",
    enabledByDefault: true,
    features: { search: true, detail: true, chapters: true, favorites: true }
  },
  {
    source: "wenku8",
    label: "Wenku8",
    upstream: "lnreader",
    upstreamKey: "wenku8",
    homepage: "https://www.wenku8.net",
    capability: "extension-config",
    enabledByDefault: true,
    features: { search: true, detail: true, chapters: true, favorites: true }
  },
  {
    source: "sfacg",
    label: "SFACG",
    upstream: "lnreader",
    upstreamKey: "sfacg",
    homepage: "https://book.sfacg.com",
    capability: "extension-config",
    enabledByDefault: true,
    requiresLogin: true,
    accountModes: ["account-password", "webview"],
    features: { search: true, detail: true, chapters: true, favorites: true }
  },
  {
    source: "syosetu",
    label: "Shosetsuka ni Naro",
    upstream: "lnreader",
    upstreamKey: "syosetu",
    homepage: "https://syosetu.com",
    capability: "catalog-config",
    enabledByDefault: true,
    features: { search: true, detail: true, chapters: true }
  },
  {
    source: "kakuyomu",
    label: "Kakuyomu",
    upstream: "lnreader",
    upstreamKey: "kakuyomu",
    homepage: "https://kakuyomu.jp",
    capability: "catalog-config",
    enabledByDefault: true,
    features: { search: true, detail: true, chapters: true }
  },
  {
    source: "novelupdates",
    label: "NovelUpdates",
    upstream: "lnreader",
    upstreamKey: "novelupdates",
    homepage: "https://www.novelupdates.com",
    capability: "catalog-config",
    enabledByDefault: true,
    requiresLogin: true,
    accountModes: ["cookies"],
    features: { search: true, detail: true, chapters: true, favorites: true }
  },
  {
    source: "royalroad",
    label: "Royal Road",
    upstream: "lnreader",
    upstreamKey: "royalroad",
    homepage: "https://www.royalroad.com",
    capability: "catalog-config",
    enabledByDefault: false,
    features: { search: true, detail: true, chapters: true }
  },
  {
    source: "webnovel",
    label: "WebNovel",
    upstream: "lnreader",
    upstreamKey: "webnovel",
    homepage: "https://www.webnovel.com",
    capability: "catalog-config",
    enabledByDefault: false,
    requiresLogin: true,
    accountModes: ["webview", "cookies"],
    features: { search: true, detail: true, chapters: true, favorites: true }
  },
  {
    source: "lightnovelpub",
    label: "LightNovelPub",
    upstream: "lnreader",
    upstreamKey: "lightnovelpub",
    homepage: "https://www.lightnovelpub.com",
    capability: "metadata-search",
    enabledByDefault: false,
    features: { search: true, detail: true, chapters: true }
  },
  {
    source: "baka-tsuki",
    label: "Baka-Tsuki",
    upstream: "lnreader",
    upstreamKey: "baka-tsuki",
    homepage: "https://www.baka-tsuki.org",
    capability: "catalog-config",
    enabledByDefault: false,
    features: { search: true, detail: true, chapters: true }
  },
  {
    source: "bookwalker",
    label: "BookWalker",
    upstream: "manual",
    upstreamKey: "bookwalker",
    homepage: "https://bookwalker.jp",
    capability: "store-config",
    enabledByDefault: false,
    requiresLogin: true,
    accountModes: ["webview"],
    features: { search: true, detail: true, bookstore: true }
  }
];

export const NOVEL_DISCOVER_SOURCE_IDS = NOVEL_SOURCE_CATALOG.map((entry) => entry.source);

export const NOVEL_SEARCHABLE_SOURCE_IDS = NOVEL_SOURCE_CATALOG.filter(
  (entry) => entry.capability === "aggregate" || entry.capability === "metadata-search"
).map((entry) => entry.source);

export function getNovelSourceCatalogEntry(source: string): NovelSourceCatalogEntry | undefined {
  return NOVEL_SOURCE_CATALOG.find((entry) => entry.source === source);
}
