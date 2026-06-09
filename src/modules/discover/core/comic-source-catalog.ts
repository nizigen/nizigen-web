export type ComicSourceCapability = "aggregate" | "metadata-search" | "configured";
export type ComicSourceAccountMode = "account-password" | "webview" | "cookies";

export type ComicSourceCatalogEntry = {
  source: string;
  label: string;
  veneraKey?: string;
  veneraVersion?: string;
  capability: ComicSourceCapability;
  enabledByDefault: boolean;
  requiresLogin?: boolean;
  supportsFilters?: boolean;
  accountModes?: ComicSourceAccountMode[];
  cookieFields?: string[];
  settingsKeys?: string[];
  features?: {
    favorites?: boolean;
    favoriteList?: boolean;
    favoriteFolders?: boolean;
    detail?: boolean;
    chapters?: boolean;
    images?: boolean;
    comments?: boolean;
    chapterComments?: boolean;
    ratings?: boolean;
    archiveDownload?: boolean;
  };
};

export const COMIC_SOURCE_CATALOG: ComicSourceCatalogEntry[] = [
  { source: "all", label: "全部来源", capability: "aggregate", enabledByDefault: true, supportsFilters: true },
  { source: "bangumi", label: "Bangumi", capability: "metadata-search", enabledByDefault: true, supportsFilters: true },
  { source: "anilist", label: "AniList", capability: "metadata-search", enabledByDefault: true },
  { source: "mangadex", label: "MangaDex", veneraKey: "manga_dex", veneraVersion: "1.1.0", capability: "metadata-search", enabledByDefault: true, supportsFilters: true, settingsKeys: ["image_quality"], features: { detail: true, chapters: true, images: true } },
  { source: "comick", label: "Comick", veneraKey: "comick", veneraVersion: "1.2.0", capability: "metadata-search", enabledByDefault: true, settingsKeys: ["domains"], features: { detail: true } },
  { source: "comic-walker", label: "ComicWalker", veneraKey: "comic_walker", veneraVersion: "1.0.0", capability: "metadata-search", enabledByDefault: true, features: { detail: true } },
  { source: "shonen-jump-plus", label: "Shonen Jump+", veneraKey: "shonen_jump_plus", veneraVersion: "1.1.1", capability: "metadata-search", enabledByDefault: true, features: { detail: true } },
  { source: "copy-manga", label: "拷贝漫画", veneraKey: "copy_manga", veneraVersion: "1.4.1", capability: "metadata-search", enabledByDefault: true, requiresLogin: true, accountModes: ["account-password"], settingsKeys: ["favorites_ordering", "region", "image_quality", "search_api", "base_url", "clear_device_info"], features: { favorites: true, favoriteList: true, detail: true, chapters: true, images: true } },
  { source: "komiic", label: "Komiic", veneraKey: "Komiic", veneraVersion: "1.0.3", capability: "metadata-search", enabledByDefault: false, requiresLogin: true, accountModes: ["account-password"], features: { favorites: true, favoriteList: true, favoriteFolders: true, detail: true, chapters: true, images: true } },
  { source: "baozi", label: "包子漫画", veneraKey: "baozi", veneraVersion: "1.1.6", capability: "metadata-search", enabledByDefault: true, requiresLogin: true, accountModes: ["webview", "cookies"], supportsFilters: true, settingsKeys: ["language", "domains", "cdn_domains", "image_quality", "base_url"], features: { favorites: true, favoriteList: true, detail: true, chapters: true, images: true } },
  { source: "picacg", label: "Picacg", veneraKey: "picacg", veneraVersion: "1.0.5", capability: "metadata-search", enabledByDefault: true, requiresLogin: true, accountModes: ["account-password"], settingsKeys: ["base_url", "imageQuality", "appChannel", "favoriteSort"], features: { favorites: true, favoriteList: true, detail: true, chapters: true, images: true } },
  { source: "nhentai", label: "nHentai", veneraKey: "nhentai", veneraVersion: "1.0.6", capability: "metadata-search", enabledByDefault: true, requiresLogin: true, accountModes: ["webview"], features: { favorites: true, favoriteList: true, detail: true, chapters: true, images: true } },
  { source: "wnacg", label: "WNACG", veneraKey: "wnacg", veneraVersion: "1.0.4", capability: "metadata-search", enabledByDefault: false, requiresLogin: true, accountModes: ["account-password"], settingsKeys: ["refreshDomains", "refreshDomainsOnStart", "base_url", "domainSelection", "domain0"], features: { favorites: true, favoriteList: true, favoriteFolders: true, detail: true, chapters: true, images: true } },
  { source: "ehentai", label: "E-Hentai", veneraKey: "ehentai", veneraVersion: "1.1.8", capability: "metadata-search", enabledByDefault: true, requiresLogin: true, accountModes: ["webview", "cookies"], cookieFields: ["ipb_member_id", "ipb_pass_hash", "igneous", "star"], settingsKeys: ["ehevent", "hvevent", "base_url"], features: { favorites: true, detail: true, chapters: true, images: true } },
  { source: "jm", label: "JM", veneraKey: "jm", veneraVersion: "1.4.0", capability: "metadata-search", enabledByDefault: true, requiresLogin: true, accountModes: ["account-password"], settingsKeys: ["refreshDomains", "refreshDomainsOnStart", "base_url", "apiDomain", "imageStream", "favoriteOrder", "dailyCheckInTask", "dailyCheckIn"], features: { favorites: true, favoriteList: true, favoriteFolders: true, detail: true } },
  { source: "ikmmh", label: "IKMMH", veneraKey: "ikmmh", veneraVersion: "1.0.5", capability: "metadata-search", enabledByDefault: false, requiresLogin: true, accountModes: ["account-password"], features: { favorites: true, favoriteList: true, detail: true, chapters: true, images: true } },
  { source: "hitomi", label: "hitomi.la", veneraKey: "hitomi", veneraVersion: "1.1.2", capability: "metadata-search", enabledByDefault: false, features: { detail: true, chapters: true, images: true } },
  { source: "ykmh", label: "YKMH", veneraKey: "ykmh", veneraVersion: "1.0.0", capability: "metadata-search", enabledByDefault: false, features: { detail: true, chapters: true, images: true } },
  { source: "zaimanhua", label: "再漫画", veneraKey: "zaimanhua", veneraVersion: "1.0.2", capability: "metadata-search", enabledByDefault: false, requiresLogin: true, accountModes: ["account-password"], settingsKeys: ["signTask"], features: { favorites: true, favoriteList: true, detail: true, chapters: true, images: true } },
  { source: "manhuagui", label: "漫画柜", veneraKey: "ManHuaGui", veneraVersion: "1.2.1", capability: "metadata-search", enabledByDefault: false, requiresLogin: true, accountModes: ["account-password"], features: { detail: true, chapters: true, images: true } },
  { source: "manwaba", label: "Manwaba", veneraKey: "manwaba", veneraVersion: "1.0.2", capability: "metadata-search", enabledByDefault: false, settingsKeys: ["base_url"], features: { detail: true, chapters: true, images: true } },
  { source: "lanraragi", label: "Lanraragi", veneraKey: "lanraragi", veneraVersion: "1.1.0", capability: "metadata-search", enabledByDefault: false, requiresLogin: true, accountModes: ["cookies"], cookieFields: ["apiKey"], settingsKeys: ["api", "apiKey", "base_url"], features: { detail: true } },
  { source: "komga", label: "Komga", veneraKey: "komga", veneraVersion: "1.0.0", capability: "metadata-search", enabledByDefault: false, requiresLogin: true, accountModes: ["account-password"], settingsKeys: ["base_url"], features: { detail: true } },
  { source: "mh1234", label: "MH1234", veneraKey: "mh1234", veneraVersion: "1.0.0", capability: "metadata-search", enabledByDefault: false, settingsKeys: ["domains", "base_url"], features: { detail: true, chapters: true, images: true } },
  { source: "ccc", label: "CCC", veneraKey: "ccc", veneraVersion: "1.0.1", capability: "metadata-search", enabledByDefault: false, requiresLogin: true, accountModes: ["account-password", "webview"], features: { favorites: true, favoriteList: true, detail: true, chapters: true } },
  { source: "goda", label: "GoDa", veneraKey: "goda", veneraVersion: "1.0.0", capability: "metadata-search", enabledByDefault: false, settingsKeys: ["domains", "api", "image", "base_url"], features: { detail: true, chapters: true, images: true } },
  { source: "mh18", label: "MH18", veneraKey: "mh18", veneraVersion: "1.0.0", capability: "metadata-search", enabledByDefault: false, settingsKeys: ["domains", "base_url"], features: { detail: true, chapters: true, images: true } },
  { source: "mxs", label: "MXS", veneraKey: "mxs", veneraVersion: "1.0.0", capability: "metadata-search", enabledByDefault: false, settingsKeys: ["domains", "domainCheck", "base_url"], features: { detail: true, chapters: true, images: true } },
  { source: "manhuaren", label: "漫画人", veneraKey: "manhuaren", veneraVersion: "1.0.0", capability: "metadata-search", enabledByDefault: false, features: { detail: true, chapters: true, images: true } },
  { source: "hcomic", label: "H-Comic", veneraKey: "hcomic", veneraVersion: "1.0.0", capability: "metadata-search", enabledByDefault: false, features: { detail: true, chapters: true, images: true } },
  { source: "jcomic", label: "jcomic.net", veneraKey: "jcomic", veneraVersion: "1.0.0", capability: "metadata-search", enabledByDefault: false, features: { detail: true, chapters: true, images: true } },
  { source: "hot-manga", label: "热辣漫画", veneraKey: "hot_manga", veneraVersion: "1.0.0", capability: "metadata-search", enabledByDefault: false, requiresLogin: true, accountModes: ["account-password"], settingsKeys: ["favorites_ordering", "image_quality", "base_url"], features: { favorites: true, favoriteList: true, detail: true, chapters: true, images: true } },
  { source: "kavita", label: "Kavita", veneraKey: "kavita", veneraVersion: "1.0.0", capability: "metadata-search", enabledByDefault: false, requiresLogin: true, accountModes: ["account-password"], settingsKeys: ["base_url"], features: { detail: true } },
  { source: "happy", label: "快乐漫画", veneraKey: "happy", veneraVersion: "1.0.0", capability: "metadata-search", enabledByDefault: false, settingsKeys: ["originalImage", "commentOrder", "cacheTTL", "wipeCache"], features: { detail: true, chapters: true, images: true } }
];

export const COMIC_DISCOVER_SOURCE_IDS = COMIC_SOURCE_CATALOG.map((entry) => entry.source);

export const COMIC_SEARCHABLE_SOURCE_IDS = COMIC_SOURCE_CATALOG.filter(
  (entry) => entry.capability === "aggregate" || entry.capability === "metadata-search"
).map((entry) => entry.source);

export function getComicSourceCatalogEntry(source: string): ComicSourceCatalogEntry | undefined {
  return COMIC_SOURCE_CATALOG.find((entry) => entry.source === source);
}

export function supportsComicSourceFavoriteFolders(source: string): boolean {
  return Boolean(getComicSourceCatalogEntry(source)?.features?.favoriteFolders);
}

export function supportsComicSourceImageReading(source: string): boolean {
  return Boolean(getComicSourceCatalogEntry(source)?.features?.images);
}

