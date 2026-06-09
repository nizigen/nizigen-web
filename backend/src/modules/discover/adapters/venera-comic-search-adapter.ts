import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import {
  DiscoverAdapterQuery,
  DiscoverAdapterResult,
  DiscoverHit,
  DiscoverSourceAdapter,
  ChapterImages,
  ListChaptersInput,
  SourceChapter,
  SourceFavoriteFolder,
  SourceFavoriteFolderResult,
  SourceFavoriteFolderMutationInput,
  SourceFavoriteFolderMutationResult,
  SourceFavoriteMutationInput,
  SourceFavoriteMutationResult
} from "@/modules/discover/adapters/discover-adapter.types";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";
import {
  buildCopyMangaLoginRequest,
  buildHotMangaLoginRequest,
  buildJmHeaders,
  buildPicacgHeaders
} from "@/modules/settings/services/settings.service";
import { fetchWithProxyFallback } from "@/modules/discover/adapters/proxy-fetch";
import { createDecipheriv, createHash } from "node:crypto";

type SourceSearcher = (input: DiscoverAdapterQuery, context: SearchContext) => Promise<DiscoverHit[]>;

type SearchContext = {
  account: Record<string, unknown> | null;
  fetchJson: <T = Record<string, unknown>>(url: string, init?: RequestInit) => Promise<T>;
  fetchText: (url: string, init?: RequestInit) => Promise<string>;
  baseUrl: (fallback: string) => string;
};

type VeneraComicSource = {
  source: string;
  searcher: SourceSearcher;
};

const MOBILE_UA =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

function text(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (typeof value === "number") return String(value);
  return null;
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function normalizeBaseUrl(input: string | undefined, fallback: string): string {
  const raw = (input || fallback).trim();
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  return withProtocol.replace(/\/+$/, "");
}

function stripTags(value: string): string {
  return value.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function decodeHtml(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function absoluteUrl(url: string | null, base: string): string | null {
  if (!url) return null;
  if (url.startsWith("//")) return `https:${url}`;
  if (/^https?:\/\//i.test(url)) return url;
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
}

function uniqueText(values: unknown[], max = 8): string[] {
  return Array.from(new Set(values.map(text).filter((item): item is string => Boolean(item)))).slice(0, max);
}

function isComicHref(href: string | null): boolean {
  return Boolean(href && /\/(?:g|gallery|comic|comics|manga|manhua|book|album|albums|photos|manga-detail)(?:\/|-|\?|$)/i.test(href));
}

function makeHit(source: string, item: {
  id?: unknown;
  title?: unknown;
  subtitle?: unknown;
  cover?: unknown;
  summary?: unknown;
  tags?: unknown;
  score?: unknown;
  releaseDate?: unknown;
  sourceUrl?: unknown;
  meta?: Record<string, unknown>;
}): DiscoverHit | null {
  const id = text(item.id);
  const title = text(item.title);
  if (!id || !title) return null;
  const scoreNumber = typeof item.score === "number" ? item.score : Number.parseFloat(text(item.score) ?? "");
  return {
    module: "comic" as ModuleType,
    source,
    sourceItemId: `${source}-${id}`,
    title,
    subtitle: text(item.subtitle),
    coverUrl: text(item.cover),
    summary: text(item.summary),
    tags: uniqueText(list(item.tags)),
    score: Number.isFinite(scoreNumber) ? scoreNumber : null,
    releaseDate: text(item.releaseDate),
    meta: {
      sourceUrl: text(item.sourceUrl),
      ...(item.meta ?? {})
    }
  };
}

function dedupeHits(hits: DiscoverHit[]): DiscoverHit[] {
  const seen = new Set<string>();
  return hits.filter((hit) => {
    if (seen.has(hit.sourceItemId)) {
      return false;
    }
    seen.add(hit.sourceItemId);
    return true;
  });
}

function slicePage<T>(items: T[], input: DiscoverAdapterQuery): T[] {
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.max(1, Math.min(50, input.pageSize ?? 24));
  const offset = (page - 1) * pageSize;
  return items.slice(offset, offset + pageSize);
}

function parseCopyLike(source: string, items: unknown[]): DiscoverHit[] {
  return items
    .map((raw) => ({ raw: object(raw), comic: object(object(raw).comic ?? raw) }))
    .map(({ raw, comic }) => {
      const author = list(comic.author).map((entry) => text(object(entry).name)).find(Boolean) ?? null;
      const sourceProgress = readCopyLikeSourceProgress(source, raw, comic);
      return makeHit(source, {
        id: comic.path_word ?? comic.uuid ?? comic.id,
        title: comic.name,
        subtitle: author,
        cover: comic.cover,
        releaseDate: comic.datetime_updated,
        tags: uniqueText(list(comic.theme).map((entry) => text(object(entry).name))),
        sourceUrl: text(comic.path_word) ? `https://www.copy20.com/comic/${text(comic.path_word)}` : null,
        meta: {
          uuid: comic.uuid ?? null,
          pathWord: comic.path_word ?? null,
          ...(sourceProgress ? { sourceProgress } : {})
        }
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function parseProgressChapterNumber(value: string | null): number | null {
  if (!value) return null;
  const match = value.match(/(?:第\s*)?(\d+(?:\.\d+)?)\s*(?:话|話|章|回)?/u);
  if (!match) return null;
  const parsed = Number.parseFloat(match[1] ?? "");
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : null;
}

function readCopyLikeSourceProgress(source: string, raw: Record<string, unknown>, comic: Record<string, unknown>): Record<string, unknown> | null {
  const browse = object(raw.browse ?? raw.last_browse ?? raw.lastBrowse ?? comic.browse);
  const chapterTitle =
    text(browse.chapter_name) ??
    text(browse.chapterName) ??
    text(browse.name) ??
    text(raw.chapter_name) ??
    text(raw.last_chapter_name);
  const chapterId =
    text(browse.chapter_uuid) ??
    text(browse.chapterUuid) ??
    text(browse.uuid) ??
    text(raw.chapter_uuid) ??
    text(raw.last_chapter_uuid);
  const numericCurrent =
    typeof browse.chapter_index === "number" ? browse.chapter_index :
    typeof browse.chapterIndex === "number" ? browse.chapterIndex :
    typeof raw.chapter_index === "number" ? raw.chapter_index :
    null;
  const current = Number.isFinite(numericCurrent) && numericCurrent !== null
    ? Math.max(0, Math.floor(numericCurrent))
    : parseProgressChapterNumber(chapterTitle);
  const updatedAt =
    text(browse.datetime_updated) ??
    text(browse.updated_at) ??
    text(raw.browse_updated_at) ??
    text(raw.datetime_updated);

  if (!chapterTitle && !chapterId && current === null) {
    return null;
  }

  return {
    source,
    unit: "章",
    current,
    chapterTitle,
    chapterId,
    updatedAt
  };
}

function mergeHitSourceProgress(hit: DiscoverHit, progress: Record<string, unknown> | undefined): DiscoverHit {
  if (!progress) {
    return hit;
  }
  return {
    ...hit,
    meta: {
      ...(hit.meta ?? {}),
      sourceProgress: progress
    }
  };
}

function parseCopyChapterGroups(input: Record<string, unknown>): Array<{ key: string; name: string; pathWord: string }> {
  return Object.entries(input)
    .map(([key, raw]) => {
      const group = object(raw);
      const pathWord = text(group.path_word) ?? key;
      return pathWord ? { key, name: text(group.name) ?? key, pathWord } : null;
    })
    .filter((group): group is { key: string; name: string; pathWord: string } => Boolean(group));
}

function parseCopyChapterTotal(input: Record<string, unknown>, group: { key: string; pathWord: string }): number | null {
  const candidates = [
    object(input[group.key]).count,
    object(input[group.key]).total,
    object(input[group.key]).chapter_count,
    list(object(input[group.key]).chapters).length,
    object(input[group.pathWord]).count,
    object(input[group.pathWord]).total,
    object(input[group.pathWord]).chapter_count,
    list(object(input[group.pathWord]).chapters).length
  ];
  const total = candidates.find((value) => typeof value === "number" && Number.isFinite(value) && value >= 0);
  return typeof total === "number" ? total : null;
}

function readCopyGroups(payload: Record<string, unknown>): Record<string, unknown> {
  const results = object(payload.results);
  const groups = object(results.groups);
  return Object.keys(groups).length > 0 ? groups : object(object(results.comic).groups);
}

function parseCopyEmbeddedChapters(groupsRaw: Record<string, unknown>, page: number, pageSize: number): SourceChapter[] {
  const groups = parseCopyChapterGroups(groupsRaw);
  const chapters: SourceChapter[] = [];
  for (const group of groups) {
    const rows = list(object(groupsRaw[group.key]).chapters).length > 0
      ? list(object(groupsRaw[group.key]).chapters)
      : list(object(groupsRaw[group.pathWord]).chapters);
    for (const raw of rows) {
      const chapter = object(raw);
      const sort = chapters.length + 1;
      chapters.push({
        id: text(chapter.uuid) ?? text(chapter.path_word) ?? `${group.pathWord}-${sort}`,
        sort,
        title: text(chapter.name) ?? `Chapter ${sort}`,
        number: text(chapter.index) ?? text(chapter.chapter) ?? String(sort),
        group: group.name,
        updatedAt: text(chapter.datetime_created) ?? text(chapter.datetime_updated),
        externalUrl: null
      });
    }
  }
  const safePageSize = Math.max(1, pageSize);
  const offset = (Math.max(1, page) - 1) * safePageSize;
  return chapters.slice(offset, offset + safePageSize);
}

function isGenericCopyMangaReadEntry(title: string): boolean {
  return /^(?:开始阅读|開始閱讀|立即阅读|立即閱讀|开始看|開始看|阅读|閱讀|start reading|read now)$/i.test(title.trim());
}

function parseCopyMangaHtmlChapters(html: string, base: string, pathWord: string, page = 1, pageSize = 500): SourceChapter[] {
  const chapters = new Map<string, SourceChapter>();
  const chapterPattern = new RegExp(String.raw`<a\b[^>]+href=["']([^"']*/comic/${escapeRegExp(pathWord)}/chapter/[^"']+)["'][\s\S]*?</a>`, "gi");
  for (const match of html.matchAll(chapterPattern)) {
    const anchor = match[0];
    const href = decodeHtml(match[1] ?? "");
    const id = href.split("/chapter/")[1]?.split(/[?#]/)[0];
    if (!id) {
      continue;
    }
    const title =
      decodeHtml(stripTags(anchor.match(/<span[^>]*>([\s\S]*?)<\/span>/i)?.[1] ?? "")) ||
      decodeHtml(anchor.match(/\btitle=["']([^"']+)["']/i)?.[1] ?? "") ||
      decodeHtml(stripTags(anchor)) ||
      "最新章节";
    if (isGenericCopyMangaReadEntry(title)) {
      continue;
    }
    const number = title.match(/(?:第\s*)?(\d+(?:\.\d+)?)\s*(?:话|話|章|回)?/u)?.[1] ?? null;
    const sort = number ? Number.parseFloat(number) : chapters.size + 1;
    chapters.set(id, {
      id,
      sort: Number.isFinite(sort) ? sort : chapters.size + 1,
      title,
      number,
      group: null,
      externalUrl: absoluteUrl(href, base)
    });
  }
  const offset = Math.max(0, (Math.max(1, page) - 1) * Math.max(1, pageSize));
  return [...chapters.values()].sort((left, right) => left.sort - right.sort).slice(offset, offset + Math.max(1, pageSize));
}

function copyMangaPublicBaseCandidates(account: Record<string, unknown> | null): string[] {
  return Array.from(new Set([
    normalizeBaseUrl(accountString(account, "publicBaseUrl") ?? accountString(account, "webBaseUrl"), "https://www.copy20.com"),
    "https://www.copy20.com",
    "https://www.mangacopy.com",
    "https://www.2026copy.com"
  ]));
}

function parseCopySourceItemId(sourceItemId: string): string {
  return sourceItemId.startsWith("copy-manga-")
    ? sourceItemId.slice("copy-manga-".length)
    : sourceItemId;
}

function parseVeneraSourceItemId(source: string, sourceItemId: string): string {
  const prefix = `${source}-`;
  return sourceItemId.startsWith(prefix) ? sourceItemId.slice(prefix.length) : sourceItemId;
}

function parseWnacgSourceItemId(sourceItemId: string): string | null {
  const raw = parseVeneraSourceItemId("wnacg", sourceItemId);
  return raw.match(/(?:aid-|^)(\d+)/i)?.[1] ?? null;
}

function apiBaseCandidates(account: Record<string, unknown> | null, fallback: string, alternates: string[] = []): string[] {
  const preferred = normalizeBaseUrl(accountString(account, "baseUrl"), fallback);
  return Array.from(new Set([preferred, fallback, ...alternates].map((base) => normalizeBaseUrl(base, fallback))));
}

function parseBaoziSourceItemId(sourceItemId: string): string {
  return sourceItemId.startsWith("baozi-")
    ? sourceItemId.slice("baozi-".length)
    : sourceItemId;
}

function metaContent(html: string, key: string): string | null {
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = match[0];
    const name = tag.match(/\b(?:name|property)=["']([^"']+)["']/i)?.[1];
    if (name !== key) continue;
    const value = tag.match(/\bcontent=["']([^"']*)["']/i)?.[1];
    return value ? decodeHtml(value.trim()) : null;
  }
  return null;
}

function parseChineseDate(value: string | null): string | null {
  if (!value) return null;
  const match = value.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
  if (!match) return null;
  return `${match[1]}-${match[2].padStart(2, "0")}-${match[3].padStart(2, "0")}`;
}

function unixTimestampToIso(value: unknown): string | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  const milliseconds = value > 10_000_000_000 ? value : value * 1000;
  return new Date(milliseconds).toISOString();
}

function readExplicitBoolean(input: unknown): boolean | null {
  return typeof input === "boolean" ? input : null;
}

function parseCopyLikeDetail(source: string, comic: Record<string, unknown>, fallbackPathWord: string, groupsRaw: Record<string, unknown> = {}): DiscoverHit | null {
  const authors = list(comic.author).map((entry) => text(object(entry).name)).filter(Boolean);
  const themes = list(comic.theme).map((entry) => text(object(entry).name)).filter(Boolean);
  const status = object(comic.status);
  const statusLabel = text(status.display) ?? text(status.name);
  const sourceFavorite = readExplicitBoolean(comic.is_collect ?? comic.is_collected ?? comic.is_favourite ?? comic.isFavorite);
  const chapterCount = parseCopyChapterGroups(groupsRaw)
    .map((group) => parseCopyChapterTotal(groupsRaw, group) ?? 0)
    .reduce((sum, total) => sum + total, 0);
  const publicBase = source === "hot-manga" ? "https://www.2024manga.com" : "https://www.copy20.com";
  return makeHit(source, {
    id: comic.path_word ?? fallbackPathWord,
    title: comic.name,
    subtitle: authors[0] ?? null,
    cover: comic.cover,
    summary: comic.brief,
    tags: uniqueText([...themes, statusLabel]),
    releaseDate: comic.datetime_updated,
    sourceUrl: `${publicBase}/comic/${text(comic.path_word) ?? fallbackPathWord}`,
    meta: {
      uuid: comic.uuid ?? null,
      pathWord: comic.path_word ?? fallbackPathWord,
      authors,
      status: statusLabel,
      chapterCount: chapterCount > 0 ? chapterCount : null,
      totalChapters: chapterCount > 0 ? chapterCount : null,
      popular: comic.popular ?? null,
      region: comic.region ?? null,
      datetimeUpdated: comic.datetime_updated ?? null,
      lastChapter: object(comic.last_chapter).name ?? null,
      ...(sourceFavorite !== null ? { sourceFavorite: { favorited: sourceFavorite } } : {})
    }
  });
}

function parseCopyMangaDetail(comic: Record<string, unknown>, fallbackPathWord: string, groupsRaw: Record<string, unknown> = {}): DiscoverHit | null {
  return parseCopyLikeDetail("copy-manga", comic, fallbackPathWord, groupsRaw);
}

function parseHotMangaDetail(comic: Record<string, unknown>, fallbackPathWord: string, groupsRaw: Record<string, unknown> = {}): DiscoverHit | null {
  return parseCopyLikeDetail("hot-manga", comic, fallbackPathWord, groupsRaw);
}

const COPY_MANGA_SEARCH_TYPES = new Set(["name", "author", "local"]);
const COPY_MANGA_CATEGORY_TOPS = new Set(["", "japan", "korea", "west", "finish"]);
const COPY_MANGA_CATEGORY_ORDERING = new Set(["-datetime_updated", "datetime_updated", "-popular", "popular"]);
const COPY_MANGA_RANK_AUDIENCES = new Set(["male", "female"]);
const COPY_MANGA_RANK_DATES = new Set(["day", "week", "month", "total"]);

function normalizeCopyMangaSort(input: string | undefined, fallback: string): string {
  if (!input) return fallback;
  if (input.startsWith("*")) return `-${input.slice(1)}`;
  return input;
}

function buildCopyMangaHeaders(token?: string) {
  return buildCopyMangaHeadersForAccount(null, token);
}

function buildCopyMangaHeadersForAccount(account: Record<string, unknown> | null, token = accountToken(account)) {
  const headers = buildCopyMangaLoginRequest({
    username: "",
    password: "",
    salt: "0000",
    timestamp: Math.floor(Date.now() / 1000).toString(),
    date: new Date(),
    device: accountString(account, "device") ?? "discover-search",
    deviceInfo: accountString(account, "deviceInfo") ?? "1234567V-0000",
    pseudoId: accountString(account, "pseudoId") ?? "discover"
  }).headers;
  return token ? { ...headers, authorization: `Token ${token}` } : headers;
}

function buildKomiicHeaders(account: Record<string, unknown> | null): Record<string, string> {
  const token = accountToken(account);
  return {
    referer: "https://komiic.com/",
    "user-agent": DESKTOP_UA,
    "content-type": "application/json",
    ...(token ? { authorization: `Bearer ${token}` } : {})
  };
}

function buildHotMangaHeadersForAccount(account: Record<string, unknown> | null, token = accountToken(account)): Record<string, string> {
  const request = buildHotMangaLoginRequest({ username: "", password: "", salt: "0000" });
  return token ? { ...request.headers, Authorization: `Token ${token}` } : request.headers;
}

function buildZaimanhuaHeaders(account: Record<string, unknown> | null, token = accountToken(account)): Record<string, string> {
  return {
    "user-agent": MOBILE_UA,
    platform: "h5",
    ...(token ? { authorization: `Bearer ${token}` } : {})
  };
}

function hotMangaApiBase(account: Record<string, unknown> | null): string {
  return normalizeBaseUrl(
    accountString(account, "baseUrl") ?? accountString(account, "base_url") ?? accountString(account, "api"),
    "https://api.2024manga.com"
  );
}

function parseKomiicComics(items: unknown[]): DiscoverHit[] {
  return items
    .map((raw) => object(raw))
    .map((comic) => {
      const author = list(comic.authors).map((entry) => text(object(entry).name)).find(Boolean) ?? null;
      const dateUpdated = text(comic.dateUpdated);
      const lastBookUpdate = text(comic.lastBookUpdate);
      const lastChapterUpdate = text(comic.lastChapterUpdate);
      const updatedAt = dateUpdated ?? lastChapterUpdate ?? lastBookUpdate;
      return makeHit("komiic", {
        id: comic.id,
        title: comic.title,
        subtitle: author,
        cover: comic.imageUrl,
        summary: dateUpdated,
        tags: uniqueText(list(comic.categories).map((entry) => text(object(entry).name))),
        releaseDate: updatedAt ?? (text(comic.year) ? `${text(comic.year)}-01-01` : null),
        sourceUrl: text(comic.id) ? `https://komiic.com/comic/${text(comic.id)}` : null,
        meta: {
          status: comic.status ?? null,
          updatedAt,
          dateUpdated: dateUpdated ?? null,
          lastBookUpdate: lastBookUpdate ?? null,
          lastChapterUpdate: lastChapterUpdate ?? null,
          views: comic.views ?? null,
          favoriteCount: comic.favoriteCount ?? null
        }
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function parseKomiicFavoriteFolders(payload: Record<string, unknown>, containedFolderIds: string[] = []): SourceFavoriteFolder[] {
  const contained = new Set(containedFolderIds);
  return list(object(payload.data).folders)
    .map((raw): SourceFavoriteFolder | null => {
      const folder = object(raw);
      const id = text(folder.id);
      const name = text(folder.name);
      if (!id || !name) {
        return null;
      }
      return {
        id,
        name,
        itemCount: typeof folder.comicCount === "number" ? folder.comicCount : null,
        ...(contained.has(id) ? { containsCurrent: true } : {})
      };
    })
    .filter((folder): folder is SourceFavoriteFolder => Boolean(folder));
}

function parseKomiicChapters(items: unknown[], comicId: string, page = 1, pageSize = 500): SourceChapter[] {
  const chapters = items
    .map((raw, index): SourceChapter | null => {
      const chapter = object(raw);
      const id = text(chapter.id);
      const serial = text(chapter.serial) ?? String(index + 1);
      if (!id) return null;
      return {
        id,
        sort: index + 1,
        title: text(chapter.type) === "book" ? `Book ${serial}` : serial,
        number: serial,
        group: text(chapter.type),
        updatedAt: text(chapter.dateUpdated) ?? text(chapter.dateCreated),
        externalUrl: `https://komiic.com/comic/${encodeURIComponent(comicId)}/chapter/${encodeURIComponent(id)}/images/all`
      };
    })
    .filter((chapter): chapter is SourceChapter => Boolean(chapter));
  const requestedPage = Math.max(1, page);
  const requestedPageSize = Math.max(1, Math.min(500, pageSize));
  const offset = (requestedPage - 1) * requestedPageSize;
  return chapters.slice(offset, offset + requestedPageSize);
}

function parseKomiicChapterImages(items: unknown[], comicId: string, chapterId: string): ChapterImages {
  const referer = `https://komiic.com/comic/${encodeURIComponent(comicId)}/chapter/${encodeURIComponent(chapterId)}/images/all`;
  const pages = items
    .map((raw, index) => ({ image: object(raw), index }))
    .map(({ image, index }): ChapterImages["pages"][number] | null => {
      const kid = text(image.kid);
      return kid
        ? {
            index,
            url: `https://komiic.com/api/image/${encodeURIComponent(kid)}`,
            headers: { referer }
          }
        : null;
    })
    .filter((page): page is ChapterImages["pages"][number] => Boolean(page));
  if (pages.length === 0) {
    throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
  }
  return { pages };
}

function parseBaoziCards(html: string, base: string): DiscoverHit[] {
  return dedupeHits([...html.matchAll(/<a[^>]+href=["']([^"']*\/comic\/[^"']+)["'][^>]*class=["'][^"']*comics-card__poster[^"']*["'][\s\S]*?<\/a>\s*<a[^>]+href=["']\1["'][^>]*class=["'][^"']*comics-card__info[^"']*["'][\s\S]*?<\/a>/gi)]
    .map((match) => ({ href: match[1], card: match[0] }))
    .map(({ href, card }) => {
      const id = href?.split("/").filter(Boolean).pop();
      const title =
        decodeHtml(stripTags(card.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i)?.[1] ?? "")) ||
        decodeHtml(card.match(/aria-label=["']([^"']+)["']/i)?.[1] ?? "") ||
        decodeHtml(card.match(/title=["']([^"']+)["']/i)?.[1] ?? "");
      const cover =
        card.match(/<(?:amp-img|img)[^>]+[^>]*(?:src|data-src)=["']([^"']+)["']/i)?.[1]?.replace(/&amp;/g, "&") ??
        null;
      const summary = decodeHtml(stripTags(card.match(/<small[^>]*>([\s\S]*?)<\/small>/i)?.[1] ?? ""));
      const tags = uniqueText([...card.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/gi)].map((tag) => decodeHtml(stripTags(tag[1]))));
      return makeHit("baozi", { id, title, cover: absoluteUrl(cover, base), summary, tags, sourceUrl: absoluteUrl(href, base) });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit)));
}

function parseBaoziBookshelf(html: string, base: string): DiscoverHit[] {
  return dedupeHits([...html.matchAll(/<div[^>]+class=["'][^"']*\bbookshelf-items\b[^"']*["'][^>]*>[\s\S]*?<\/div>\s*<\/div>/gi)]
    .map((match) => match[0])
    .map((card) => {
      const href = card.match(/<h4[^>]*>\s*<a[^>]+href=["']([^"']+)["'][^>]*>/i)?.[1] ??
        card.match(/<a[^>]+href=["']([^"']*\/comic\/[^"']+)["'][^>]*>/i)?.[1] ??
        null;
      const id = href?.split("/").filter(Boolean).pop();
      const title = decodeHtml(stripTags(card.match(/<h4[^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>/i)?.[1] ?? "")) ||
        decodeHtml(card.match(/\btitle=["']([^"']+)["']/i)?.[1] ?? "");
      const cover = card.match(/<(?:amp-img|img)[^>]+(?:src|data-src)=["']([^"']+)["']/i)?.[1] ?? null;
      const lines = [...card.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((line) => decodeHtml(stripTags(line[1])));
      const author = lines.find((line) => /作者|作家|Author/i.test(line))?.replace(/^[^:：]*[:：]\s*/, "").trim() ?? null;
      const latest = lines.find((line) => /更新|最新|chapter|章节|章|話|话/i.test(line)) ?? null;
      return makeHit("baozi", {
        id,
        title,
        subtitle: author,
        cover: absoluteUrl(cover, base),
        summary: latest,
        sourceUrl: absoluteUrl(href, base),
        meta: {
          pathWord: id ?? null
        }
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit)));
}

function cleanupBaoziSummary(summary: string | null, title: string | null): string | null {
  if (!summary) return null;
  let next = summary.replace(/\s+/g, " ").trim();
  if (title) {
    next = next.replace(new RegExp(`^《${escapeRegExp(title)}》[^,，]*[,，]?(《${escapeRegExp(title)}》全集[,，]?)?`), "");
  }
  return next.trim() || summary;
}

function parseBaoziDetail(html: string, base: string, slug: string): DiscoverHit | null {
  const title =
    decodeHtml(stripTags(html.match(/<h1[^>]*class=["'][^"']*comics-detail__title[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "")) ||
    metaContent(html, "og:novel:book_name") ||
    metaContent(html, "og:title")?.replace(/\s*漫画\s*-\s*包子漫画\s*$/u, "") ||
    null;
  const author =
    decodeHtml(stripTags(html.match(/<h2[^>]*class=["'][^"']*comics-detail__author[^"']*["'][^>]*>([\s\S]*?)<\/h2>/i)?.[1] ?? "")) ||
    metaContent(html, "og:novel:author");
  const status = metaContent(html, "og:novel:status");
  const categories = uniqueText((metaContent(html, "og:novel:category") ?? "").split(","));
  const tagList = uniqueText([...html.matchAll(/<span[^>]+class=["'][^"']*tag[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi)].map((tag) => decodeHtml(stripTags(tag[1]))));
  const description =
    decodeHtml(stripTags(html.match(/<p[^>]*class=["'][^"']*comics-detail__desc[^"']*["'][^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? "")) ||
    metaContent(html, "og:description") ||
    metaContent(html, "description");
  const latestChapterName = metaContent(html, "og:novel:latest_chapter_name");
  const latestChapterUrl = metaContent(html, "og:novel:latest_chapter_url");
  const updateDate = parseChineseDate(decodeHtml(stripTags(html.match(/最新：[\s\S]*?<em[^>]*>([\s\S]*?)<\/em>/i)?.[1] ?? "")));
  return makeHit("baozi", {
    id: slug,
    title,
    subtitle: author,
    cover: metaContent(html, "og:image"),
    summary: cleanupBaoziSummary(description, title),
    tags: uniqueText([...tagList, ...categories].filter((tag) => tag !== status), 12),
    releaseDate: updateDate,
    sourceUrl: `${base}/comic/${slug}`,
    meta: {
      author,
      status,
      categories,
      latestChapterName,
      latestChapterUrl,
      pathWord: slug
    }
  });
}

function parseBaoziChapters(html: string, base: string, slug: string, page = 1, pageSize = 500): SourceChapter[] {
  const chapters = new Map<string, SourceChapter>();
  for (const match of html.matchAll(/<a\b[^>]*class=["'][^"']*comics-chapters__item[^"']*["'][^>]*>[\s\S]*?<\/a>/gi)) {
    const anchor = match[0];
    const href = decodeHtml(anchor.match(/\bhref=["']([^"']+)["']/i)?.[1] ?? "");
    if (!href) continue;
    let url: URL;
    try {
      url = new URL(absoluteUrl(href, base) ?? href);
    } catch {
      continue;
    }
    const comicId = url.searchParams.get("comic_id");
    const sectionSlot = url.searchParams.get("section_slot") ?? "0";
    const chapterSlot = url.searchParams.get("chapter_slot");
    if (comicId !== slug || chapterSlot === null) continue;
    const slot = Number.parseInt(chapterSlot, 10);
    if (!Number.isFinite(slot)) continue;
    const title = decodeHtml(stripTags(anchor.match(/<span[^>]*>([\s\S]*?)<\/span>/i)?.[1] ?? "")) || `Chapter ${slot + 1}`;
    const key = `${sectionSlot}:${slot}`;
    if (chapters.has(key)) continue;
    chapters.set(key, {
      id: key,
      sort: slot + 1,
      title,
      number: title.match(/^\d+(?:\.\d+)?/)?.[0] ?? String(slot + 1),
      group: sectionSlot === "0" ? null : `section ${sectionSlot}`,
      externalUrl: url.toString()
    });
  }
  const offset = Math.max(0, (Math.max(1, page) - 1) * Math.max(1, pageSize));
  return [...chapters.values()].sort((left, right) => left.sort - right.sort).slice(offset, offset + Math.max(1, pageSize));
}

function parseBaoziChapterIdentity(chapterId: string): { sectionSlot: string; chapterSlot: string } | null {
  if (!chapterId) return null;
  try {
    const url = new URL(chapterId);
    const sectionSlot = url.searchParams.get("section_slot") ?? "0";
    const chapterSlot = url.searchParams.get("chapter_slot");
    return chapterSlot ? { sectionSlot, chapterSlot } : null;
  } catch {
    const [sectionSlot, chapterSlot] = chapterId.includes(":") ? chapterId.split(":", 2) : ["0", chapterId];
    return chapterSlot ? { sectionSlot: sectionSlot || "0", chapterSlot } : null;
  }
}

function normalizeBaoziImageUrl(rawUrl: string, chapterUrl: string): string | null {
  const decoded = decodeHtml(rawUrl.trim().replace(/\\\//g, "/"));
  if (!decoded || decoded.startsWith("data:")) return null;
  const withoutResize = decoded.replace(/\/w\d{3,4}\//i, "/");
  try {
    return new URL(withoutResize, chapterUrl).toString();
  } catch {
    return null;
  }
}

function parseBaoziChapterImages(html: string, chapterUrl: string): ChapterImages {
  const urls: string[] = [];
  const addUrl = (candidate: string | undefined) => {
    if (!candidate) return;
    const url = normalizeBaoziImageUrl(candidate, chapterUrl);
    if (url && !urls.includes(url)) {
      urls.push(url);
    }
  };

  for (const match of html.matchAll(/<[^>]+class=["'][^"']*\b(?:chapter-img|comic-contain__item)\b[^"']*["'][^>]*>/gi)) {
    const tag = match[0];
    addUrl(tag.match(/\bdata-src=["']([^"']+)["']/i)?.[1] ?? tag.match(/\bsrc=["']([^"']+)["']/i)?.[1]);
  }

  if (urls.length === 0) {
    const container = html.match(/<[^>]+class=["'][^"']*\bcomic-contain\b[^"']*["'][^>]*>[\s\S]*?<\/(?:div|ul|section)>/i)?.[0] ?? html;
    for (const match of container.matchAll(/<(?:amp-img|img)\b[^>]+(?:data-src|src)=["']([^"']+)["'][^>]*>/gi)) {
      addUrl(match[1]);
    }
  }

  if (urls.length === 0) {
    throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
  }

  return {
    pages: urls.map((url, index) => ({
      index,
      url,
      headers: { referer: chapterUrl }
    }))
  };
}

function parseAnchorCards(source: string, html: string, base: string, itemPattern: RegExp): DiscoverHit[] {
  return [...html.matchAll(itemPattern)]
    .map((match) => match[0])
    .map((card) => {
      const href = card.match(/<a[^>]+href=["']([^"']+)["']/i)?.[1] ?? null;
      if (!isComicHref(href)) return null;
      const image = card.match(/<img[^>]+(?:data-src|src)=["']([^"']+)["']/i)?.[1] ?? null;
      const title =
        decodeHtml(stripTags(card.match(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i)?.[1] ?? "")) ||
        decodeHtml(card.match(/title=["']([^"']+)["']/i)?.[1] ?? "") ||
        decodeHtml(stripTags(card.match(/<a[^>]*>([\s\S]*?)<\/a>/i)?.[1] ?? ""));
      const id = href?.split(/[/?#]/).filter(Boolean).pop();
      return makeHit(source, { id: id ?? href, title, cover: absoluteUrl(image, base), sourceUrl: absoluteUrl(href, base) });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function parseYkmhSearch(html: string, base: string): DiscoverHit[] {
  const cards = [...html.matchAll(/<li[^>]+class=["'][^"']*list-comic[^"']*["'][^>]*data-key=["']([^"']+)["'][\s\S]*?<\/li>/gi)]
    .map((match) => ({ id: match[1], card: match[0] }))
    .map(({ id, card }) => {
      const href = card.match(/<a[^>]+href=["']([^"']*\/manhua\/[^"']+)["'][^>]*title=["']([^"']+)["']/i);
      const slug = ykmhSlugFromHref(href?.[1] ?? null) ?? id;
      const image = card.match(/<img[^>]+(?:data-src|src)=["']([^"']+)["']/i)?.[1] ?? null;
      const author = decodeHtml(stripTags(card.match(/<p[^>]+class=["']auth["'][^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? ""));
      const latest = decodeHtml(stripTags(card.match(/<p[^>]+class=["']newPage["'][^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? ""));
      return makeHit("ykmh", {
        id: slug,
        title: href?.[2],
        subtitle: author,
        cover: absoluteUrl(image, base),
        summary: latest,
        sourceUrl: absoluteUrl(href?.[1] ?? null, base),
        meta: { dataKey: id }
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
  if (cards.length > 0) {
    return dedupeHits(cards);
  }

  return [...html.matchAll(/<li\s+data-key=["']([^"']+)["'][\s\S]*?<a[^>]+href=["']([^"']*\/manhua\/[^"']+)["'][^>]*>([\s\S]*?)<\/a><\/li>/gi)]
    .map((match) => makeHit("ykmh", {
      id: ykmhSlugFromHref(match[2]) ?? match[1],
      title: decodeHtml(stripTags(match[3])),
      sourceUrl: absoluteUrl(match[2], base),
      meta: { dataKey: match[1] }
    }))
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function ykmhSlugFromHref(href: string | null): string | null {
  const slug = href?.match(/\/manhua\/([^/?#]+)/i)?.[1];
  return slug ? decodeURIComponent(slug) : null;
}

function parseYkmhSourceItemId(sourceItemId: string): string | null {
  const raw = parseVeneraSourceItemId("ykmh", sourceItemId);
  if (!raw) {
    return null;
  }
  return ykmhSlugFromHref(raw) ?? (raw.replace(/^\/+|\/+$/g, "") || null);
}

function ykmhMobileComicUrl(id: string): string {
  if (/^https?:\/\//i.test(id)) {
    return id.replace(/^https:\/\/www\.ykmh\.net/i, "https://m.ykmh.net").replace(/\/?$/, "/");
  }
  if (id.startsWith("/")) {
    return `https://m.ykmh.net${id}`.replace(/\/?$/, "/");
  }
  if (id.startsWith("manhua/")) {
    return `https://m.ykmh.net/${id}`.replace(/\/?$/, "/");
  }
  return `https://m.ykmh.net/manhua/${encodeURIComponent(id)}/`;
}

function ykmhMobileChapterUrl(chapterId: string): string {
  if (/^https?:\/\//i.test(chapterId)) {
    return chapterId.replace(/^https:\/\/www\.ykmh\.net/i, "https://m.ykmh.net");
  }
  if (chapterId.startsWith("/")) {
    return `https://m.ykmh.net${chapterId}`;
  }
  return `https://m.ykmh.net/${chapterId.replace(/^\/+/, "")}`;
}

function parseYkmhChapters(html: string, page = 1, pageSize = 500): SourceChapter[] {
  const chapters = new Map<string, SourceChapter>();
  const groupBlocks = [...html.matchAll(/<div[^>]+class=["'][^"']*comic-chapters[^"']*["'][\s\S]*?<span[^>]+class=["']Title["'][^>]*>([\s\S]*?)<\/span>[\s\S]*?<ul[^>]*>([\s\S]*?)<\/ul>/gi)];
  const parseBlock = (block: string, groupTitle: string | null) => {
    for (const match of block.matchAll(/<li>\s*<a[^>]+href=["']([^"']+)["'][^>]*>\s*<span[^>]*>([\s\S]*?)<\/span>\s*<\/a>\s*<\/li>/gi)) {
      const href = decodeHtml(match[1] ?? "");
      const title = decodeHtml(stripTags(match[2] ?? "")) || `Chapter ${chapters.size + 1}`;
      const id = href.replace(/^https:\/\/m\.ykmh\.net\//i, "").replace(/^https:\/\/www\.ykmh\.net\//i, "").replace(/^\/+/, "");
      if (!id || chapters.has(id)) {
        continue;
      }
      const number = title.match(/\d+(?:\.\d+)?/)?.[0] ?? String(chapters.size + 1);
      chapters.set(id, {
        id,
        sort: chapters.size + 1,
        title: groupTitle && groupTitle !== "连载列表" ? `[${groupTitle}] ${title}` : title,
        number,
        group: groupTitle && groupTitle !== "连载列表" ? groupTitle : null,
        externalUrl: ykmhMobileChapterUrl(href)
      });
    }
  };
  for (const group of groupBlocks) {
    parseBlock(group[2] ?? "", decodeHtml(stripTags(group[1] ?? "")) || null);
  }
  if (chapters.size === 0) {
    parseBlock(html, null);
  }
  const offset = (Math.max(1, page) - 1) * Math.max(1, pageSize);
  return [...chapters.values()].slice(offset, offset + Math.max(1, pageSize));
}

function parseYkmhDetail(html: string, id: string): DiscoverHit | null {
  const title =
    decodeHtml(stripTags(html.match(/<div[^>]+id=["']comicName["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "")) ||
    metaContent(html, "og:title") ||
    decodeHtml(stripTags(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? ""));
  const cover =
    html.match(/<div[^>]+id=["']Cover["'][\s\S]*?<mip-img[^>]+src=["']([^"']+)["']/i)?.[1] ??
    html.match(/<mip-img[^>]+src=["']([^"']+)["']/i)?.[1] ??
    metaContent(html, "og:image");
  const author = decodeHtml(stripTags(html.match(/<span[^>]+class=["'][^"']*icon01[^"']*["'][^>]*><\/span>\s*<a[^>]*>([\s\S]*?)<\/a>/i)?.[1] ?? ""));
  const rawTags = [...html.matchAll(/<span[^>]+class=["'][^"']*icon02[^"']*["'][^>]*><\/span>([\s\S]*?)<\/p>/gi)]
    .flatMap((match) => [...(match[1] ?? "").matchAll(/<a[^>]*>([\s\S]*?)<\/a>/gi)].map((tag) => decodeHtml(stripTags(tag[1] ?? ""))));
  const status = rawTags.find((tag) => /连载|完结|暂停|休刊/u.test(tag)) ?? null;
  const tags = uniqueText([author, status, ...rawTags.filter((tag) => tag !== status)], 12);
  const summary = decodeHtml(stripTags(html.match(/<mip-showmore[^>]+id=["']showmore-des["'][^>]*>([\s\S]*?)<\/mip-showmore>/i)?.[1] ?? ""))
    .replace(/^\s*介绍\s*[：:]\s*/u, "");
  const chapters = parseYkmhChapters(html);
  return makeHit("ykmh", {
    id,
    title,
    subtitle: author,
    cover: absoluteUrl(cover, "https://m.ykmh.net"),
    summary,
    tags,
    sourceUrl: ykmhMobileComicUrl(id).replace(/^https:\/\/m\.ykmh\.net/i, "https://www.ykmh.net"),
    meta: {
      status,
      latestChapter: chapters[0]?.title ?? null,
      chapterCount: chapters.length,
      totalChapters: chapters.length
    }
  });
}

function parseYkmhChapterImages(html: string, chapterUrl: string): ChapterImages {
  const fromArray = parseJsonStringArray(html.match(/\bchapterImages\s*=\s*(\[[^\]]*\])/i)?.[1]);
  const imageUrls = fromArray.length > 0
    ? fromArray
    : [...html.matchAll(/<img\b[^>]+src=["']([^"']+)["'][^>]*>/gi)]
        .map((match) => decodeHtml(match[1] ?? ""))
        .filter((url) => !/cover|avatar|logo|icon|banner/i.test(url));
  const pages = imageUrls
    .map((url, index): ChapterImages["pages"][number] | null => {
      const absolute = absoluteUrl(url, "https://m.ykmh.net");
      return absolute ? { index, url: absolute, headers: { referer: chapterUrl } } : null;
    })
    .filter((page): page is ChapterImages["pages"][number] => Boolean(page));
  if (pages.length === 0) {
    throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
  }
  return { pages };
}

function parseZaimanhua(items: unknown[]): DiscoverHit[] {
  return items
    .map((raw) => object(raw))
    .map((comic) => {
      const id = [comic.comic_id, comic.id].find((candidate) => text(candidate) && text(candidate) !== "0");
      const latestChapter = text(comic.last_update_chapter_name) ?? text(comic.last_name);
      const updatedAt = unixTimestampToIso(comic.last_updatetime);
      return makeHit("zaimanhua", {
        id,
        title: comic.title ?? comic.name,
        subtitle: comic.authors ?? comic.author,
        cover: comic.cover ?? comic.cover_url ?? comic.vertical_cover,
        summary: comic.description ?? comic.desc ?? latestChapter,
        tags: uniqueText([...splitCsv(comic.types), comic.status]),
        releaseDate: updatedAt,
        sourceUrl: text(comic.comic_py) ? `https://www.zaimanhua.com/comic/${text(comic.comic_py)}/` : null,
        meta: {
          rawId: comic.comic_id ?? comic.id ?? null,
          pathWord: comic.comic_py ?? null,
          aliasName: comic.alias_name ?? null,
          latestChapter,
          latestChapterId: comic.last_update_chapter_id ?? null,
          updatedAt
        }
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function zaimanhuaTagNames(value: unknown): string[] {
  return list(value)
    .map((entry) => text(object(entry).tag_name ?? object(entry).name ?? entry))
    .filter((item): item is string => Boolean(item));
}

function normalizeZaimanhuaChapterTitle(title: string): string {
  return title.replace(/^(?:连载版?)?(\d+(?:\.\d+)?)([话卷])?$/u, (_match, number: string, unit: string | undefined) => `第${number}${unit || "话"}`);
}

function parseZaimanhuaChapters(rawGroups: unknown, comicId: string, page = 1, pageSize = 500): SourceChapter[] {
  const chapters: SourceChapter[] = [];
  for (const rawGroup of list(rawGroups)) {
    const group = object(rawGroup);
    const groupTitle = text(group.title) ?? "默认";
    for (const rawChapter of [...list(group.data)].reverse()) {
      const chapter = object(rawChapter);
      const id = text(chapter.chapter_id ?? chapter.id);
      if (!id) {
        continue;
      }
      const title = normalizeZaimanhuaChapterTitle(text(chapter.chapter_title ?? chapter.title ?? chapter.name) ?? `Chapter ${chapters.length + 1}`);
      chapters.push({
        id,
        sort: chapters.length + 1,
        title,
        number: title.match(/\d+(?:\.\d+)?/)?.[0] ?? String(chapters.length + 1),
        group: groupTitle,
        externalUrl: `https://www.zaimanhua.com/comic/${encodeURIComponent(comicId)}/${encodeURIComponent(id)}`
      });
    }
  }
  const offset = (Math.max(1, page) - 1) * Math.max(1, pageSize);
  return chapters.slice(offset, offset + Math.max(1, pageSize));
}

function parseZaimanhuaDetailPayload(payload: Record<string, unknown>, fallbackId: string): DiscoverHit | null {
  const data = object(object(payload.data).data ?? payload.data);
  const id = text(data.comic_id ?? data.id) ?? fallbackId;
  const authors = zaimanhuaTagNames(data.authors);
  const status = zaimanhuaTagNames(data.status);
  const types = zaimanhuaTagNames(data.types);
  const chapters = parseZaimanhuaChapters(data.chapters, id);
  return makeHit("zaimanhua", {
    id,
    title: data.title ?? data.name,
    subtitle: authors.join(" "),
    cover: data.cover,
    summary: data.description,
    tags: uniqueText([...authors, ...status, ...types], 16),
    releaseDate: unixTimestampToIso(data.last_updatetime),
    sourceUrl: `https://www.zaimanhua.com/comic/${encodeURIComponent(id)}/`,
    meta: {
      latestChapter: text(data.last_update_chapter_name ?? data.last_name),
      chapterCount: chapters.length,
      totalChapters: chapters.length,
      updatedAt: unixTimestampToIso(data.last_updatetime)
    }
  });
}

function parseZaimanhuaChapterImages(payload: Record<string, unknown>, comicId: string, chapterId: string): ChapterImages {
  const data = object(object(payload.data).data ?? payload.data);
  const urls = list(data.page_url_hd).length > 0 ? list(data.page_url_hd) : list(data.page_url);
  const referer = `https://www.zaimanhua.com/comic/${encodeURIComponent(comicId)}/${encodeURIComponent(chapterId)}`;
  const pages = urls
    .map((url, index): ChapterImages["pages"][number] | null => {
      const imageUrl = text(url);
      return imageUrl ? { index, url: imageUrl, headers: { referer } } : null;
    })
    .filter((page): page is ChapterImages["pages"][number] => Boolean(page));
  if (pages.length === 0) {
    throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
  }
  return { pages };
}

function parsePicacg(items: unknown[], base: string): DiscoverHit[] {
  return items
    .map((raw) => object(raw))
    .map((comic) => {
      const thumb = object(comic.thumb);
      const cover = text(thumb.fileServer) && text(thumb.path) ? `${text(thumb.fileServer)}/static/${text(thumb.path)}` : null;
      return makeHit("picacg", {
        id: comic._id,
        title: comic.title,
        subtitle: comic.author,
        cover,
        summary: comic.description ?? comic.likesCount,
        tags: uniqueText([...list(comic.tags), ...list(comic.categories)]),
        sourceUrl: `${base}/comics/${text(comic._id) ?? ""}`,
        meta: { pagesCount: comic.pagesCount ?? null, totalLikes: comic.totalLikes ?? comic.likesCount ?? null }
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function parsePicacgDetail(comic: Record<string, unknown>, base: string, fallbackId: string): DiscoverHit | null {
  const thumb = object(comic.thumb);
  const cover = text(thumb.fileServer) && text(thumb.path) ? `${text(thumb.fileServer)}/static/${text(thumb.path)}` : null;
  const creator = object(comic._creator);
  return makeHit("picacg", {
    id: comic._id ?? fallbackId,
    title: comic.title,
    subtitle: comic.author ?? creator.name,
    cover,
    summary: comic.description,
    tags: uniqueText([...list(comic.tags), ...list(comic.categories)]),
    releaseDate: text(comic.updated_at),
    sourceUrl: `${base}/comics/${text(comic._id) ?? fallbackId}`,
    meta: {
      pagesCount: comic.pagesCount ?? null,
      totalLikes: comic.totalLikes ?? comic.likesCount ?? null,
      commentsCount: comic.commentsCount ?? null,
      sourceFavorite: {
        favorited: comic.isFavourite === true
      }
    }
  });
}

function parsePicacgChapters(items: unknown[], page = 1, pageSize = 500): SourceChapter[] {
  const chapters: SourceChapter[] = [];
  for (const raw of items) {
    const episode = object(raw);
    const order = typeof episode.order === "number" && Number.isFinite(episode.order)
      ? episode.order
      : Number.parseInt(text(episode.order) ?? "", 10);
    if (!Number.isFinite(order) || order <= 0) {
      continue;
    }
    const title = text(episode.title) ?? `第 ${order} 话`;
    chapters.push({
      id: String(order),
      sort: order,
      title,
      number: title.match(/\d+(?:\.\d+)?/)?.[0] ?? String(order),
      updatedAt: text(episode.updated_at),
      externalUrl: null
    });
  }
  chapters.sort((left, right) => left.sort - right.sort);
  const offset = (Math.max(1, page) - 1) * Math.max(1, pageSize);
  return chapters.slice(offset, offset + Math.max(1, pageSize));
}

function parsePicacgChapterImagePages(items: unknown[]): ChapterImages {
  const pages: ChapterImages["pages"] = [];
  for (const [index, raw] of items.entries()) {
    const page = object(raw);
    const media = object(page.media);
    const fileServer = text(media.fileServer) ?? text(page.fileServer);
    const path = text(media.path) ?? text(page.path);
    if (!fileServer || !path) {
      continue;
    }
    pages.push({
      index,
      url: `${fileServer.replace(/\/+$/, "")}/static/${path.replace(/^\/+/, "")}`,
      headers: { referer: "https://picacg.com/" }
    });
  }
  if (pages.length === 0) {
    throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
  }
  return { pages };
}

function parseKomga(items: unknown[], base: string): DiscoverHit[] {
  return items
    .map((raw) => object(raw))
    .map((series) => {
      const metadata = object(series.metadata);
      const id = text(series.id);
      return makeHit("komga", {
        id,
        title: metadata.title ?? series.name,
        subtitle: metadata.status,
        cover: id ? `${base}/api/v1/series/${id}/thumbnail` : null,
        summary: metadata.summary,
        tags: uniqueText(list(metadata.genres)),
        sourceUrl: `${base}/series/${id}`,
        meta: { libraryId: series.libraryId ?? null }
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function parseKavita(items: unknown[], base: string): DiscoverHit[] {
  return items
    .map((raw) => object(raw))
    .map((series) => {
      const id = text(series.id);
      return makeHit("kavita", {
        id,
        title: series.name ?? series.localizedName,
        subtitle: series.originalName,
        cover: id ? `${base}/api/Image/series-cover?seriesId=${id}` : null,
        summary: series.summary,
        sourceUrl: `${base}/library/${text(series.libraryId) ?? ""}/series/${id}`,
        meta: { libraryId: series.libraryId ?? null }
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function parseLanraragi(items: unknown[], base: string): DiscoverHit[] {
  return items
    .map((raw) => object(raw))
    .map((archive) => {
      const id = text(archive.arcid);
      return makeHit("lanraragi", {
        id,
        title: archive.title ?? archive.filename ?? archive.arcid,
        cover: id ? `${base}/api/archives/${id}/thumbnail` : null,
        tags: uniqueText(list(archive.tags)),
        sourceUrl: `${base}/reader?id=${id}`,
        meta: { isLocal: true }
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function accountString(account: Record<string, unknown> | null, key: string): string | undefined {
  return text(account?.[key]) ?? undefined;
}

function accountToken(account: Record<string, unknown> | null): string | undefined {
  return accountString(account, "token");
}

function accountCookie(account: Record<string, unknown> | null): string | undefined {
  return accountString(account, "cookie");
}

function accountCookieFromFields(account: Record<string, unknown> | null, fields: string[]): string | undefined {
  const direct = accountCookie(account);
  if (direct) {
    return direct;
  }
  const pairs = fields
    .map((field) => {
      const value = accountString(account, field);
      return value ? `${field}=${value}` : null;
    })
    .filter((pair): pair is string => Boolean(pair));
  return pairs.length > 0 ? pairs.join("; ") : undefined;
}

function accountAuth(account: Record<string, unknown> | null): string | undefined {
  return accountString(account, "auth");
}

function splitCsv(value: unknown): string[] {
  return text(value)?.split(",").map((item) => item.trim()).filter(Boolean) ?? [];
}

function keywordTokens(value: string | undefined): string[] {
  return value?.toLowerCase().split(/\s+/).map((item) => item.trim()).filter((item) => item.length >= 2) ?? [];
}

function matchesKeyword(hit: DiscoverHit, tokens: string[]): boolean {
  if (tokens.length === 0) {
    return true;
  }
  const haystack = [hit.title, hit.subtitle, hit.summary, ...(hit.tags ?? [])].filter(Boolean).join(" ").toLowerCase();
  return tokens.some((token) => haystack.includes(token));
}

function parseManwabaStatus(value: unknown): string | null {
  if (value === 0 || value === "0") {
    return "连载中";
  }
  if (value === 1 || value === "1") {
    return "已完结";
  }
  return text(value);
}

function parseManwabaDetail(comic: Record<string, unknown>, base: string, fallbackId: string): DiscoverHit | null {
  const id = text(comic.id) ?? fallbackId;
  const updatedAt = unixTimestampToIso(comic.editTime);
  const status = parseManwabaStatus(comic.status);
  return makeHit("manwaba", {
    id,
    title: comic.title,
    subtitle: comic.author,
    cover: comic.cover ?? comic.pic,
    summary: comic.intro ?? comic.description,
    tags: uniqueText([...splitCsv(comic.tags), status]),
    releaseDate: updatedAt,
    sourceUrl: `${base.replace(/\/api$/, "")}/comic/${id}`,
    meta: {
      status,
      updatedAt,
      editTime: comic.editTime ?? null
    }
  });
}

function parseManwaba(items: unknown[]): DiscoverHit[] {
  return items
    .map((raw) => object(raw))
    .map((comic) => parseManwabaDetail(comic, "https://www.mhtmh.org/api", text(comic.id) ?? ""))
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function parseManwabaChapters(items: unknown[], page = 1, pageSize = 500): SourceChapter[] {
  const chapters: SourceChapter[] = [];
  for (const [index, raw] of items.entries()) {
    const chapter = object(raw);
    const id = text(chapter.id);
    if (!id) continue;
    const sort = typeof chapter.sort === "number" && Number.isFinite(chapter.sort)
      ? chapter.sort
      : index + 1;
    const title = text(chapter.title) ?? `Chapter ${sort}`;
    chapters.push({
      id,
      sort,
      title,
      number: title.match(/\d+(?:\.\d+)?/)?.[0] ?? String(sort),
      updatedAt: unixTimestampToIso(chapter.editTime)
    });
  }
  chapters.sort((left, right) => left.sort - right.sort);
  const offset = (Math.max(1, page) - 1) * Math.max(1, pageSize);
  return chapters.slice(offset, offset + Math.max(1, pageSize));
}

function parseManwabaChapterImages(items: unknown[], referer: string): ChapterImages["pages"] {
  return items
    .map((raw, index): ChapterImages["pages"][number] | null => {
      const image = object(raw);
      const url = text(image.url ?? image.src ?? image.image);
      return url ? { index, url, headers: { referer } } : null;
    })
    .filter((page): page is ChapterImages["pages"][number] => Boolean(page));
}

function parseManhuaGuiDetail(html: string, base: string, id: string): DiscoverHit | null {
  const title = decodeHtml(stripTags(html.match(/<div[^>]+class=["']book-title["'][\s\S]*?<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "")) ||
    metaContent(html, "og:title") ||
    decodeHtml(stripTags(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "")).replace(/\s*漫画[\s\S]*$/u, "");
  const subtitle = decodeHtml(stripTags(html.match(/<div[^>]+class=["']book-title["'][\s\S]*?<h2[^>]*>([\s\S]*?)<\/h2>/i)?.[1] ?? "")) ||
    decodeHtml(stripTags(html.match(/漫画别名：[\s\S]*?<span[^>]*>([\s\S]*?)<\/span>/i)?.[1] ?? ""));
  const cover = html.match(/<p[^>]+class=["']hcover["'][\s\S]*?<img[^>]+src=["']([^"']+)["']/i)?.[1] ??
    html.match(/<img[^>]+src=["']([^"']+)["'][^>]+alt=["'][^"']*["'][\s\S]*?<span[^>]+class=["']status["']/i)?.[1] ??
    metaContent(html, "og:image");
  const author = decodeHtml(stripTags(html.match(/漫画作者：[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i)?.[1] ?? ""));
  const status = decodeHtml(stripTags(html.match(/漫画状态：[\s\S]*?<span[^>]+class=["']red["'][^>]*>([\s\S]*?)<\/span>/i)?.[1] ?? ""));
  const updateDate = html.match(/最近于\s*\[<span[^>]*>(\d{4}-\d{2}-\d{2})<\/span>\]/i)?.[1] ?? null;
  const latestChapter = decodeHtml(stripTags(html.match(/更新至\s*\[\s*<a[^>]*>([\s\S]*?)<\/a>/i)?.[1] ?? ""));
  const summary =
    decodeHtml(stripTags(html.match(/<div[^>]+id=["']intro-cut["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "")) ||
    metaContent(html, "description");
  const tags = uniqueText([
    ...html.matchAll(/<div[^>]+class=["']crumb[^"']*["'][\s\S]*?<a[^>]+title=["']([^"']+)["'][^>]*>/gi)
  ].map((match) => decodeHtml(match[1])));
  const chapterCount = [...html.matchAll(/<a[^>]+href=["']\/comic\/\d+\/\d+\.html["'][^>]*title=["']([^"']+)["']/gi)].length;
  return makeHit("manhuagui", {
    id,
    title,
    subtitle: subtitle || author,
    cover: absoluteUrl(cover, base),
    summary,
    tags: uniqueText([author, status, ...tags].filter(Boolean), 12),
    releaseDate: updateDate,
    sourceUrl: `${base}/comic/${id}/`,
    meta: {
      author: author || null,
      status: status || null,
      latestChapter: latestChapter || null,
      chapterCount: chapterCount > 0 ? chapterCount : null,
      totalChapters: chapterCount > 0 ? chapterCount : null
    }
  });
}

function parseManhuaGuiChapters(html: string, base: string, comicId: string, page = 1, pageSize = 500): SourceChapter[] {
  const chapters = new Map<string, SourceChapter>();
  const chapterPattern = new RegExp(`<a[^>]+href=["']([^"']*/comic/${escapeRegExp(comicId)}/(\\d+)\\.html[^"']*)["'][^>]*(?:title=["']([^"']+)["'])?[^>]*>([\\s\\S]*?)<\\/a>`, "gi");
  for (const match of html.matchAll(chapterPattern)) {
    const id = match[2];
    if (!id || chapters.has(id)) {
      continue;
    }
    const rawTitle = decodeHtml(stripTags(match[3] ?? match[4] ?? ""));
    const title = rawTitle || `Chapter ${chapters.size + 1}`;
    chapters.set(id, {
      id,
      sort: chapters.size + 1,
      title,
      number: title.match(/\d+(?:\.\d+)?/)?.[0] ?? String(chapters.size + 1),
      externalUrl: absoluteUrl(match[1] ?? null, base)
    });
  }
  const requestedPage = Math.max(1, page);
  const requestedPageSize = Math.max(1, Math.min(500, pageSize));
  const offset = (requestedPage - 1) * requestedPageSize;
  return [...chapters.values()].slice(offset, offset + requestedPageSize);
}

function trimJcomicTitle(value: string): string {
  return value.replace(/\s*\(\d+\)\s*$/u, "").trim();
}

function parseJcomicChapters(html: string, comicId: string, base: string, page = 1, pageSize = 500): SourceChapter[] {
  const chapters = new Map<string, SourceChapter>();
  const pattern = new RegExp(`<a[^>]+href=["']([^"']*/page/${escapeRegExp(comicId)}/([^"'/?#]+)[^"']*)["'][^>]*>([\\s\\S]*?)<\\/a>`, "gi");
  for (const match of html.matchAll(pattern)) {
    const id = decodeURIComponent(match[2] ?? "");
    if (!id || chapters.has(id)) {
      continue;
    }
    const title =
      decodeHtml(stripTags((match[3] ?? "").match(/<button[^>]*>([\s\S]*?)<\/button>/i)?.[1] ?? "")) ||
      decodeHtml(stripTags(match[3] ?? "")) ||
      `第${id}話`;
    chapters.set(id, {
      id,
      sort: chapters.size + 1,
      title,
      number: title.match(/\d+(?:\.\d+)?/)?.[0] ?? id,
      group: null,
      externalUrl: absoluteUrl(match[1] ?? null, base)
    });
  }
  const requestedPage = Math.max(1, page);
  const requestedPageSize = Math.max(1, Math.min(500, pageSize));
  const offset = (requestedPage - 1) * requestedPageSize;
  return [...chapters.values()].slice(offset, offset + requestedPageSize);
}

function parseJcomicDetail(html: string, base: string, id: string): DiscoverHit | null {
  const block = html.match(/<div[^>]+class=["'][^"']*\brow\b[^"']*\bcol-md-6\b[^"']*\bcol-xs-12\b[^"']*["'][\s\S]*?<\/div>/i)?.[0] ?? html;
  const rawTitle = decodeHtml(stripTags(block.match(/<p[^>]+class=["'][^"']*\bcomic-title\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? "")) ||
    metaContent(html, "og:title") ||
    id;
  const pageCount = Number.parseInt(rawTitle.match(/\((\d+)\)\s*$/u)?.[1] ?? "", 10);
  const cover = block.match(/<img[^>]+class=["'][^"']*\bcomic-thumb\b[^"']*["'][^>]+src=["']([^"']+)["']/i)?.[1] ??
    metaContent(html, "og:image");
  const authors = [...block.matchAll(/<a[^>]+href=["']\/author\/[^"']+["'][\s\S]*?<button[^>]*>([\s\S]*?)<\/button>/gi)]
    .map((match) => decodeHtml(stripTags(match[1] ?? "")))
    .filter(Boolean);
  const categories = [...block.matchAll(/<a[^>]+href=["']\/cat\/[^"']+["'][\s\S]*?<button[^>]*>([\s\S]*?)<\/button>/gi)]
    .map((match) => decodeHtml(stripTags(match[1] ?? "")))
    .filter(Boolean);
  const uploadTime = decodeHtml(stripTags(block.match(/<p[^>]+class=["'][^"']*\bcomic-date\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? ""));
  const chapters = parseJcomicChapters(html, id, base);
  return makeHit("jcomic", {
    id,
    title: trimJcomicTitle(rawTitle),
    subtitle: authors.join(" "),
    cover: absoluteUrl(cover, base),
    tags: uniqueText([...authors, ...categories], 16),
    releaseDate: uploadTime,
    sourceUrl: `${base}/eps/${encodeURIComponent(id)}`,
    meta: {
      pageCount: Number.isFinite(pageCount) && pageCount > 0 ? pageCount : null,
      chapterCount: chapters.length,
      totalChapters: chapters.length
    }
  });
}

function parseJcomicChapterImages(html: string, base: string): ChapterImages {
  const pages = [...html.matchAll(/<img[^>]+class=["'][^"']*\bcomic-thumb\b[^"']*["'][^>]+src=["']([^"']+)["']/gi)]
    .map((match, index): ChapterImages["pages"][number] | null => {
      const url = absoluteUrl(decodeHtml(match[1] ?? ""), base);
      return url ? { index, url, headers: { referer: `${base}/` } } : null;
    })
    .filter((page): page is ChapterImages["pages"][number] => Boolean(page));
  if (pages.length === 0) {
    throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
  }
  return { pages };
}

function parseMh1234Detail(html: string, base: string, id: string): DiscoverHit | null {
  const title =
    decodeHtml(stripTags(html.match(/<div[^>]+class=["'][^"']*\bBarTit\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "")) ||
    metaContent(html, "og:title") ||
    id;
  const cover = html.match(/<div[^>]+class=["'][^"']*\bpic\b[^"']*["'][\s\S]*?<img[^>]+src=["']([^"']+)["']/i)?.[1] ??
    metaContent(html, "og:image");
  const summary = decodeHtml(stripTags(html.match(/<div[^>]+id=["']full-des["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "")) ||
    metaContent(html, "description");
  const infoItems = [...html.matchAll(/<p[^>]+class=["'][^"']*\btxtItme\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/gi)]
    .map((match) => decodeHtml(stripTags(match[1] ?? "")))
    .filter(Boolean);
  const author = infoItems[0] ?? null;
  const updateDate = html.match(/<span[^>]+class=["'][^"']*\bdate\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/i)?.[1];
  const rawTags = [...html.matchAll(/<div[^>]+class=["'][^"']*\bsub_r\b[^"']*["'][\s\S]*?<\/div>/gi)]
    .flatMap((match) => [...(match[0] ?? "").matchAll(/<a[^>]*>([\s\S]*?)<\/a>/gi)].map((tag) => decodeHtml(stripTags(tag[1] ?? ""))));
  const tags = rawTags.length > 1 ? rawTags.slice(0, -1) : rawTags;
  const chapters = parseMh1234Chapters(html, base, id);
  return makeHit("mh1234", {
    id,
    title,
    subtitle: author,
    cover: absoluteUrl(cover, base),
    summary,
    tags: uniqueText([author, ...tags], 16),
    releaseDate: decodeHtml(stripTags(updateDate ?? "")),
    sourceUrl: `${base}/comic/${encodeURIComponent(id)}.html`,
    meta: {
      chapterCount: chapters.length,
      totalChapters: chapters.length
    }
  });
}

function parseMh1234Chapters(html: string, base: string, comicId: string, page = 1, pageSize = 500): SourceChapter[] {
  const chapters = new Map<string, SourceChapter>();
  const chapterArea = html.match(/<div[^>]+class=["'][^"']*\bchapter-warp\b[^"']*["'][\s\S]*?<\/div>/i)?.[0] ?? html;
  const pattern = new RegExp(`<a[^>]+href=["']([^"']*/comic/${escapeRegExp(comicId)}/(\\d+)\\.html[^"']*)["'][^>]*>[\\s\\S]*?<span[^>]*>([\\s\\S]*?)<\\/span>[\\s\\S]*?<\\/a>`, "gi");
  for (const match of chapterArea.matchAll(pattern)) {
    const chapterNo = match[2];
    if (!chapterNo) {
      continue;
    }
    const id = `${comicId}_${chapterNo}`;
    if (chapters.has(id)) {
      continue;
    }
    const title = decodeHtml(stripTags(match[3] ?? "")) || `第${chapterNo}话`;
    chapters.set(id, {
      id,
      sort: chapters.size + 1,
      title,
      number: title.match(/\d+(?:\.\d+)?/)?.[0] ?? chapterNo,
      group: null,
      externalUrl: absoluteUrl(match[1] ?? null, base)
    });
  }
  const offset = (Math.max(1, page) - 1) * Math.max(1, pageSize);
  return [...chapters.values()].slice(offset, offset + Math.max(1, pageSize));
}

function parseMh1234ChapterIdentity(sourceItemId: string, chapterId: string): { comicId: string; chapterNo: string } | null {
  const sourceComicId = parseVeneraSourceItemId("mh1234", sourceItemId);
  const match = chapterId.match(/^([^_]+)_(.+)$/);
  if (match?.[1] && match[2]) {
    return { comicId: match[1], chapterNo: match[2] };
  }
  return sourceComicId && chapterId ? { comicId: sourceComicId, chapterNo: chapterId } : null;
}

function parseMh1234ChapterImages(html: string, chapterUrl: string): ChapterImages {
  const images = parseJsonStringArray(html.match(/\bchapterImages\s*=\s*(\[[^\]]*\])/i)?.[1]);
  const chapterPath = html.match(/\bchapterPath\s*=\s*["']([^"']*)["']/i)?.[1] ?? "";
  const base = "https://gmh1234.wszwhg.net";
  const normalizedPath = chapterPath.replace(/^\/+/, "").replace(/\/?$/, "/");
  const pages = images
    .map((image, index): ChapterImages["pages"][number] | null => {
      const cleanImage = image.replace(/\\/g, "").replace(/^\/+/, "");
      if (!cleanImage) {
        return null;
      }
      return {
        index,
        url: `${base}/${normalizedPath}${cleanImage}`.replace(/([^:]\/)\/+/g, "$1"),
        headers: { referer: chapterUrl }
      };
    })
    .filter((page): page is ChapterImages["pages"][number] => Boolean(page));
  if (pages.length === 0) {
    throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
  }
  return { pages };
}

function parseMxsDetail(html: string, base: string, id: string): DiscoverHit | null {
  const title =
    decodeHtml(stripTags(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "")) ||
    metaContent(html, "og:title") ||
    id;
  const cover =
    html.match(/<div[^>]+class=["'][^"']*\b(?:cover|pic|thumb)\b[^"']*["'][\s\S]*?<img[^>]+(?:data-original|data-src|src)=["']([^"']+)["']/i)?.[1] ??
    html.match(/<img[^>]+(?:data-original|data-src|src)=["']([^"']+)["'][^>]*>/i)?.[1] ??
    metaContent(html, "og:image");
  const author = decodeHtml(stripTags(html.match(/<div[^>]+class=["'][^"']*\bsubtitle\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? ""));
  const summary =
    decodeHtml(stripTags(html.match(/<div[^>]+class=["'][^"']*\bcontent\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "")) ||
    metaContent(html, "description");
  const tips = [...html.matchAll(/<div[^>]+class=["'][^"']*\btip\b[^"']*["'][^>]*>[\s\S]*?<\/div>/gi)]
    .flatMap((match) => [...match[0].matchAll(/<(?:span|a|em)\b[^>]*>([\s\S]*?)<\/(?:span|a|em)>/gi)])
    .map((match) => decodeHtml(stripTags(match[1] ?? "")))
    .filter(Boolean);
  const releaseDate = tips.map((item) => parseChineseDate(item) ?? item.match(/\d{4}-\d{1,2}-\d{1,2}/)?.[0] ?? null).find(Boolean) ?? null;
  const tags = tips.filter((item) => item !== releaseDate && !parseChineseDate(item) && !/\d{4}-\d{1,2}-\d{1,2}/.test(item));
  const chapters = parseMxsChapters(html, base);
  return makeHit("mxs", {
    id,
    title,
    subtitle: author,
    cover: absoluteUrl(cover, base),
    summary,
    tags: uniqueText([author, ...tags], 16),
    releaseDate,
    sourceUrl: `${base}/book/${encodeURIComponent(id)}`,
    meta: {
      chapterCount: chapters.length,
      totalChapters: chapters.length
    }
  });
}

function parseMxsChapters(html: string, base: string, page = 1, pageSize = 500): SourceChapter[] {
  const chapters = new Map<string, SourceChapter>();
  const listBlock = html.match(/<[^>]+id=["']detail-list-select["'][\s\S]*?<\/(?:ul|ol|div)>/i)?.[0] ?? html;
  for (const match of listBlock.matchAll(/<a\b[^>]+href=["']([^"']*\/chapter\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = match[1] ?? "";
    const chapterId = href.split(/[?#]/)[0]?.split("/").filter(Boolean).pop() ?? "";
    if (!chapterId || chapters.has(chapterId)) {
      continue;
    }
    const title = decodeHtml(stripTags(match[2] ?? "")) || `Chapter ${chapters.size + 1}`;
    chapters.set(chapterId, {
      id: chapterId,
      sort: chapters.size + 1,
      title,
      number: title.match(/\d+(?:\.\d+)?/)?.[0] ?? String(chapters.size + 1),
      group: null,
      externalUrl: absoluteUrl(href, base)
    });
  }
  const offset = (Math.max(1, page) - 1) * Math.max(1, pageSize);
  return [...chapters.values()].slice(offset, offset + Math.max(1, pageSize));
}

function mxsChapterUrl(base: string, chapterId: string): string {
  return `${base}/chapter/${encodeURIComponent(chapterId)}`;
}

function normalizeMxsImageUrl(rawUrl: string, base: string): string | null {
  const absolute = absoluteUrl(decodeHtml(rawUrl), base);
  if (!absolute) {
    return null;
  }
  try {
    const imageUrl = new URL(absolute);
    const baseUrl = new URL(base);
    return `${baseUrl.origin}${imageUrl.pathname}${imageUrl.search}`;
  } catch {
    return absolute;
  }
}

function parseMxsChapterImages(html: string, base: string, chapterUrl: string): ChapterImages {
  const pages = [...html.matchAll(/<img\b[^>]*class=["'][^"']*\blazy\b[^"']*["'][^>]*(?:data-original|data-src|src)=["']([^"']+)["'][^>]*>/gi)]
    .map((match, index): ChapterImages["pages"][number] | null => {
      const url = normalizeMxsImageUrl(match[1] ?? "", base);
      return url ? { index, url, headers: { referer: chapterUrl } } : null;
    })
    .filter((page): page is ChapterImages["pages"][number] => Boolean(page));
  if (pages.length === 0) {
    throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
  }
  return { pages };
}

function godaBase(account: Record<string, unknown> | null): string {
  return normalizeBaseUrl(accountString(account, "baseUrl"), "https://godamanga.online");
}

function godaApiBase(account: Record<string, unknown> | null): string {
  return normalizeBaseUrl(accountString(account, "api"), "https://api-get-v3.mgsearcher.com/api");
}

function godaImageBase(account: Record<string, unknown> | null): string {
  return normalizeBaseUrl(accountString(account, "image"), "https://t40-1-4.g-mh.online");
}

function godaDetailUrl(base: string, sourceItemId: string): string | null {
  const raw = parseVeneraSourceItemId("goda", sourceItemId);
  if (!raw) {
    return null;
  }
  if (/^https?:\/\//i.test(raw)) {
    return raw;
  }
  if (raw.startsWith("/")) {
    return absoluteUrl(raw, base);
  }
  return `${base}/manga/${encodeURIComponent(raw)}`;
}

function parseGodaMangaId(html: string): string | null {
  return html.match(/id=["']mangachapters["'][^>]*\bdata-mid=["']([^"']+)["']/i)?.[1] ??
    html.match(/\bdata-mid=["']([^"']+)["'][^>]*id=["']mangachapters["']/i)?.[1] ??
    null;
}

function parseGodaDetail(html: string, base: string, sourceItemId: string, chapters: SourceChapter[]): DiscoverHit | null {
  const id = parseVeneraSourceItemId("goda", sourceItemId);
  const detailUrl = godaDetailUrl(base, sourceItemId);
  const title =
    decodeHtml(stripTags(html.match(/<div[^>]+class=["'][^"']*\bpost-title\b[^"']*["'][\s\S]*?<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "")) ||
    decodeHtml(stripTags(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "")) ||
    metaContent(html, "og:title") ||
    id;
  const cover =
    html.match(/<div[^>]+class=["'][^"']*\bsummary_image\b[^"']*["'][\s\S]*?<img[^>]+(?:data-src|src)=["']([^"']+)["']/i)?.[1] ??
    metaContent(html, "og:image");
  const authorBlock = html.match(/<div[^>]+class=["'][^"']*\bauthor-content\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "";
  const authors = [...authorBlock.matchAll(/<a[^>]*>([\s\S]*?)<\/a>/gi)].map((match) => decodeHtml(stripTags(match[1] ?? "")));
  const genreBlock = html.match(/<div[^>]+class=["'][^"']*\bgenres-content\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "";
  const genres = [...genreBlock.matchAll(/<a[^>]*>([\s\S]*?)<\/a>/gi)].map((match) => decodeHtml(stripTags(match[1] ?? "")));
  const summary =
    decodeHtml(stripTags(html.match(/<div[^>]+class=["'][^"']*\bsummary__content\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "")) ||
    metaContent(html, "description");
  const mangaId = parseGodaMangaId(html);
  return makeHit("goda", {
    id,
    title,
    subtitle: authors.join(" "),
    cover: absoluteUrl(cover, base),
    summary,
    tags: uniqueText([...authors, ...genres], 16),
    sourceUrl: detailUrl,
    meta: {
      mangaId,
      chapterCount: chapters.length,
      totalChapters: chapters.length
    }
  });
}

function parseGodaChapters(payload: Record<string, unknown>, mangaId: string, detailUrl: string, page = 1, pageSize = 500): SourceChapter[] {
  const data = object(payload.data);
  const chapterCandidates = list(data.chapters).length > 0
    ? list(data.chapters)
    : list(object(data.info).chapters).length > 0
      ? list(object(data.info).chapters)
      : list(object(data.manga).chapters);
  const chapters = chapterCandidates
    .map((entry, index): SourceChapter | null => {
      const chapter = object(entry);
      const chapterSourceId = text(chapter.id ?? chapter.chapter_id ?? chapter.cid);
      if (!chapterSourceId) {
        return null;
      }
      const title = text(chapter.name ?? chapter.title ?? chapter.chapter_name) ?? `Chapter ${index + 1}`;
      return {
        id: `${mangaId}@${chapterSourceId}`,
        sort: index + 1,
        title,
        number: title.match(/\d+(?:\.\d+)?/)?.[0] ?? String(index + 1),
        group: null,
        updatedAt: text(chapter.updated_at ?? chapter.update_time ?? chapter.date),
        externalUrl: `${detailUrl.replace(/\/+$/, "")}/${encodeURIComponent(chapterSourceId)}`
      };
    })
    .filter((chapter): chapter is SourceChapter => Boolean(chapter));
  const offset = (Math.max(1, page) - 1) * Math.max(1, pageSize);
  return chapters.slice(offset, offset + Math.max(1, pageSize));
}

function parseGodaChapterId(chapterId: string): { mangaId: string; chapterId: string } | null {
  const match = chapterId.match(/^([^@]+)@(.+)$/);
  return match?.[1] && match[2] ? { mangaId: match[1], chapterId: match[2] } : null;
}

function godaChapterListUrl(apiBase: string, mangaId: string): string {
  return `${apiBase}/manga/get?mid=${encodeURIComponent(mangaId)}&mode=all&t=${Date.now()}`;
}

function godaChapterInfoUrl(apiBase: string, mangaId: string, chapterId: string): string {
  return `${apiBase}/chapter/getinfo?m=${encodeURIComponent(mangaId)}&c=${encodeURIComponent(chapterId)}`;
}

function parseGodaChapterImages(payload: Record<string, unknown>, imageBase: string, referer: string): ChapterImages {
  const imagesContainer = object(object(object(payload.data).info).images);
  const rawImages = list(imagesContainer.images).length > 0
    ? list(imagesContainer.images)
    : list(object(payload.data).images);
  const pages = rawImages
    .map((entry, index): ChapterImages["pages"][number] | null => {
      const rawUrl = text(object(entry).url ?? entry);
      const url = absoluteUrl(rawUrl, imageBase);
      return url ? { index, url, headers: { referer } } : null;
    })
    .filter((page): page is ChapterImages["pages"][number] => Boolean(page));
  if (pages.length === 0) {
    throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
  }
  return { pages };
}

function mh18Base(account: Record<string, unknown> | null): string {
  return normalizeBaseUrl(accountString(account, "baseUrl"), "https://18comic.vip");
}

function mh18DetailUrl(base: string, sourceItemId: string): string | null {
  const raw = parseVeneraSourceItemId("mh18", sourceItemId);
  if (!raw) {
    return null;
  }
  if (/^https?:\/\//i.test(raw)) {
    return raw;
  }
  if (raw.startsWith("/")) {
    return absoluteUrl(raw, base);
  }
  return `${base}/manga/${encodeURIComponent(raw)}`;
}

function parseMh18Detail(html: string, base: string, sourceItemId: string, chapters: SourceChapter[]): DiscoverHit | null {
  const id = parseVeneraSourceItemId("mh18", sourceItemId);
  const detailUrl = mh18DetailUrl(base, sourceItemId);
  const title =
    decodeHtml(stripTags(html.match(/<div[^>]+class=["'][^"']*\bpost-title\b[^"']*["'][\s\S]*?<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "")) ||
    decodeHtml(stripTags(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "")) ||
    metaContent(html, "og:title") ||
    id;
  const cover =
    html.match(/<div[^>]+class=["'][^"']*\bsummary_image\b[^"']*["'][\s\S]*?<img[^>]+(?:data-src|src)=["']([^"']+)["']/i)?.[1] ??
    metaContent(html, "og:image");
  const authorBlock = html.match(/<div[^>]+class=["'][^"']*\bauthor-content\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "";
  const authors = [...authorBlock.matchAll(/<a[^>]*>([\s\S]*?)<\/a>/gi)].map((match) => decodeHtml(stripTags(match[1] ?? "")));
  const genreBlock = html.match(/<div[^>]+class=["'][^"']*\bgenres-content\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "";
  const genres = [...genreBlock.matchAll(/<a[^>]*>([\s\S]*?)<\/a>/gi)].map((match) => decodeHtml(stripTags(match[1] ?? "")));
  const summary =
    decodeHtml(stripTags(html.match(/<div[^>]+class=["'][^"']*\bsummary__content\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "")) ||
    metaContent(html, "description");
  const mangaId = parseGodaMangaId(html);
  return makeHit("mh18", {
    id,
    title,
    subtitle: authors.join(" "),
    cover: absoluteUrl(cover, base),
    summary,
    tags: uniqueText([...authors, ...genres], 16),
    sourceUrl: detailUrl,
    meta: {
      mangaId,
      chapterCount: chapters.length,
      totalChapters: chapters.length
    }
  });
}

function parseMh18Chapters(html: string, base: string, page = 1, pageSize = 500): SourceChapter[] {
  const chapters = [...html.matchAll(/<a\b[^>]*\bdata-ms=["']([^"']+)["'][^>]*\bdata-cs=["']([^"']+)["'][^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)]
    .map((match, index): SourceChapter | null => {
      const mangaId = match[1];
      const chapterId = match[2];
      if (!mangaId || !chapterId) {
        return null;
      }
      const title = decodeHtml(stripTags(match[4] ?? "")) || `Chapter ${index + 1}`;
      return {
        id: `${mangaId}@${chapterId}`,
        sort: index + 1,
        title,
        number: title.match(/\d+(?:\.\d+)?/)?.[0] ?? String(index + 1),
        group: null,
        externalUrl: absoluteUrl(match[3] ?? null, base)
      };
    })
    .filter((chapter): chapter is SourceChapter => Boolean(chapter));
  const offset = (Math.max(1, page) - 1) * Math.max(1, pageSize);
  return chapters.slice(offset, offset + Math.max(1, pageSize));
}

function mh18ChapterListUrl(base: string, mangaId: string): string {
  return `${base}/manga/get?mid=${encodeURIComponent(mangaId)}&mode=all&t=${Date.now()}`;
}

function mh18ChapterInfoUrl(base: string, mangaId: string, chapterId: string): string {
  return `${base}/chapter/getcontent?m=${encodeURIComponent(mangaId)}&c=${encodeURIComponent(chapterId)}`;
}

function parseMh18ChapterImages(html: string, base: string): ChapterImages {
  const block = html.match(/<[^>]+id=["']chapcontent["'][\s\S]*?<\/(?:div|section)>/i)?.[0] ?? html;
  const pages = [...block.matchAll(/<img\b[^>]+(?:data-src|src)=["']([^"']+)["'][^>]*>/gi)]
    .map((match, index): ChapterImages["pages"][number] | null => {
      const url = absoluteUrl(decodeHtml(match[1] ?? ""), base);
      return url ? { index, url, headers: { referer: `${base}/` } } : null;
    })
    .filter((page): page is ChapterImages["pages"][number] => Boolean(page));
  if (pages.length === 0) {
    throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
  }
  return { pages };
}

function extractBalancedObjectLiteral(source: string, startIndex: number): string | null {
  let depth = 0;
  let objectStart = -1;
  let quote: string | null = null;
  let escaped = false;
  for (let index = startIndex; index < source.length; index += 1) {
    const char = source[index];
    if (quote) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === quote) {
        quote = null;
      }
      continue;
    }
    if (char === "\"" || char === "'") {
      quote = char;
      continue;
    }
    if (char === "{") {
      if (depth === 0) {
        objectStart = index;
      }
      depth += 1;
    } else if (char === "}") {
      depth -= 1;
      if (depth === 0 && objectStart >= 0) {
        return source.slice(objectStart, index + 1);
      }
    }
  }
  return null;
}

function parseLooseSvelteObject(raw: string | null): Record<string, unknown> | null {
  if (!raw) {
    return null;
  }
  const jsonLike = raw
    .replace(/([{,]\s*)([A-Za-z_$][\w$]*)\s*:/g, '$1"$2":')
    .replace(/:\s*undefined\b/g, ": null")
    .replace(/,\s*([}\]])/g, "$1");
  try {
    return JSON.parse(jsonLike) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function extractHcomicData(html: string): Record<string, unknown> {
  const dataStart = html.match(/data:\s*\[null\s*,/i);
  if (dataStart?.index == null) {
    return {};
  }
  const objectLiteral = extractBalancedObjectLiteral(html, dataStart.index + dataStart[0].length);
  const payload = parseLooseSvelteObject(objectLiteral);
  return object(object(payload?.data).data ?? payload?.data);
}

function parseHcomicDate(value: unknown): string | null {
  const timestamp = typeof value === "number" ? value : Number.parseInt(text(value) ?? "", 10);
  if (!Number.isFinite(timestamp) || timestamp <= 0) {
    return null;
  }
  return new Date(timestamp * 1000).toISOString().split("T")[0] ?? null;
}

function parseHcomicComic(raw: unknown): DiscoverHit | null {
  const comic = object(raw);
  const titleFields = object(comic.title);
  const title = text(titleFields.display ?? titleFields.pretty ?? titleFields.japanese);
  const id = text(comic.id);
  if (!id || !title) {
    return null;
  }
  const source = text(comic.comic_source);
  const mediaId = text(comic.media_id);
  const pageCount = Number.parseInt(text(comic.num_pages) ?? "", 10);
  const date = parseHcomicDate(comic.upload_date);
  const tags = uniqueText([
    ...list(comic.tags).map((tag) => text(object(tag).name_zh ?? object(tag).name)),
    date
  ], 16);
  const cover = text(comic.thumbnail) ?? (source && mediaId ? `https://h-comic.link/api/${encodeURIComponent(source)}/${encodeURIComponent(mediaId)}/pages/1` : null);
  return makeHit("hcomic", {
    id: `${id}|${title}`,
    title,
    subtitle: titleFields.english,
    cover,
    summary: titleFields.japanese,
    tags,
    releaseDate: date,
    sourceUrl: hcomicDetailUrl({ id, titleSlug: title }),
    meta: {
      pageCount: Number.isFinite(pageCount) && pageCount > 0 ? pageCount : null,
      chapterCount: Number.isFinite(pageCount) && pageCount > 0 ? 1 : null,
      totalChapters: Number.isFinite(pageCount) && pageCount > 0 ? 1 : null
    }
  });
}

function parseHcomicIdentity(sourceItemId: string): { id: string; titleSlug: string } | null {
  const raw = parseVeneraSourceItemId("hcomic", sourceItemId);
  const [id, ...titleParts] = raw.split("|");
  if (!id) {
    return null;
  }
  return {
    id,
    titleSlug: titleParts.join("|") || "view"
  };
}

function hcomicDetailUrl(identity: { id: string; titleSlug: string }): string {
  return `https://h-comic.com/comics/${encodeURIComponent(identity.titleSlug)}/1?id=${encodeURIComponent(identity.id)}`;
}

function parseHcomicChapters(raw: unknown, sourceUrl: string | null): SourceChapter[] {
  const comic = object(raw);
  const source = text(comic.comic_source);
  const mediaId = text(comic.media_id);
  const pageCount = Number.parseInt(text(comic.num_pages) ?? "", 10);
  if (!source || !mediaId || !Number.isFinite(pageCount) || pageCount <= 0) {
    return [];
  }
  return [{
    id: `${source}|${mediaId}|${pageCount}`,
    sort: 1,
    title: "Full chapter",
    number: "1",
    group: null,
    externalUrl: sourceUrl
  }];
}

function parseHcomicChapterImages(chapterId: string): ChapterImages {
  const [source, mediaId, rawPageCount] = chapterId.split("|");
  const pageCount = Number.parseInt(rawPageCount ?? "", 10);
  if (!source || !mediaId || !Number.isFinite(pageCount) || pageCount <= 0) {
    throw new Error("SOURCE_CHAPTER_REQUIRED");
  }
  return {
    pages: Array.from({ length: pageCount }, (_, index) => ({
      index,
      url: `https://h-comic.link/api/${encodeURIComponent(source)}/${encodeURIComponent(mediaId)}/pages/${index + 1}`,
      headers: { referer: "https://h-comic.com/" }
    }))
  };
}

function formatHappyAuthors(value: unknown): string[] {
  return (text(value) ?? "")
    .replace(/[+/?·]/g, ",")
    .replace(/,（/g, "(")
    .replace(/：|:,/g, ":")
    .replace(/（/g, "(")
    .replace(/）/g, ")")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatHappyUpdateTime(value: unknown): string | null {
  const raw = text(value);
  if (!raw) {
    return null;
  }
  return /^\d{2}-\d{2}$/.test(raw) ? `${new Date().getFullYear()}-${raw}` : raw;
}

function parseHappyJsonComic(raw: unknown): DiscoverHit | null {
  const comic = object(raw);
  const id = text(comic.manga_code ?? comic.code ?? comic.id);
  const title = text(comic.name ?? comic.title);
  if (!id || !title) {
    return null;
  }
  const authors = formatHappyAuthors(comic.author);
  const genreText = text(comic.genre_ids);
  const tags = genreText
    ? genreText.split(/[、|,]/u).map((item) => item.trim()).filter(Boolean)
    : list(comic.tags).map((tag) => text(tag)).filter((tag): tag is string => Boolean(tag));
  return makeHit("happy", {
    id,
    title,
    subtitle: authors.join(" | "),
    cover: comic.cover ?? comic.cover_url,
    summary: text(comic.last_chapter) ?? authors.join(" | "),
    tags,
    sourceUrl: `https://m.happymh.com/manga/${encodeURIComponent(id)}`
  });
}

function parseHappyEmbeddedData(html: string): Record<string, unknown> {
  const raw = html.match(/<mip-data>\s*<script[^>]+type=["']application\/json["'][^>]*>\s*([\s\S]*?)<\/script>\s*<\/mip-data>/i)?.[1];
  if (!raw) {
    return {};
  }
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function parseHappyDetail(html: string, id: string, chapters: SourceChapter[]): DiscoverHit | null {
  const base = "https://m.happymh.com";
  const title =
    decodeHtml(stripTags(html.match(/<[^>]+class=["'][^"']*\bmg-title\b[^"']*["'][^>]*>([\s\S]*?)<\/[^>]+>/i)?.[1] ?? "")) ||
    metaContent(html, "og:title") ||
    id;
  const subTitleBlock = html.match(/<div[^>]+class=["'][^"']*\bmg-sub-title\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "";
  const authors = [...subTitleBlock.matchAll(/<a[^>]*>([\s\S]*?)<\/a>/gi)]
    .map((match) => decodeHtml(stripTags(match[1] ?? "")))
    .filter(Boolean);
  const author = authors.join(" | ");
  const cover = html.match(/<mip-img[^>]+src=["']([^"']+)["']/i)?.[1] ?? metaContent(html, "og:image");
  const genreBlock = html.match(/<div[^>]+class=["'][^"']*\bmg-cate\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "";
  const genres = [...genreBlock.matchAll(/<a[^>]*>([\s\S]*?)<\/a>/gi)]
    .map((match) => decodeHtml(stripTags(match[1] ?? "")))
    .filter(Boolean);
  const description = decodeHtml(stripTags(html.match(/<mip-showmore[^>]*>([\s\S]*?)<\/mip-showmore>/i)?.[1] ?? ""));
  const updateTime = formatHappyUpdateTime(
    decodeHtml(stripTags(html.match(/<[^>]+class=["'][^"']*\bupdate-time\b[^"']*["'][\s\S]*?<[^>]+class=["'][^"']*\btime\b[^"']*["'][^>]*>([\s\S]*?)<\/[^>]+>/i)?.[1] ?? ""))
  );
  const embedded = parseHappyEmbeddedData(html);
  const status = object(embedded).serie_status ? "完结" : "连载中";
  return makeHit("happy", {
    id,
    title,
    subtitle: author,
    cover: absoluteUrl(cover, base),
    summary: description,
    tags: uniqueText([...authors, ...genres, status], 16),
    score: embedded.score,
    releaseDate: updateTime,
    sourceUrl: `${base}/manga/${encodeURIComponent(id)}`,
    meta: {
      status,
      chapterCount: chapters.length,
      totalChapters: chapters.length
    }
  });
}

function parseHappyChapters(items: unknown[], comicId: string, page = 1, pageSize = 500): SourceChapter[] {
  const chapters = items
    .map((raw, index): SourceChapter | null => {
      const chapter = object(raw);
      const id = text(chapter.id ?? chapter.cid ?? chapter.chapter_id);
      if (!id) {
        return null;
      }
      const title = text(chapter.chapterName ?? chapter.name ?? chapter.title) ?? `Chapter ${index + 1}`;
      return {
        id,
        sort: index + 1,
        title,
        number: title.match(/\d+(?:\.\d+)?/)?.[0] ?? String(index + 1),
        group: null,
        updatedAt: text(chapter.create_time ?? chapter.update_time),
        externalUrl: `https://m.happymh.com/manga/${encodeURIComponent(comicId)}/${encodeURIComponent(id)}`
      };
    })
    .filter((chapter): chapter is SourceChapter => Boolean(chapter));
  const offset = (Math.max(1, page) - 1) * Math.max(1, pageSize);
  return chapters.slice(offset, offset + Math.max(1, pageSize));
}

function parseHappyChapterImages(payload: Record<string, unknown>, originalImage = false): ChapterImages {
  const scans = list(object(payload.data).scans);
  const pages = scans
    .filter((scan) => Number(object(scan).n ?? 0) === 0)
    .map((scan, index): ChapterImages["pages"][number] | null => {
      const url = text(object(scan).url);
      if (!url) {
        return null;
      }
      return {
        index,
        url: originalImage ? url.replace(/\?.*$/, "") : url,
        headers: { referer: "https://m.happymh.com/" }
      };
    })
    .filter((page): page is ChapterImages["pages"][number] => Boolean(page));
  if (pages.length === 0) {
    throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
  }
  return { pages };
}

function manhuaRenDetailUrl(sourceItemId: string): string | null {
  const base = "https://www.manhuaren.com";
  const raw = parseVeneraSourceItemId("manhuaren", sourceItemId);
  if (!raw) {
    return null;
  }
  if (/^https?:\/\//i.test(raw)) {
    return raw.replace(/\/?$/, "/");
  }
  if (raw.startsWith("/")) {
    return `${base}${raw}`.replace(/\/?$/, "/");
  }
  if (raw.startsWith("manhua/")) {
    return `${base}/${raw}`.replace(/\/?$/, "/");
  }
  return `${base}/manhua/${encodeURIComponent(raw)}/`;
}

function parseManhuaRenChapters(html: string, base = "https://www.manhuaren.com", page = 1, pageSize = 500): SourceChapter[] {
  const chapters = new Map<string, SourceChapter>();
  for (const match of html.matchAll(/<a[^>]+class=["'][^"']*\bchapteritem\b[^"']*["'][^>]+href=["']([^"']+)["'][^>]*(?:title=["']([^"']+)["'])?[^>]*>([\s\S]*?)<\/a>/gi)) {
    const url = absoluteUrl(decodeHtml(match[1] ?? ""), base);
    if (!url || chapters.has(url)) {
      continue;
    }
    const title = decodeHtml(stripTags(match[2] ?? match[3] ?? "")) || `Chapter ${chapters.size + 1}`;
    chapters.set(url, {
      id: url,
      sort: chapters.size + 1,
      title,
      number: title.match(/\d+(?:\.\d+)?/)?.[0] ?? String(chapters.size + 1),
      group: null,
      externalUrl: url
    });
  }
  const offset = (Math.max(1, page) - 1) * Math.max(1, pageSize);
  return [...chapters.values()].slice(offset, offset + Math.max(1, pageSize));
}

function parseManhuaRenDetail(html: string, sourceUrl: string): DiscoverHit | null {
  const base = "https://www.manhuaren.com";
  const id = sourceUrl.match(/\/manhua\/([^/?#]+)/i)?.[1] ?? sourceUrl;
  const title =
    decodeHtml(stripTags(html.match(/<p[^>]+class=["'][^"']*\bdetail-main-info-title\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? "")) ||
    decodeHtml(stripTags(html.match(/<span[^>]+class=["'][^"']*\bnormal-top-title\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/i)?.[1] ?? "")) ||
    metaContent(html, "og:title") ||
    id;
  const cover = html.match(/<div[^>]+class=["'][^"']*\bdetail-main-cover\b[^"']*["'][\s\S]*?<img[^>]+(?:data-src|src)=["']([^"']+)["']/i)?.[1] ??
    metaContent(html, "og:image");
  const authorBlock = html.match(/<div[^>]+class=["'][^"']*\bdetail-main-info-author\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "";
  const authors = [...authorBlock.matchAll(/<a[^>]*>([\s\S]*?)<\/a>/gi)]
    .map((match) => decodeHtml(stripTags(match[1] ?? "")))
    .filter(Boolean);
  const author = authors.join("，") || decodeHtml(stripTags(authorBlock.replace(/作者[:：]/u, "")));
  const status = decodeHtml(stripTags(html.match(/<[^>]+class=["'][^"']*\bdetail-list-title-1\b[^"']*["'][^>]*>([\s\S]*?)<\/[^>]+>/i)?.[1] ?? ""));
  const updateTime = decodeHtml(stripTags(html.match(/<[^>]+class=["'][^"']*\bdetail-list-title-3\b[^"']*["'][^>]*>([\s\S]*?)<\/[^>]+>/i)?.[1] ?? ""));
  const summary = decodeHtml(stripTags(html.match(/<div[^>]+class=["'][^"']*\bdetail-desc\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "")) ||
    metaContent(html, "description");
  const tags = [...html.matchAll(/<div[^>]+class=["'][^"']*\bdetail-main-info-class\b[^"']*["'][^>]*>[\s\S]*?<\/div>/gi)]
    .flatMap((match) => [...(match[0] ?? "").matchAll(/<a[^>]*>([\s\S]*?)<\/a>/gi)].map((tag) => decodeHtml(stripTags(tag[1] ?? ""))));
  const starClass = html.match(/class=["'][^"']*\bdetail-main-info-star\b[^"']*\bstar-(\d+)\b[^"']*["']/i)?.[1];
  const chapters = parseManhuaRenChapters(html, base);
  return makeHit("manhuaren", {
    id,
    title,
    subtitle: author,
    cover: absoluteUrl(cover, base),
    summary,
    tags: uniqueText([author, status, ...tags], 16),
    score: starClass,
    releaseDate: updateTime,
    sourceUrl,
    meta: {
      status,
      chapterCount: chapters.length,
      totalChapters: chapters.length
    }
  });
}

function unpackPackerWords(script: string): string | null {
  const marker = "}('";
  const pStart = script.indexOf(marker);
  if (pStart < 0) {
    return null;
  }
  const payloadStart = pStart + marker.length;
  const boundary = script.slice(payloadStart).match(/',(\d+),(\d+),'/);
  if (!boundary || boundary.index == null) {
    return null;
  }
  const rawP = script.slice(payloadStart, payloadStart + boundary.index);
  const radix = Number.parseInt(boundary[1] ?? "", 10);
  let count = Number.parseInt(boundary[2] ?? "", 10);
  const dictStart = payloadStart + boundary.index + boundary[0].length;
  const dictEnd = script.indexOf("'.split", dictStart);
  if (!Number.isFinite(radix) || !Number.isFinite(count) || dictEnd < 0) {
    return null;
  }
  const dict = script.slice(dictStart, dictEnd).split("|");
  const encodeWord = (value: number): string => {
    const high = value < radix ? "" : encodeWord(Math.floor(value / radix));
    const low = value % radix;
    return high + (low > 35 ? String.fromCharCode(low + 29) : low.toString(36));
  };
  const replacements: Record<string, string> = {};
  while (count > 0) {
    count -= 1;
    replacements[encodeWord(count)] = dict[count] || encodeWord(count);
  }
  return rawP.replace(/\b\w+\b/g, (word) => replacements[word] || word);
}

function parseManhuaRenChapterImages(html: string, chapterUrl: string): ChapterImages {
  const script = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => match[1] ?? "")
    .find((content) => content.includes("eval(function(p,a,c,k,e,d)"));
  const unpacked = script ? unpackPackerWords(script) : null;
  const urls = unpacked
    ? [...unpacked.matchAll(/["'](https?:\/\/[^"']+)["']/gi)].map((match) => decodeHtml(match[1] ?? ""))
    : [];
  const pages = uniqueText(urls, 1000).map((url, index) => ({
    index,
    url,
    headers: { referer: chapterUrl }
  }));
  if (pages.length === 0) {
    throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
  }
  return { pages };
}

function parseJsonStringArray(raw: string | undefined): string[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    return list(parsed).map((item) => text(item)).filter((item): item is string => Boolean(item));
  } catch {
    return [];
  }
}

function parseManhuaGuiChapterImages(html: string, chapterUrl: string): ChapterImages {
  const objectFiles = parseJsonStringArray(html.match(/["']files["']\s*:\s*(\[[^\]]*\])/i)?.[1]);
  const files = objectFiles.length > 0
    ? objectFiles
    : parseJsonStringArray(html.match(/\b(?:chapterImages|imgFiles)\s*=\s*(\[[^\]]*\])/i)?.[1]);
  const rawPath =
    html.match(/["']path["']\s*:\s*["']([^"']+)["']/i)?.[1] ??
    html.match(/\b(?:chapterPath|imgPath)\s*=\s*["']([^"']+)["']/i)?.[1] ??
    "";
  const expires = html.match(/["']e["']\s*:\s*(\d+)/i)?.[1] ?? null;
  const token = html.match(/["']m["']\s*:\s*["']([^"']+)["']/i)?.[1] ?? null;
  const host =
    html.match(/["'](?:domain|host|imageHost)["']\s*:\s*["']([^"']+)["']/i)?.[1] ??
    html.match(/\b(?:chapterDomain|imgDomain)\s*=\s*["']([^"']+)["']/i)?.[1] ??
    "https://i.hamreus.com";
  const base = /^https?:\/\//i.test(host) ? host : `https://${host.replace(/^\/+/, "")}`;
  const normalizedPath = rawPath ? `/${rawPath.replace(/^\/+/, "").replace(/\/?$/, "/")}` : "/";
  const pages = files
    .map((file, index): ChapterImages["pages"][number] | null => {
      const cleanFile = file.trim();
      if (!cleanFile || cleanFile.startsWith("data:")) {
        return null;
      }
      const imageUrl = /^https?:\/\//i.test(cleanFile)
        ? cleanFile
        : `${base.replace(/\/+$/, "")}${normalizedPath}${cleanFile.replace(/^\/+/, "")}`;
      const url = new URL(imageUrl);
      if (expires) {
        url.searchParams.set("e", expires);
      }
      if (token) {
        url.searchParams.set("m", token);
      }
      return {
        index,
        url: url.toString(),
        headers: { referer: chapterUrl }
      };
    })
    .filter((page): page is ChapterImages["pages"][number] => Boolean(page));
  if (pages.length === 0) {
    throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
  }
  return { pages };
}

function parseNhentai(items: unknown[]): DiscoverHit[] {
  return items
    .map((raw) => object(raw))
    .map((comic) => {
      const mediaId = text(comic.media_id);
      const images = object(comic.images);
      const thumbnailImage = object(images.thumbnail);
      const coverImage = object(images.cover);
      const imageType = text(thumbnailImage.t) ?? text(coverImage.t);
      const imageExt = imageType === "p" ? "png" : imageType === "g" ? "gif" : imageType === "w" ? "webp" : "jpg";
      const thumbnail = text(comic.thumbnail);
      const cover = thumbnail
        ? (/^https?:\/\//i.test(thumbnail) ? thumbnail : `https://t3.nhentai.net/${thumbnail.replace(/^\/+/, "")}`)
        : mediaId
          ? `https://t.nhentai.net/galleries/${mediaId}/thumb.${imageExt}`
        : null;
      const title = object(comic.title);
      return makeHit("nhentai", {
        id: comic.id,
        title: title.english ?? title.pretty ?? title.japanese ?? comic.english_title ?? comic.japanese_title ?? comic.title ?? comic.id,
        cover,
        tags: uniqueText(list(comic.tags).map((tag) => object(tag).name ?? tag)),
        sourceUrl: `https://nhentai.net/g/${text(comic.id) ?? ""}/`,
        meta: { tagIds: comic.tag_ids ?? null, pageCount: comic.num_pages ?? null, mediaId: mediaId ?? null }
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function nhentaiImageExtension(rawType: unknown): string {
  const type = text(rawType);
  if (type === "p") return "png";
  if (type === "g") return "gif";
  if (type === "w") return "webp";
  return "jpg";
}

function normalizeNhentaiSort(sort: string | undefined): string | null {
  if (!sort || sort === "date") {
    return null;
  }
  const allowed = new Set(["popular", "popular-today", "popular-week", "popular-month"]);
  return allowed.has(sort) ? sort : null;
}

function normalizeNhentaiId(sourceItemId: string): string {
  const raw = parseVeneraSourceItemId("nhentai", sourceItemId);
  if (raw.startsWith("nhentai")) {
    return raw.slice("nhentai".length);
  }
  if (raw.startsWith("nh")) {
    return raw.slice(2);
  }
  return raw;
}

function parseNhentaiCsrfToken(html: string): string | null {
  return html.match(/csrf_token:\s*["']([^"']+)["']/i)?.[1] ?? null;
}

function parseNhentaiDetail(payload: Record<string, unknown>): DiscoverHit | null {
  const hit = parseNhentai([payload])[0] ?? null;
  if (!hit) {
    return null;
  }
  return {
    ...hit,
    meta: {
      ...hit.meta,
      pageCount: typeof payload.num_pages === "number" ? payload.num_pages : hit.meta?.pageCount ?? null,
      mediaId: text(payload.media_id) ?? hit.meta?.mediaId ?? null
    }
  };
}

function parseNhentaiChapterList(payload: Record<string, unknown>): SourceChapter[] {
  const pages = typeof payload.num_pages === "number" ? payload.num_pages : list(object(payload.images).pages).length;
  if (!text(payload.id) || pages <= 0) {
    return [];
  }
  return [
    {
      id: "gallery",
      sort: 1,
      title: `全本 ${pages} 页`,
      number: "1",
      group: null,
      updatedAt: null,
      externalUrl: `https://nhentai.net/g/${text(payload.id)}/`
    }
  ];
}

function parseNhentaiChapterImages(payload: Record<string, unknown>): ChapterImages {
  const mediaId = text(payload.media_id);
  const pages = list(object(payload.images).pages).map((page) => object(page));
  if (!mediaId || pages.length === 0) {
    throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
  }
  return {
    pages: pages.map((page, index) => ({
      index,
      url: `https://i.nhentai.net/galleries/${encodeURIComponent(mediaId)}/${index + 1}.${nhentaiImageExtension(page.t)}`,
      headers: { referer: `https://nhentai.net/g/${text(payload.id) ?? ""}/` }
    }))
  };
}

function parseNhentaiHtml(html: string, base: string): DiscoverHit[] {
  return parseAnchorCards("nhentai", html, base, /<div[^>]+class=["'][^"']*gallery[^"']*["'][\s\S]*?<\/div>\s*<\/div>/gi)
    .map((hit) => {
      const sourceUrl = text(hit.meta?.sourceUrl);
      const id = sourceUrl?.match(/\/g\/(\d+)/i)?.[1];
      return id
        ? {
            ...hit,
            sourceItemId: `nhentai-${id}`,
            meta: {
              ...(hit.meta ?? {}),
              sourceUrl
            }
          }
        : hit;
    });
}

function parseHitomiSearch(html: string, base: string): DiscoverHit[] {
  return [
    ...parseAnchorCards("hitomi", html, base, /<div[^>]+class=["'][^"']*gallery-content[^"']*["'][\s\S]*?<\/div>\s*<\/div>/gi),
    ...parseAnchorCards("hitomi", html, base, /<li[\s\S]*?<\/li>/gi)
  ].map((hit) => {
    const sourceUrl = text(hit.meta?.sourceUrl);
    const id = sourceUrl?.match(/\/(?:reader|manga|cg|doujinshi|gamecg|imageset|artistcg)\/([^/?#]+)/i)?.[1];
    return id
      ? {
          ...hit,
          sourceItemId: `hitomi-${id}`,
          meta: {
            ...(hit.meta ?? {}),
            sourceUrl
          }
        }
      : hit;
  });
}

function parseHitomiSourceItemId(sourceItemId: string): string | null {
  const raw = parseVeneraSourceItemId("hitomi", sourceItemId);
  return raw.match(/-(\d+)\.html$/i)?.[1] ?? raw.match(/^(\d+)$/)?.[1] ?? null;
}

function parseHitomiGalleryPayload(script: string): Record<string, unknown> {
  const json = script.match(/galleryinfo\s*=\s*(\{[\s\S]*?\});?\s*$/m)?.[1] ??
    script.match(/JSON\.parse\((["'])([\s\S]*?)\1\)/)?.[2]?.replace(/\\"/g, "\"") ??
    "";
  if (!json) {
    throw new Error("SOURCE_DETAIL_UNAVAILABLE");
  }
  return JSON.parse(json) as Record<string, unknown>;
}

function hitomiThumbnailUrl(hash: string, big = true): string {
  return `https://atn.gold-usergeneratedcontent.net/${big ? "avifbigtn" : "avifsmalltn"}/${hash.slice(-1)}/${hash.slice(-3, -1)}/${hash}.avif`;
}

function parseHitomiDetailPayload(payload: Record<string, unknown>, fallbackId: string): DiscoverHit | null {
  const id = text(payload.id) ?? fallbackId;
  const files = list(payload.files).map((file) => object(file));
  const firstHash = files.map((file) => text(file.hash)).find(Boolean);
  const artists = list(payload.artists).map((artist) => text(object(artist).artist ?? artist)).filter((value): value is string => Boolean(value));
  const groups = list(payload.groups).map((group) => text(object(group).group ?? group)).filter((value): value is string => Boolean(value));
  const series = list(payload.parodys ?? payload.series).map((entry) => text(object(entry).parody ?? object(entry).series ?? entry)).filter((value): value is string => Boolean(value));
  const tags = [
    text(payload.type),
    text(payload.language),
    ...artists,
    ...groups,
    ...series,
    ...list(payload.tags).map((tag) => {
      const raw = object(tag);
      return text(raw.tag ?? raw.name ?? tag);
    })
  ];
  return makeHit("hitomi", {
    id,
    title: payload.title,
    subtitle: artists.join(" ") || groups.join(" "),
    cover: firstHash ? hitomiThumbnailUrl(firstHash, true) : null,
    tags: uniqueText(tags, 18),
    releaseDate: text(payload.date),
    sourceUrl: text(payload.galleryurl) ? `https://hitomi.la${text(payload.galleryurl)}` : `https://hitomi.la/galleries/${id}.html`,
    meta: {
      pageCount: files.length,
      files,
      type: text(payload.type),
      language: text(payload.language)
    }
  });
}

function parseHitomiGgBase(script: string): string {
  return script.match(/\bb\s*:\s*["']([^"']*)["']/)?.[1] ?? "";
}

function hitomiRealFullPathFromHash(hash: string): string {
  return hash.replace(/^.*(..)(.)$/, "$2/$1/" + hash);
}

function buildHitomiImageUrl(hash: string, ggBase: string): string {
  const pathPrefix = ggBase ? `${ggBase}${hitomiRealFullPathFromHash(hash)}` : hitomiRealFullPathFromHash(hash);
  return `https://a.gold-usergeneratedcontent.net/avif/${pathPrefix}.avif`;
}

function parseHitomiChapterList(payload: Record<string, unknown>, fallbackId: string): SourceChapter[] {
  const files = list(payload.files);
  if (files.length === 0) {
    return [];
  }
  return [{
    id: "gallery",
    sort: 1,
    title: `全本 ${files.length} 页`,
    number: "1",
    group: null,
    externalUrl: text(payload.galleryurl) ? `https://hitomi.la${text(payload.galleryurl)}` : `https://hitomi.la/galleries/${fallbackId}.html`
  }];
}

function codeForSearchError(error: unknown): string {
  if (!(error instanceof Error)) {
    return "SEARCH_FAILED";
  }
  if (error.name === "AbortError") {
    return "TIMEOUT";
  }
  if (error.message === "LOGIN_REQUIRED" || error.message === "COOKIE_REQUIRED") {
    return error.message;
  }
  if (error.message.startsWith("HTTP_")) {
    return error.message;
  }
  if (error.message.includes("fetch failed")) {
    return "NETWORK_FAILED";
  }
  return "SEARCH_FAILED";
}

function codeForAccountSourceError(error: unknown): string {
  const code = codeForSearchError(error);
  return code === "HTTP_401" || code === "HTTP_403" ? "LOGIN_REQUIRED" : code;
}

function parseCcc(items: unknown[]): DiscoverHit[] {
  return items
    .map((raw) => object(raw))
    .map((comic) => makeHit("ccc", {
      id: comic.book_id ?? comic.id,
      title: comic.name,
      subtitle: comic.brief,
      cover: comic.image1 ?? comic.image2 ?? comic.image3,
      summary: comic.description,
      tags: uniqueText([...list(comic.author).map((author) => object(author).name), object(comic.type).name])
    }))
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function cccApiHeaders(account: Record<string, unknown> | null): Record<string, string> {
  const token = accountToken(account);
  return {
    device: "web_desktop",
    ...(token ? { authorization: `Bearer ${token}` } : { uuid: "null" })
  };
}

function readCccFavoriteState(value: unknown): boolean | null {
  if (typeof value === "boolean") {
    return value;
  }
  if (typeof value === "number") {
    return value === 1 ? true : value === 0 ? false : null;
  }
  const raw = text(value);
  if (raw === "1" || raw?.toLowerCase() === "true") {
    return true;
  }
  if (raw === "0" || raw?.toLowerCase() === "false") {
    return false;
  }
  return null;
}

function isCccChapterFree(chapter: Record<string, unknown>): boolean {
  if (chapter.is_free === true || chapter.is_free === 1) {
    return true;
  }
  if (chapter.is_free !== false && chapter.is_free !== 0) {
    return true;
  }
  if (chapter.sales_plan === 0 || chapter.sales_plan === "0") {
    return true;
  }
  const needsBuy = (chapter.is_coin_buy === true || chapter.is_point_buy === true || chapter.is_coin_buy === 1 || chapter.is_point_buy === 1) &&
    !(chapter.is_buy === true || chapter.is_buy === 1);
  const needsRent = (chapter.is_coin_rent === true || chapter.is_point_rent === true || chapter.is_coin_rent === 1 || chapter.is_point_rent === 1) &&
    !(chapter.is_rent === true || chapter.is_rent === 1);
  return !(needsBuy && needsRent);
}

function parseCccChapters(payload: Record<string, unknown>, comicId: string, page = 1, pageSize = 500): SourceChapter[] {
  const rows = list(object(payload.data).chapters);
  const chapters = rows
    .map((raw, index): SourceChapter | null => {
      const chapter = object(raw);
      const id = text(chapter.id);
      if (!id) {
        return null;
      }
      const volume = text(chapter.vol_name);
      const name = text(chapter.name);
      const baseTitle = [volume, name].filter(Boolean).join("-") || `Chapter ${index + 1}`;
      const title = isCccChapterFree(chapter) ? baseTitle : `[Paid] ${baseTitle}`;
      return {
        id,
        sort: index + 1,
        title,
        number: (name ?? baseTitle).match(/\d+(?:\.\d+)?/)?.[0] ?? String(index + 1),
        group: volume,
        updatedAt: text(chapter.updated_at ?? chapter.updatedAt),
        externalUrl: `https://www.creative-comic.tw/zh/book/${encodeURIComponent(comicId)}/content`
      };
    })
    .filter((chapter): chapter is SourceChapter => Boolean(chapter));
  const safePageSize = Math.max(1, pageSize);
  const offset = (Math.max(1, page) - 1) * safePageSize;
  return chapters.slice(offset, offset + safePageSize);
}

function parseCccDetail(payload: Record<string, unknown>, chapters: SourceChapter[], fallbackId: string): DiscoverHit | null {
  const data = object(payload.data);
  const id = text(data.book_id ?? data.id) ?? fallbackId;
  const authors = list(data.author).map((author) => text(object(author).name)).filter(Boolean);
  const typeName = text(object(data.type).name);
  const tags = list(data.tags).map((tag) => text(object(tag).name)).filter(Boolean);
  const favorite = readCccFavoriteState(data.is_collected ?? data.is_collect ?? data.is_favorite);
  return makeHit("ccc", {
    id,
    title: data.name,
    subtitle: data.brief,
    cover: data.image1 ?? data.image2 ?? data.image3,
    summary: data.description,
    tags: uniqueText([...authors, typeName, ...tags], 16),
    score: data.like_count_only_uuid,
    releaseDate: data.updated_at ?? data.updateTime,
    sourceUrl: `https://www.creative-comic.tw/zh/book/${encodeURIComponent(id)}/content`,
    meta: {
      authors,
      type: typeName,
      chapterCount: chapters.length,
      totalChapters: chapters.length,
      ...(favorite !== null ? { sourceFavorite: { favorited: favorite } } : {})
    }
  });
}

function ikmmhWebHeaders(account: Record<string, unknown> | null): Record<string, string> {
  const cookie = accountCookie(account);
  return {
    "user-agent": MOBILE_UA,
    accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
    ...(cookie ? { cookie } : {})
  };
}

function ikmmhJsonHeaders(account: Record<string, unknown> | null): Record<string, string> {
  const cookie = accountCookie(account);
  return {
    "user-agent": MOBILE_UA,
    "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
    accept: "application/json, text/javascript, */*; q=0.01",
    "x-requested-with": "XMLHttpRequest",
    ...(cookie ? { cookie } : {})
  };
}

function ikmmhDetailUrl(sourceItemId: string, base = "https://www.ikmmh.com"): string | null {
  const raw = parseVeneraSourceItemId("ikmmh", sourceItemId);
  if (!raw) {
    return null;
  }
  if (/^https?:\/\//i.test(raw)) {
    return raw.replace(/\/?$/, "/");
  }
  if (raw.startsWith("/")) {
    return `${base}${raw}`.replace(/\/?$/, "/");
  }
  return `${base}/book/${encodeURIComponent(raw)}/`;
}

function ikmmhComicIdFromSourceItemId(sourceItemId: string): string | null {
  return parseVeneraSourceItemId("ikmmh", sourceItemId).match(/\d+/)?.[0] ?? null;
}

function parseIkmmhBookcase(html: string, base: string): DiscoverHit[] {
  return [...html.matchAll(/<div\b[^>]+class=["'][^"']*\bbookrack-item\b[^"']*["'][^>]*data-id=["']([^"']+)["'][\s\S]*?<\/div>/gi)]
    .map((match) => ({ id: match[1], card: match[0] }))
    .map(({ id, card }) => {
      const title = decodeHtml(stripTags(card.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i)?.[1] ?? "")).split("~")[0]?.trim();
      const subtitle = decodeHtml(stripTags(card.match(/<p[^>]+class=["'][^"']*\bdesc\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? ""));
      const cover = card.match(/<img[^>]+(?:data-src|src)=["']([^"']+)["']/i)?.[1] ?? null;
      return makeHit("ikmmh", {
        id,
        title,
        subtitle,
        cover: absoluteUrl(cover, base),
        sourceUrl: `${base}/book/${encodeURIComponent(id)}/`,
        meta: { sourceFavorite: { favorited: true } }
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function parseIkmmhChapters(payload: Record<string, unknown>, base: string, page = 1, pageSize = 500): SourceChapter[] {
  const chapterRows = list(payload.data).flatMap((group) => list(object(group).list));
  const chapters = chapterRows
    .map((raw, index): SourceChapter | null => {
      const chapter = object(raw);
      const rawUrl = text(chapter.url);
      const url = absoluteUrl(rawUrl, base);
      if (!url) {
        return null;
      }
      const title = text(chapter.name) ?? `Chapter ${index + 1}`;
      return {
        id: url,
        sort: index + 1,
        title,
        number: title.match(/\d+(?:\.\d+)?/)?.[0] ?? String(index + 1),
        group: text(chapter.volume ?? chapter.group),
        externalUrl: url
      };
    })
    .filter((chapter): chapter is SourceChapter => Boolean(chapter));
  const safePageSize = Math.max(1, pageSize);
  const offset = (Math.max(1, page) - 1) * safePageSize;
  return chapters.slice(offset, offset + safePageSize);
}

function parseIkmmhDetail(html: string, detailUrl: string, chapters: SourceChapter[]): DiscoverHit | null {
  const base = "https://www.ikmmh.com";
  const id = detailUrl.match(/\/book\/([^/?#]+)\/?/i)?.[1] ?? detailUrl;
  const rawTitle =
    decodeHtml(stripTags(html.match(/<div[^>]+class=["'][^"']*\bbook-hero__detail\b[^"']*["'][\s\S]*?<div[^>]+class=["'][^"']*\btitle\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "")) ||
    metaContent(html, "og:title") ||
    id;
  const title = rawTitle.split("~")[0]?.trim() || rawTitle;
  const coverFromStyle = html.match(/<div[^>]+class=["'][^"']*\bcoverimg\b[^"']*["'][^>]*style=["'][^"']*url\((['"]?)(.*?)\1\)[^"']*["']/i)?.[2] ?? null;
  const authorRaw = decodeHtml(stripTags(html.match(/<div[^>]+class=["'][^"']*\bbook-container__author\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? ""));
  const author = authorRaw.replace(/^(?:作者|Author)\s*[：:]\s*/i, "").trim();
  const updatedAt = decodeHtml(stripTags(html.match(/<div[^>]+class=["'][^"']*\bupdate\b[^"']*["'][\s\S]*?<em[^>]*>([\s\S]*?)<\/em>/i)?.[1] ?? ""));
  const tags = [...html.matchAll(/<div[^>]+class=["'][^"']*\bbook-hero__detail\b[^"']*["'][\s\S]*?<div[^>]+class=["'][^"']*\btags\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/gi)]
    .flatMap((match) => [...(match[1] ?? "").matchAll(/<a[^>]*>([\s\S]*?)<\/a>/gi)].map((tag) => decodeHtml(stripTags(tag[1] ?? ""))));
  const summary = decodeHtml(stripTags(html.match(/<article[^>]+class=["'][^"']*\bbook-container__detail\b[^"']*["'][^>]*>([\s\S]*?)<\/article>/i)?.[1] ?? ""));
  return makeHit("ikmmh", {
    id,
    title,
    subtitle: author,
    cover: absoluteUrl(coverFromStyle, base),
    summary,
    tags: uniqueText([author, updatedAt, ...tags], 16),
    releaseDate: updatedAt,
    sourceUrl: detailUrl,
    meta: {
      chapterCount: chapters.length,
      totalChapters: chapters.length
    }
  });
}

function ikmmhChapterUrl(chapterId: string): string | null {
  if (!chapterId) {
    return null;
  }
  if (/^https?:\/\//i.test(chapterId)) {
    return chapterId;
  }
  if (chapterId.startsWith("/")) {
    return `https://www.ikmmh.com${chapterId}`;
  }
  return `https://www.ikmmh.com/${chapterId.replace(/^\/+/, "")}`;
}

function parseIkmmhChapterImages(html: string, chapterUrl: string): ChapterImages {
  const pages = [...html.matchAll(/<img\b[^>]+class=["'][^"']*\blazy\b[^"']*["'][^>]+(?:data-src|src)=["']([^"']+)["'][^>]*>/gi)]
    .map((match, index): ChapterImages["pages"][number] | null => {
      const url = absoluteUrl(decodeHtml(match[1] ?? ""), "https://www.ikmmh.com");
      return url ? { index, url, headers: { referer: chapterUrl } } : null;
    })
    .filter((page): page is ChapterImages["pages"][number] => Boolean(page));
  if (pages.length === 0) {
    throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
  }
  return { pages };
}

function parseWnacgDetail(html: string, base: string, id: string): DiscoverHit | null {
  const title =
    decodeHtml(stripTags(html.match(/<div[^>]+class=["'][^"']*\buserwrap\b[^"']*["'][\s\S]*?<h2[^>]*>([\s\S]*?)<\/h2>/i)?.[1] ?? "")) ||
    metaContent(html, "og:title") ||
    decodeHtml(stripTags(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? ""));
  const cover =
    html.match(/<div[^>]+class=["'][^"']*\buwthumb\b[^"']*["'][\s\S]*?<img[^>]+src=["']([^"']+)["']/i)?.[1] ??
    metaContent(html, "og:image");
  const description =
    decodeHtml(stripTags(html.match(/<div[^>]+class=["'][^"']*\buwconn\b[^"']*["'][\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? "")) ||
    metaContent(html, "description");
  const labels = [...html.matchAll(/<label\b[^>]*>([\s\S]*?)<\/label>/gi)].map((match) => decodeHtml(stripTags(match[1] ?? "")));
  const category = labels
    .map((label) => label.match(/(?:分類|分类|Category)\s*[：:]\s*(.+)$/i)?.[1]?.trim() ?? null)
    .find((value): value is string => Boolean(value)) ?? null;
  const pagesText = labels
    .map((label) => label.match(/(?:頁數|页数|Pages)\s*[：:]\s*(\d+)/i)?.[1] ?? null)
    .find((value): value is string => Boolean(value)) ?? null;
  const uploader = decodeHtml(stripTags(html.match(/<div[^>]+class=["'][^"']*\buwuinfo\b[^"']*["'][\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? ""));
  const tags = uniqueText([
    category,
    ...[...html.matchAll(/<a\b[^>]+class=["'][^"']*\btagshow\b[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi)].map((match) => decodeHtml(stripTags(match[1])))
  ]);
  const pageCount = pagesText ? Number.parseInt(pagesText, 10) : null;
  return makeHit("wnacg", {
    id,
    title,
    subtitle: uploader || null,
    cover: absoluteUrl(cover, base),
    summary: description,
    tags,
    sourceUrl: `${base}/photos-index-aid-${encodeURIComponent(id)}.html`,
    meta: {
      category,
      uploader: uploader || null,
      pageCount: pageCount && Number.isFinite(pageCount) ? pageCount : null,
      totalChapters: 1,
      chapterCount: 1
    }
  });
}

function parseWnacgChapterList(id: string, pageCount: unknown, base: string): SourceChapter[] {
  const pages = typeof pageCount === "number" && Number.isFinite(pageCount) && pageCount > 0 ? pageCount : null;
  return [{
    id: "gallery",
    sort: 1,
    title: pages ? `全本 ${pages} 页` : "全本",
    number: "1",
    group: null,
    externalUrl: `${base}/photos-gallery-aid-${encodeURIComponent(id)}.html`
  }];
}

function parseWnacgChapterImages(html: string, galleryUrl: string): ChapterImages {
  const urls = new Set<string>();
  for (const match of html.matchAll(/<img\b[^>]+(?:data-src|src)=["']([^"']+)["'][^>]*>/gi)) {
    const url = absoluteUrl(decodeHtml(match[1] ?? ""), galleryUrl);
    if (url) urls.add(url);
  }
  for (const match of html.matchAll(/(?<!:)\/\/[^"'<>\s]+\.(?:jpe?g|png|webp|gif)(?:\?[^"'<>\s]*)?/gi)) {
    urls.add(`https:${decodeHtml(match[0])}`);
  }
  const pages = [...urls].map((url, index) => ({
    index,
    url,
    headers: { referer: galleryUrl }
  }));
  if (pages.length === 0) {
    throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
  }
  return { pages };
}

function parseWnacgFavoriteFolders(html: string): SourceFavoriteFolder[] {
  return [...html.matchAll(/<option\b[^>]*\bvalue=["']([^"']+)["'][^>]*>([\s\S]*?)<\/option>/gi)]
    .map((match, index): SourceFavoriteFolder | null => {
      const id = decodeHtml(match[1] ?? "").trim();
      const name = decodeHtml(stripTags(match[2] ?? "")) || `Folder ${index + 1}`;
      return id ? { id, name, itemCount: null } : null;
    })
    .filter((folder): folder is SourceFavoriteFolder => Boolean(folder));
}

function parseWnacgFavorites(html: string, base: string): DiscoverHit[] {
  const blocks = html
    .split(/(?=<div\b[^>]+class=["'][^"']*\basTB\b[^"']*["'][^>]*>)/gi)
    .filter((block) => /class=["'][^"']*\basTB\b[^"']*["']/i.test(block));
  return blocks
    .map((block): DiscoverHit | null => {
      const link =
        block.match(/<p\b[^>]+class=["'][^"']*\bl_title\b[^"']*["'][^>]*>[\s\S]*?<a\b[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i) ??
        block.match(/<a\b[^>]+href=["']([^"']*aid-\d+[^"']*)["'][^>]*>([\s\S]*?)<\/a>/i);
      const href = decodeHtml(link?.[1] ?? "");
      const id = parseWnacgSourceItemId(href);
      const title = decodeHtml(stripTags(link?.[2] ?? ""));
      if (!id || !title) {
        return null;
      }
      const cover =
        block.match(/<div\b[^>]+class=["'][^"']*\bthumb\b[^"']*["'][\s\S]*?<img\b[^>]+(?:data-src|src)=["']([^"']+)["']/i)?.[1] ??
        block.match(/<img\b[^>]+(?:data-src|src)=["']([^"']+)["'][^>]*>/i)?.[1] ??
        null;
      const detail = decodeHtml(stripTags(block.match(/<p\b[^>]+class=["'][^"']*\bl_detla\b[^"']*["'][^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? ""));
      const pageCountText = detail.match(/(?:Pages?|頁數|页数)\s*[：:]?\s*(\d+)/i)?.[1] ?? detail.match(/\b(\d+)\s*(?:P|pages?)\b/i)?.[1];
      const pageCount = pageCountText ? Number.parseInt(pageCountText, 10) : null;
      const favoriteId =
        block.match(/del-id-(\d+)/i)?.[1] ??
        block.match(/fav_del-id-(\d+)/i)?.[1] ??
        block.match(/fav[_-]?id["']?\s*[:=]\s*["']?(\d+)/i)?.[1] ??
        null;
      return makeHit("wnacg", {
        id,
        title,
        cover: absoluteUrl(cover, base),
        sourceUrl: absoluteUrl(href, base) ?? `${base}/photos-index-aid-${encodeURIComponent(id)}.html`,
        meta: {
          favoriteId,
          pageCount: pageCount && Number.isFinite(pageCount) ? pageCount : null,
          sourceFavorite: { favorited: true }
        }
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function parseEhentai(html: string, base: string): DiscoverHit[] {
  const rows = [
    ...[...html.matchAll(/<tr[\s\S]*?class=["'][^"']*gtr[^"']*["'][\s\S]*?<\/tr>/gi)]
      .map((match) => match[0])
      .map((row) => {
        const href = row.match(/<a[^>]+href=["']([^"']*\/g\/[^"']+)["']/i)?.[1] ?? null;
        const title = decodeHtml(stripTags(row.match(/<div[^>]+class=["'][^"']*glink[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? ""));
        const image =
          row.match(/<img[^>]+(?:data-src|src)=["']([^"']+)["']/i)?.[1] ??
          row.match(/background\s*:\s*url\(([^)]+)\)/i)?.[1]?.replace(/^["']|["']$/g, "") ??
          null;
        const id = href?.match(/\/g\/([^/?#]+)/i)?.[1] ?? href;
        return makeHit("ehentai", { id, title, cover: absoluteUrl(image, base), sourceUrl: absoluteUrl(href, base) });
      })
      .filter((hit): hit is DiscoverHit => Boolean(hit)),
    ...parseAnchorCards("ehentai", html, base, /<tr[\s\S]*?<\/tr>/gi),
    ...parseAnchorCards("ehentai", html, base, /<div[^>]+class=["'][^"']*gl1t[^"']*["'][\s\S]*?<\/div>\s*<\/div>/gi)
  ];
  return rows.map((hit) => ({
    ...hit,
    sourceItemId: hit.meta?.sourceUrl ? `ehentai-${String(hit.meta.sourceUrl)}` : hit.sourceItemId
  }));
}

function parseEhentaiGalleryIdentity(sourceItemId: string): { gid: string; token: string; url: string } | null {
  const raw = parseVeneraSourceItemId("ehentai", sourceItemId);
  let url = raw;
  try {
    url = decodeURIComponent(raw);
  } catch {
    url = raw;
  }
  const match = url.match(/\/g\/(\d+)\/([^/?#]+)\/?/i);
  return match ? { gid: match[1], token: match[2], url } : null;
}

function ehentaiGalleryUrlWithPage(galleryUrl: string, page: number): string {
  const url = new URL(galleryUrl);
  if (page > 0) {
    url.searchParams.set("p", String(page));
  } else {
    url.searchParams.delete("p");
  }
  return url.toString();
}

function parseEhentaiGalleryPageCount(html: string): number {
  const explicit =
    html.match(/Showing\s+\d+\s*-\s*\d+\s*of\s*(\d+)\s+images/i)?.[1] ??
    html.match(/>\s*(\d+)\s+pages?\s*</i)?.[1];
  const totalImages = explicit ? Number.parseInt(explicit, 10) : null;
  if (totalImages && Number.isFinite(totalImages) && totalImages > 0) {
    return totalImages;
  }
  const thumbCount = [...html.matchAll(/<a[^>]+href=["'][^"']*\/s\/[^"']+["']/gi)].length;
  return thumbCount > 0 ? thumbCount : 0;
}

function parseEhentaiGalleryPageIndexes(html: string): number[] {
  return [...html.matchAll(/[?&]p=(\d+)/gi)]
    .map((match) => Number.parseInt(match[1] ?? "", 10))
    .filter((page) => Number.isFinite(page) && page > 0);
}

function parseEhentaiImagePageLinks(html: string, base: string): string[] {
  return Array.from(new Set([...html.matchAll(/<a\b[^>]+href=["']([^"']*\/s\/[^"']+)["'][^>]*>/gi)]
    .map((match) => absoluteUrl(decodeHtml(match[1] ?? ""), base))
    .filter((url): url is string => Boolean(url))));
}

function parseEhentaiFullImageUrl(html: string, imagePageUrl: string): string | null {
  const raw =
    html.match(/<img\b[^>]+id=["']img["'][^>]+src=["']([^"']+)["'][^>]*>/i)?.[1] ??
    html.match(/<img\b[^>]+src=["']([^"']+)["'][^>]+id=["']img["'][^>]*>/i)?.[1] ??
    html.match(/\bid=["']i3["'][\s\S]*?<img\b[^>]+src=["']([^"']+)["'][^>]*>/i)?.[1] ??
    null;
  if (!raw) {
    return null;
  }
  try {
    return new URL(decodeHtml(raw), imagePageUrl).toString();
  } catch {
    return null;
  }
}

function parseEhentaiChapterList(identity: { gid: string; url: string }, html: string): SourceChapter[] {
  const pageCount = parseEhentaiGalleryPageCount(html);
  if (pageCount <= 0) {
    return [];
  }
  return [{
    id: "gallery",
    sort: 1,
    title: `全本 ${pageCount} 页`,
    number: "1",
    group: null,
    externalUrl: identity.url
  }];
}

function sourceFavoriteIdsMatch(source: string, left: string, right: string): boolean {
  if (source === "ehentai") {
    const leftGallery = parseEhentaiGalleryIdentity(left);
    const rightGallery = parseEhentaiGalleryIdentity(right);
    if (leftGallery && rightGallery) {
      return leftGallery.gid === rightGallery.gid && leftGallery.token === rightGallery.token;
    }
  }
  if (source === "jm") {
    return parseVeneraSourceItemId("jm", left) === parseVeneraSourceItemId("jm", right);
  }
  if (source === "wnacg") {
    const leftId = parseWnacgSourceItemId(left);
    const rightId = parseWnacgSourceItemId(right);
    return Boolean(leftId && rightId && leftId === rightId);
  }
  return left === right;
}

function withSourceFavoriteStatus(hit: DiscoverHit, favorited: boolean): DiscoverHit {
  return {
    ...hit,
    meta: {
      ...(hit.meta ?? {}),
      sourceFavorite: {
        ...object(hit.meta?.sourceFavorite),
        favorited
      }
    }
  };
}

function parseEhentaiFavoriteFolders(html: string): SourceFavoriteFolder[] {
  const folders: SourceFavoriteFolder[] = [{ id: "-1", name: "全部收藏", itemCount: null }];
  let total = 0;
  for (const [index, match] of [...html.matchAll(/<div[^>]+class=["'][^"']*\bfp\b[^"']*["'][^>]*>[\s\S]*?<\/div>/gi)].entries()) {
    const block = match[0];
    const explicitId =
      block.match(/[?&]favcat=(\d+)/i)?.[1] ??
      block.match(/\bvalue=["'](\d+)["']/i)?.[1] ??
      block.match(/\bdata-(?:folder|favcat|id)=["'](\d+)["']/i)?.[1];
    const rawLabel =
      decodeHtml(block.match(/\btitle=["']([^"']+)["']/i)?.[1] ?? "") ||
      decodeHtml(stripTags(block));
    const countMatch = rawLabel.match(/\(?\s*(\d+)\s*\)?\s*$/);
    const itemCount = countMatch ? Number.parseInt(countMatch[1] ?? "0", 10) : null;
    if (itemCount !== null) {
      total += itemCount;
    }
    const name = rawLabel.replace(/\(?\s*\d+\s*\)?\s*$/u, "").trim() || `收藏夹 ${index}`;
    folders.push({
      id: explicitId ?? String(index),
      name,
      itemCount
    });
  }
  return total > 0
    ? [{ ...folders[0], name: `全部收藏 (${total})`, itemCount: total }, ...folders.slice(1)]
    : folders;
}

function decodeJmData(input: string, secret: string): string {
  const key = Buffer.from(createHash("md5").update(secret, "utf8").digest("hex"), "utf8");
  const decipher = createDecipheriv("aes-256-ecb", key, null);
  decipher.setAutoPadding(true);
  const decrypted = Buffer.concat([decipher.update(Buffer.from(input, "base64")), decipher.final()]).toString("utf8");
  const startCandidates = [decrypted.indexOf("{"), decrypted.indexOf("[")].filter((index) => index >= 0);
  const start = Math.min(...startCandidates);
  const end = Math.max(decrypted.lastIndexOf("}"), decrypted.lastIndexOf("]"));
  if (!Number.isFinite(start) || start < 0 || end <= start) throw new Error("JM_DECODE_FAILED");
  return decrypted.slice(start, end + 1);
}

async function fetchJmJson(context: SearchContext, url: string): Promise<Record<string, unknown>> {
  const time = Math.floor(Date.now() / 1000).toString();
  const payload = await context.fetchJson<Record<string, unknown>>(url, { headers: buildJmHeaders(time) });
  if (typeof payload.data !== "string") throw new Error("JM_INVALID_DATA");
  return JSON.parse(decodeJmData(payload.data, `${time}185Hcomic3PAPP7R`)) as Record<string, unknown>;
}

function parseJm(items: unknown[], base: string, imageBase: string): DiscoverHit[] {
  return items
    .map((raw) => object(raw))
    .map((comic) => {
      const id = text(comic.id);
      return makeHit("jm", {
        id,
        title: comic.name,
        subtitle: comic.author,
        cover: id ? `${imageBase}/media/albums/${id}_3x4.jpg` : null,
        summary: comic.description,
        tags: parseJmTags(comic),
        sourceUrl: id ? `${base}/album/${id}` : null
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function parseJmTags(comic: Record<string, unknown>): string[] {
  return uniqueText([
    object(comic.category).title,
    object(comic.category_sub).title,
    ...list(comic.tags).map((tag) => {
      if (typeof tag === "string") return tag;
      const raw = object(tag);
      return raw.name ?? raw.title;
    })
  ]);
}

function parseJmAlbumPayload(payload: Record<string, unknown>): Record<string, unknown> {
  const nested = object(payload.album ?? payload.comic ?? payload.data);
  return Object.keys(nested).length > 0 ? nested : payload;
}

function parseJmDetail(payload: Record<string, unknown>, base: string, imageBase: string, fallbackId: string): DiscoverHit | null {
  const comic = parseJmAlbumPayload(payload);
  const id = text(comic.id) ?? fallbackId;
  return makeHit("jm", {
    id,
    title: comic.name ?? comic.title,
    subtitle: comic.author,
    cover: id ? `${imageBase}/media/albums/${id}_3x4.jpg` : null,
    summary: comic.description,
    tags: parseJmTags(comic),
    sourceUrl: id ? `${base}/album/${id}` : null
  });
}

function parseJmChapters(payload: Record<string, unknown>, base: string, fallbackId: string, page = 1, pageSize = 500): SourceChapter[] {
  const comic = parseJmAlbumPayload(payload);
  const series = list(comic.series ?? payload.series);
  const source = series.length > 0 ? series : [comic];
  const chapters = source
    .map((raw, index): SourceChapter | null => {
      const chapter = object(raw);
      const id = text(chapter.id) ?? (series.length > 0 ? null : (text(comic.id) ?? fallbackId));
      if (!id) return null;
      const sortValue =
        typeof chapter.sort === "number" ? chapter.sort :
        typeof chapter.order === "number" ? chapter.order :
        typeof chapter.index === "number" ? chapter.index :
        index + 1;
      const sort = Number.isFinite(sortValue) ? Math.max(1, Math.floor(sortValue)) : index + 1;
      return {
        id,
        sort,
        title: text(chapter.name ?? chapter.title) ?? text(comic.name ?? comic.title) ?? `Chapter ${sort}`,
        number: text(chapter.number ?? chapter.sort ?? chapter.order ?? chapter.index) ?? String(sort),
        externalUrl: `${base}/album/${encodeURIComponent(id)}`
      };
    })
    .filter((chapter): chapter is SourceChapter => Boolean(chapter))
    .sort((left, right) => left.sort - right.sort);
  const requestedPage = Math.max(1, page);
  const requestedPageSize = Math.max(1, Math.min(500, pageSize));
  const offset = (requestedPage - 1) * requestedPageSize;
  return chapters.slice(offset, offset + requestedPageSize);
}

function parseJmFavoriteFolders(payload: Record<string, unknown>): SourceFavoriteFolder[] {
  const folders: SourceFavoriteFolder[] = [{ id: "0", name: "全部收藏", itemCount: typeof payload.total === "number" ? payload.total : null }];
  for (const raw of list(payload.folder_list)) {
    const folder = object(raw);
    const id = text(folder.FID ?? folder.id ?? folder.folder_id);
    const name = text(folder.name ?? folder.title);
    if (!id || !name) {
      continue;
    }
    folders.push({
      id,
      name,
      itemCount: typeof folder.total === "number" ? folder.total : null
    });
  }
  return folders;
}

const SEARCHERS: Record<string, SourceSearcher> = {
  "copy-manga": async (input, context) => {
    const page = Math.max(1, input.page ?? 1);
    const apiBase = context.baseUrl("https://api.copy2000.online");
    const headers = buildCopyMangaHeadersForAccount(context.account);
    const limit = Math.max(1, Math.min(30, input.pageSize ?? 24));
    const offset = (page - 1) * limit;
    const keyword = input.q?.trim() ?? "";
    const tag = input.tag?.trim();
    if (!keyword) {
      const isRanking = !tag || tag === "ranking";
      const url = isRanking
        ? `${apiBase}/api/v3/ranks?limit=${limit}&offset=${offset}&_update=true&type=1&audience_type=${COPY_MANGA_RANK_AUDIENCES.has(input.form ?? "") ? input.form : "male"}&date_type=${COPY_MANGA_RANK_DATES.has(input.sort ?? "") ? input.sort : "day"}`
        : `${apiBase}/api/v3/comics?limit=${limit}&offset=${offset}&ordering=${encodeURIComponent(COPY_MANGA_CATEGORY_ORDERING.has(normalizeCopyMangaSort(input.sort, "-datetime_updated")) ? normalizeCopyMangaSort(input.sort, "-datetime_updated") : "-datetime_updated")}&theme=${encodeURIComponent(tag)}&top=${COPY_MANGA_CATEGORY_TOPS.has(input.form ?? "") ? input.form : ""}`;
      const payload = await context.fetchJson<Record<string, unknown>>(url, { headers });
      return parseCopyLike("copy-manga", list(object(payload.results).list));
    }
    const qType = input.sort && COPY_MANGA_SEARCH_TYPES.has(input.sort) ? input.sort : "";
    const payload = await context.fetchJson<Record<string, unknown>>(
      `${apiBase}/api/v3/search/comic?limit=${limit}&offset=${offset}&q=${encodeURIComponent(keyword)}&q_type=${qType}`,
      { headers }
    );
    return parseCopyLike("copy-manga", list(object(payload.results).list));
  },
  "hot-manga": async (input, context) => {
    const page = Math.max(1, input.page ?? 1);
    const limit = Math.max(1, Math.min(30, input.pageSize ?? 24));
    const request = buildHotMangaLoginRequest({ username: "", password: "", salt: "0000" });
    const payload = await context.fetchJson<Record<string, unknown>>(
      `https://api.2024manga.com/api/v3/search/comic?platform=3&q=${encodeURIComponent(input.q?.trim() ?? "")}&limit=${limit}&offset=${(page - 1) * limit}&free_type=1&_update=true`,
      { headers: request.headers }
    );
    return parseCopyLike("hot-manga", list(object(payload.results).list));
  },
  komiic: async (input, context) => {
    const token = accountToken(context.account);
    const payload = await context.fetchJson<Record<string, unknown>>("https://komiic.com/api/query", {
      method: "POST",
      headers: {
        referer: "https://komiic.com/",
        "user-agent": DESKTOP_UA,
        "content-type": "application/json",
        ...(token ? { authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({
        operationName: "searchComicAndAuthorQuery",
        variables: { keyword: input.q?.trim() ?? "" },
        query:
          "query searchComicAndAuthorQuery($keyword: String!) { searchComicsAndAuthors(keyword: $keyword) { comics { id title status year imageUrl authors { id name } categories { id name } dateUpdated monthViews views favoriteCount lastBookUpdate lastChapterUpdate } } }"
      })
    });
    const comics = list(object(object(payload.data).searchComicsAndAuthors).comics);
    return slicePage(parseKomiicComics(comics), input);
  },
  baozi: async (input, context) => {
    const base = context.baseUrl("https://cn.baozimh.com");
    const keyword = input.q?.trim() ?? "";
    const type = input.tag?.trim() || "all";
    const region = input.form?.trim() || "all";
    const state = input.sort?.trim() || "all";
    const initial = input.year?.trim() || "*";
    const page = Math.max(1, input.page ?? 1);
    const classifyUrl = `${base}/classify?${new URLSearchParams({
      type,
      region,
      state,
      filter: initial,
      page: String(page)
    }).toString()}`;
    const searchUrl = `${base}/search?${new URLSearchParams({
      q: keyword,
      page: String(page)
    }).toString()}`;
    const url = keyword ? searchUrl : classifyUrl;
    const html = await context.fetchText(url, {
      headers: { referer: `${base}/`, "user-agent": DESKTOP_UA, accept: "text/html,application/xhtml+xml" }
    });
    const hits = parseBaoziCards(html, base);
    return (keyword ? hits.filter((hit) => matchesKeyword(hit, keywordTokens(keyword))) : hits).slice(0, input.pageSize ?? 24);
  },
  ikmmh: async (input, context) => {
    const base = "https://www.ikmmh.com";
    const html = await context.fetchText(`${base}/search?searchkey=${encodeURIComponent(input.q?.trim() ?? "")}`, {
      headers: { "user-agent": DESKTOP_UA, referer: `${base}/` }
    });
    return slicePage(parseAnchorCards("ikmmh", html, base, /<div[^>]+class=["'][^"']*(?:book|comic|mh)[^"']*["'][\s\S]*?<\/div>/gi), input);
  },
  hitomi: async (input, context) => {
    const base = "https://hitomi.la";
    const keyword = encodeURIComponent(input.q?.trim() ?? "");
    const page = Math.max(1, input.page ?? 1);
    const html = await context.fetchText(`${base}/search.html?${keyword}${page > 1 ? `&page=${page}` : ""}`, {
      headers: { referer: `${base}/`, "user-agent": DESKTOP_UA, accept: "text/html,application/xhtml+xml" }
    });
    return parseHitomiSearch(html, base).slice(0, input.pageSize ?? 24);
  },
  wnacg: async (input, context) => {
    const base = context.baseUrl("https://www.wnacg.com");
    const html = await context.fetchText(`${base}/search/?q=${encodeURIComponent(input.q?.trim() ?? "")}&f=_all&s=create_time_DESC&syn=yes&page=${Math.max(1, input.page ?? 1)}`, {
      headers: { cookie: accountCookie(context.account) ?? "", "user-agent": DESKTOP_UA }
    });
    return parseAnchorCards("wnacg", html, base, /<div[^>]+class=["'][^"']*(?:pic_box|pic_box tb|gallary_item)[^"']*["'][\s\S]*?<\/div>/gi).slice(0, input.pageSize ?? 24);
  },
  zaimanhua: async (input, context) => {
    const payload = await context.fetchJson<Record<string, unknown>>(
      `https://v4api.zaimanhua.com/app/v1/search/index?keyword=${encodeURIComponent(input.q?.trim() ?? "")}&page=${Math.max(1, input.page ?? 1)}&sort=0&size=${input.pageSize ?? 20}`,
      { headers: { platform: "h5" } }
    );
    return parseZaimanhua(list(object(object(payload.data).list ? payload.data : object(payload.data)).list)).slice(0, input.pageSize ?? 24);
  },
  manhuagui: async (input, context) => {
    const base = "https://www.manhuagui.com";
    const page = Math.max(1, input.page ?? 1);
    const keyword = encodeURIComponent(input.q?.trim() ?? "");
    const html = await context.fetchText(`${base}/s/${keyword}_p${page}.html`, { headers: { "user-agent": DESKTOP_UA } });
    return parseAnchorCards("manhuagui", html, base, /<li[\s\S]*?<\/li>/gi).slice(0, input.pageSize ?? 24);
  },
  ykmh: async (input, context) => {
    const base = "https://www.ykmh.net";
    const page = Math.max(1, input.page ?? 1);
    const html = await context.fetchText(`${base}/search/?keywords=${encodeURIComponent(input.q?.trim() ?? "")}${page > 1 ? `&page=${page}` : ""}`);
    return parseYkmhSearch(html, base).slice(0, input.pageSize ?? 24);
  },
  jcomic: async (input, context) => {
    const base = "https://jcomic.net";
    const page = Math.max(1, input.page ?? 1);
    const encoded = encodeURIComponent(input.q?.trim() ?? "");
    const html = await context.fetchText(`${base}/search/${encoded}${page > 1 ? `/${page}` : ""}`, { headers: { referer: `${base}/` } });
    return parseAnchorCards("jcomic", html, base, /<div[^>]+class=["'][^"']*comic-card[^"']*["'][\s\S]*?<\/div>/gi).slice(0, input.pageSize ?? 24);
  },
  manhuaren: async (input, context) => {
    const base = "https://www.manhuaren.com";
    const page = Math.max(1, input.page ?? 1);
    const html = await context.fetchText(`${base}/search?title=${encodeURIComponent(input.q?.trim() ?? "")}&language=1&page=${page}`, {
      headers: { referer: `${base}/`, "user-agent": DESKTOP_UA }
    });
    return parseAnchorCards("manhuaren", html, base, /<li[^>]+class=["'][^"']*book-list[^"']*["'][\s\S]*?<\/li>/gi).slice(0, input.pageSize ?? 24);
  },
  mxs: async (input, context) => {
    const base = context.baseUrl("https://www.mxs.co");
    const html = await context.fetchText(`${base}/search?keyword=${encodeURIComponent(input.q?.trim() ?? "")}&page=${Math.max(1, input.page ?? 1)}`, { headers: { "user-agent": DESKTOP_UA } });
    return parseAnchorCards("mxs", html, base, /<div[^>]+class=["'][^"']*mh-item[^"']*["'][\s\S]*?<\/div>/gi).slice(0, input.pageSize ?? 24);
  },
  "mh1234": async (input, context) => {
    const base = context.baseUrl("https://www.mh1234.com");
    const html = await context.fetchText(`${base}/search/?keywords=${encodeURIComponent(input.q?.trim() ?? "")}&sort=${input.sort ?? "time"}&page=${Math.max(1, input.page ?? 1)}`);
    return parseAnchorCards("mh1234", html, base, /<li[\s\S]*?<\/li>/gi).slice(0, input.pageSize ?? 24);
  },
  goda: async (input, context) => {
    const base = context.baseUrl("https://godamanga.online");
    const html = await context.fetchText(`${base}/s/${encodeURIComponent(input.q?.trim() ?? "")}?page=${Math.max(1, input.page ?? 1)}`, { headers: { "user-agent": MOBILE_UA } });
    return parseAnchorCards("goda", html, base, /<div[^>]+class=["'][^"']*page-item-detail[^"']*["'][\s\S]*?<\/div>/gi).slice(0, input.pageSize ?? 24);
  },
  mh18: async (input, context) => {
    const base = context.baseUrl("https://18comic.vip");
    const html = await context.fetchText(`${base}/s/${encodeURIComponent(input.q?.trim() ?? "")}?page=${Math.max(1, input.page ?? 1)}`, { headers: { "user-agent": MOBILE_UA } });
    return parseAnchorCards("mh18", html, base, /<div[^>]+class=["'][^"']*page-item-detail[^"']*["'][\s\S]*?<\/div>/gi).slice(0, input.pageSize ?? 24);
  },
  hcomic: async (input, context) => {
    const base = "https://h-comic.com";
    const html = await context.fetchText(`${base}/?q=${encodeURIComponent(input.q?.trim() ?? "")}&tag=&page=${Math.max(1, input.page ?? 1)}`, {
      headers: { "user-agent": DESKTOP_UA, accept: "text/html,application/xhtml+xml" }
    });
    return list(extractHcomicData(html).comics)
      .map(parseHcomicComic)
      .filter((hit): hit is DiscoverHit => Boolean(hit))
      .slice(0, input.pageSize ?? 24);
  },
  happy: async (input, context) => {
    const base = "https://m.happymh.com";
    const payload = await context.fetchJson<Record<string, unknown>>(`${base}/v2.0/apis/manga/ssearch`, {
      method: "POST",
      headers: { referer: `${base}/sssearch`, "content-type": "application/x-www-form-urlencoded" },
      body: `searchkey=${encodeURIComponent(input.q?.trim() ?? "")}&v=v2.13`
    });
    const hits = list(object(payload.data).items ?? payload.data ?? object(payload).list)
      .map(parseHappyJsonComic)
      .filter((hit): hit is DiscoverHit => Boolean(hit));
    return slicePage(hits, input);
  },
  nhentai: async (input, context) => {
    const sort = input.sort ?? "date";
    const keyword = encodeURIComponent(input.q?.trim() ?? "");
    const page = Math.max(1, input.page ?? 1);
    const sortParam = normalizeNhentaiSort(sort);
    const searchParams = new URLSearchParams({ query: input.q?.trim() ?? "", page: String(page) });
    if (sortParam) {
      searchParams.set("sort", sortParam);
    }
    try {
      const payload = await context.fetchJson<Record<string, unknown>>(
        `https://nhentai.net/api/galleries/search?${searchParams.toString()}`,
        { headers: { referer: "https://nhentai.net/", accept: "application/json" } }
      );
      const hits = parseNhentai(list(payload.result));
      if (hits.length > 0) {
        return hits.slice(0, input.pageSize ?? 24);
      }
    } catch {
      // Fall through to the public HTML route. nHentai occasionally blocks or
      // changes the API path while the web search still renders usable cards.
    }
    const html = await context.fetchText(`https://nhentai.net/search/?q=${keyword}&page=${page}${sortParam ? `&sort=${encodeURIComponent(sortParam)}` : ""}`, {
      headers: { referer: "https://nhentai.net/", accept: "text/html" }
    });
    return parseNhentaiHtml(html, "https://nhentai.net").slice(0, input.pageSize ?? 24);
  },
  manwaba: async (input, context) => {
    const base = context.baseUrl("https://www.mhtmh.org/api");
    const params = new URLSearchParams({
      keyword: input.q?.trim() ?? "",
      type: "mh",
      page: String(Math.max(1, input.page ?? 1)),
      pageSize: String(input.pageSize ?? 24)
    });
    const payload = await context.fetchJson<Record<string, unknown>>(`${base}/search?${params.toString()}`);
    return parseManwaba(list(object(payload.data).list)).slice(0, input.pageSize ?? 24);
  },
  ccc: async (input, context) => {
    const token = accountToken(context.account);
    const sort = input.sort ?? "updated_at";
    const payload = await context.fetchJson<Record<string, unknown>>(
      `https://api.creative-comic.tw/book?page=${Math.max(1, input.page ?? 1)}&rows_per_page=${input.pageSize ?? 20}&keyword=${encodeURIComponent(input.q?.trim() ?? "")}&class=2&sort_by=${encodeURIComponent(sort)}`,
      {
        headers: {
          device: "web_desktop",
          ...(token ? { authorization: `Bearer ${token}` } : { uuid: "null" })
        }
      }
    );
    return parseCcc(list(object(object(payload.data).data ? payload.data : {}).data)).slice(0, input.pageSize ?? 24);
  },
  ehentai: async (input, context) => {
    const base = context.baseUrl("https://e-hentai.org");
    const keyword = encodeURIComponent(input.q?.trim() ?? "");
    const fcats = input.tag ? `&f_cats=${encodeURIComponent(input.tag)}` : "";
    const cookie = accountCookie(context.account);
    const html = await context.fetchText(`${base}/?f_search=${keyword}${fcats}${(input.page ?? 1) > 1 ? `&page=${(input.page ?? 1) - 1}` : ""}`, {
      headers: {
        ...(cookie ? { cookie } : {}),
        referer: `${base}/`,
        "user-agent": DESKTOP_UA,
        accept: "text/html,application/xhtml+xml"
      }
    });
    return parseEhentai(html, base).slice(0, input.pageSize ?? 24);
  },
  jm: async (input, context) => {
    const base = normalizeBaseUrl(accountString(context.account, "apiDomain") ?? accountString(context.account, "baseUrl"), "https://www.cdntwice.org");
    const imageBase = accountString(context.account, "imageBaseUrl") ?? "https://cdn-msp.jmapinodeudzn.net";
    const keyword = encodeURIComponent(input.q?.trim() ?? "").replace(/%20/g, "+");
    const order = input.sort ?? "mr";
    const payload = await fetchJmJson(context, `${base}/search?search_query=${keyword}&o=${encodeURIComponent(order)}${(input.page ?? 1) > 1 ? `&page=${input.page}` : ""}`);
    return parseJm(list(payload.content), base, imageBase).slice(0, input.pageSize ?? 24);
  },
  picacg: async (input, context) => {
    const base = context.baseUrl("https://picaapi.picacomic.com");
    const token = accountToken(context.account);
    if (!token) throw new Error("LOGIN_REQUIRED");
    const page = Math.max(1, input.page ?? 1);
    const url = new URL(base);
    const keyword = input.q?.trim();
    const sort = input.sort ?? "dd";
    const path = keyword
      ? `comics/advanced-search?page=${page}`
      : `comics?page=${page}&s=${encodeURIComponent(sort)}`;
    const payload = await context.fetchJson<Record<string, unknown>>(`${base}/${path}`, keyword ? {
      method: "POST",
      headers: buildPicacgHeaders({ method: "POST", path, token, host: url.host }),
      body: JSON.stringify({ keyword, sort })
    } : {
      method: "GET",
      headers: buildPicacgHeaders({ method: "GET", path, token, host: url.host })
    });
    return parsePicacg(list(object(object(payload.data).comics).docs), base).slice(0, input.pageSize ?? 24);
  },
  komga: async (input, context) => {
    const base = context.baseUrl("https://demo.komga.org");
    const auth = accountAuth(context.account);
    if (!auth) return [];
    const params = new URLSearchParams({
      page: String(Math.max(0, (input.page ?? 1) - 1)),
      size: String(input.pageSize ?? 24),
      search: input.q?.trim() ?? ""
    });
    params.append("sort", input.sort ?? "metadata.lastModified,desc");
    const payload = await context.fetchJson<Record<string, unknown>>(`${base}/api/v1/series?${params.toString()}`, {
      headers: { accept: "application/json", authorization: `Basic ${auth}` }
    });
    return parseKomga(list(payload.content), base);
  },
  kavita: async (input, context) => {
    const base = context.baseUrl("https://demo.kavita.org");
    const token = accountToken(context.account);
    if (!token) return [];
    const payload = await context.fetchJson<Record<string, unknown>>(`${base}/api/Search/search?queryString=${encodeURIComponent(input.q?.trim() ?? "")}&includeChapterAndFiles=false`, {
      headers: { accept: "application/json", authorization: `Bearer ${token}` }
    });
    return slicePage(parseKavita(list(payload.series), base), input);
  },
  lanraragi: async (input, context) => {
    const base = context.baseUrl("http://127.0.0.1:3000");
    const apiKey = accountCookie(context.account) ?? accountAuth(context.account) ?? accountToken(context.account);
    if (!apiKey) return [];
    const params = new URLSearchParams({
      filter: input.q?.trim() ?? "",
      sortby: input.sort ?? "title",
      order: "asc",
      newonly: "false",
      untaggedonly: "false",
      groupby_tanks: "true",
      start: String(Math.max(0, ((input.page ?? 1) - 1) * (input.pageSize ?? 24)))
    });
    const payload = await context.fetchJson<Record<string, unknown>>(`${base}/api/search?${params.toString()}`, {
      headers: { authorization: `Bearer ${apiKey}` }
    });
    return parseLanraragi(list(payload.data), base).slice(0, input.pageSize ?? 24);
  }
};

function copyMangaImageQuality(account: Record<string, unknown> | null): string {
  const raw = accountString(account, "image_quality");
  return raw && /^\d+$/.test(raw) ? raw : "1500";
}

function readCopyMangaChapterImageError(payload: Record<string, unknown>): string | null {
  const code = text(payload.code);
  const results = object(payload.results);
  const hasChapter = Object.prototype.hasOwnProperty.call(results, "chapter");
  const detail = text(results.detail) ?? text(payload.message);
  if (code === "210") {
    return "COPY_MANGA_DEVICE_RESTRICTED";
  }
  if (detail && !hasChapter) {
    return "SOURCE_CHAPTER_IMAGES_UNAVAILABLE";
  }
  if (code && code !== "0" && code !== "200" && !hasChapter) {
    return "SOURCE_CHAPTER_IMAGES_UNAVAILABLE";
  }
  return null;
}

function parseCopyMangaChapterImages(payload: Record<string, unknown>, quality: string): ChapterImages {
  const errorCode = readCopyMangaChapterImageError(payload);
  if (errorCode) {
    throw new Error(errorCode);
  }
  const chapter = object(object(payload.results).chapter);
  const contents = list(chapter.contents)
    .map((entry) => text(object(entry).url))
    .filter((url): url is string => Boolean(url));
  const hd = contents.map((url) => url.replace(/([./])c\d+x\.[a-zA-Z]+$/, `$1c${quality}x.webp`));
  const words = list(chapter.words).map((value) => Number(value));
  const validOrder = words.length === hd.length && words.every((value) => Number.isInteger(value) && value >= 0);
  const ordered: string[] = [];
  if (validOrder) {
    for (let i = 0; i < hd.length; i += 1) {
      ordered[words[i]] = hd[i];
    }
  } else {
    ordered.push(...hd);
  }
  const pages = ordered
    .map((url, index) => ({ index, url }))
    .filter((page): page is { index: number; url: string } => Boolean(page.url));
  return { pages };
}

@Injectable()
export class VeneraComicSearchAdapter implements DiscoverSourceAdapter {
  readonly source: string;

  constructor(private readonly repo: DiscoverRepository, source: string) {
    this.source = source;
  }

  async search(input: DiscoverAdapterQuery): Promise<DiscoverAdapterResult> {
    const start = Date.now();
    if (input.module !== "comic") {
      return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "UNSUPPORTED_MODULE" };
    }
    const supportsBrowseWithoutKeyword = this.source === "baozi" || this.source === "picacg" || this.source === "copy-manga";
    if (!input.q?.trim() && !(this.source === "copy-manga" && input.tag?.trim()) && !supportsBrowseWithoutKeyword) {
      return { source: this.source, healthy: true, latencyMs: Date.now() - start, hits: [] };
    }
    const searcher = SEARCHERS[this.source];
    if (!searcher) {
      return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "SEARCH_NOT_IMPLEMENTED" };
    }
    const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
    const context: SearchContext = {
      account,
      fetchJson: (url, init) => this.fetchJson(url, init),
      fetchText: (url, init) => this.fetchText(url, init),
      baseUrl: (fallback) => normalizeBaseUrl(accountString(account, "baseUrl"), fallback)
    };
    try {
      const hits = dedupeHits(await searcher(input, context));
      return { source: this.source, healthy: true, latencyMs: Date.now() - start, hits };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: codeForSearchError(error)
      };
    }
  }

  async listFavorites(input: DiscoverAdapterQuery): Promise<DiscoverAdapterResult> {
    const start = Date.now();
    if (input.module !== "comic") {
      return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "UNSUPPORTED_MODULE" };
    }
    if (this.source !== "copy-manga") {
      if (this.source === "baozi") {
        return this.listBaoziFavorites(input, start);
      }
      if (this.source === "picacg") {
        return this.listPicacgFavorites(input, start);
      }
      if (this.source === "nhentai") {
        return this.listNhentaiFavorites(input, start);
      }
      if (this.source === "ehentai") {
        return this.listEhentaiFavorites(input, start);
      }
      if (this.source === "jm") {
        return this.listJmFavorites(input, start);
      }
      if (this.source === "ccc") {
        return this.listCccFavorites(input, start);
      }
      if (this.source === "ikmmh") {
        return this.listIkmmhFavorites(input, start);
      }
      if (this.source === "hot-manga") {
        return this.listHotMangaFavorites(input, start);
      }
      if (this.source === "komiic") {
        return this.listKomiicFavorites(input, start);
      }
      if (this.source === "wnacg") {
        return this.listWnacgFavorites(input, start);
      }
      if (this.source === "zaimanhua") {
        return this.listZaimanhuaFavorites(input, start);
      }
      return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "FAVORITES_NOT_IMPLEMENTED" };
    }

    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const token = accountToken(account);
      if (!token) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "LOGIN_REQUIRED" };
      }
      const page = Math.max(1, input.page ?? 1);
      const pageSize = Math.max(1, Math.min(30, input.pageSize ?? 30));
      const apiBase = normalizeBaseUrl(accountString(account, "baseUrl"), "https://api.copy2000.online");
      const ordering = input.sort?.trim() || "-datetime_updated";
      const payload = await this.fetchJson<Record<string, unknown>>(
        `${apiBase}/api/v3/member/collect/comics?limit=${pageSize}&offset=${(page - 1) * pageSize}&free_type=1&ordering=${encodeURIComponent(ordering)}`,
        { headers: buildCopyMangaHeadersForAccount(account, token) }
      );
      const hits = parseCopyLike("copy-manga", list(object(payload.results).list));
      const progressByPath = await this.fetchCopyMangaBrowseProgressByPath(account, token, hits).catch(() => new Map<string, Record<string, unknown>>());
      const hitsWithProgress = hits.map((hit) => {
        const pathWord = typeof hit.meta?.pathWord === "string" ? hit.meta.pathWord : null;
        return mergeHitSourceProgress(hit, pathWord ? progressByPath.get(pathWord) : undefined);
      });
      return { source: this.source, healthy: true, latencyMs: Date.now() - start, hits: hitsWithProgress };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: codeForSearchError(error)
      };
    }
  }

  private async listBaoziFavorites(input: DiscoverAdapterQuery, start: number): Promise<DiscoverAdapterResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const cookie = accountCookie(account);
      if (!cookie) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "LOGIN_REQUIRED" };
      }
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://cn.baozimh.com");
      const html = await this.fetchText(`${base}/user/my_bookshelf`, {
        headers: {
          cookie,
          referer: `${base}/`,
          "user-agent": DESKTOP_UA,
          accept: "text/html,application/xhtml+xml"
        }
      });
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        hits: parseBaoziBookshelf(html, base).slice(0, Math.max(1, Math.min(30, input.pageSize ?? 30)))
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async listPicacgFavorites(input: DiscoverAdapterQuery, start: number): Promise<DiscoverAdapterResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const token = accountToken(account);
      if (!token) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "LOGIN_REQUIRED" };
      }
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://picaapi.picacomic.com");
      const host = new URL(base).host;
      const page = Math.max(1, input.page ?? 1);
      const pageSize = Math.max(1, Math.min(30, input.pageSize ?? 30));
      const sort = input.sort?.trim() || accountString(account, "favoriteSort") || "dd";
      const path = `users/favourite?page=${page}&s=${encodeURIComponent(sort)}`;
      const payload = await this.fetchJson<Record<string, unknown>>(`${base}/${path}`, {
        headers: buildPicacgHeaders({ method: "GET", path, token, host })
      });
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        hits: parsePicacg(list(object(object(payload.data).comics).docs), base).slice(0, pageSize)
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async listCccFavorites(input: DiscoverAdapterQuery, start: number): Promise<DiscoverAdapterResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const token = accountToken(account);
      if (!token) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "LOGIN_REQUIRED" };
      }
      const page = Math.max(1, input.page ?? 1);
      const pageSize = Math.max(1, Math.min(30, input.pageSize ?? 30));
      const payload = await this.fetchJson<Record<string, unknown>>(
        `https://api.creative-comic.tw/bookcase/collections?page=${page}&rows_per_page=${pageSize}&sort_by=updated_at&class=2`,
        { headers: cccApiHeaders(account) }
      );
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        hits: parseCcc(list(object(object(payload.data).data ? payload.data : {}).data)).slice(0, pageSize)
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async listIkmmhFavorites(input: DiscoverAdapterQuery, start: number): Promise<DiscoverAdapterResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const cookie = accountCookie(account);
      if (!cookie) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "LOGIN_REQUIRED" };
      }
      const html = await this.fetchText("https://www.ikmmh.com/user/bookcase", {
        headers: ikmmhWebHeaders(account)
      });
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        hits: parseIkmmhBookcase(html, "https://www.ikmmh.com").slice(0, Math.max(1, Math.min(30, input.pageSize ?? 30)))
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async listHotMangaFavorites(input: DiscoverAdapterQuery, start: number): Promise<DiscoverAdapterResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const token = accountToken(account);
      if (!token) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "LOGIN_REQUIRED" };
      }
      const page = Math.max(1, input.page ?? 1);
      const pageSize = Math.max(1, Math.min(30, input.pageSize ?? 30));
      const ordering = input.sort?.trim() || accountString(account, "favorites_ordering") || "-datetime_updated";
      const apiBase = hotMangaApiBase(account);
      const payload = await this.fetchJson<Record<string, unknown>>(
        `${apiBase}/api/v3/member/collect/comics?limit=${pageSize}&offset=${(page - 1) * pageSize}&free_type=1&ordering=${encodeURIComponent(ordering)}`,
        { headers: buildHotMangaHeadersForAccount(account, token) }
      );
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        hits: parseCopyLike("hot-manga", list(object(payload.results).list)).slice(0, pageSize)
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async listZaimanhuaFavorites(input: DiscoverAdapterQuery, start: number): Promise<DiscoverAdapterResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const token = accountToken(account);
      if (!token) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "LOGIN_REQUIRED" };
      }
      const page = Math.max(1, input.page ?? 1);
      const pageSize = Math.max(1, Math.min(30, input.pageSize ?? 20));
      const payload = await this.fetchJson<Record<string, unknown>>(
        `https://v4api.zaimanhua.com/app/v1/comic/sub/list?status=0&page=${page}&size=${pageSize}`,
        { headers: buildZaimanhuaHeaders(account, token) }
      );
      if (Number(payload.errno ?? 0) !== 0) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "SOURCE_FAVORITES_FAILED" };
      }
      const data = object(payload.data);
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        hits: parseZaimanhua(list(data.subList)).map((hit) => withSourceFavoriteStatus(hit, true)).slice(0, pageSize)
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async listKomiicFavorites(input: DiscoverAdapterQuery, start: number): Promise<DiscoverAdapterResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      if (!accountToken(account)) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "LOGIN_REQUIRED" };
      }
      const page = Math.max(1, input.page ?? 1);
      const pageSize = Math.max(1, Math.min(30, input.pageSize ?? 30));
      let folderId = input.folderId?.trim();
      if (!folderId) {
        const folders = await this.fetchKomiicFavoriteFolders(account);
        folderId = folders[0]?.id;
      }
      if (!folderId) {
        return { source: this.source, healthy: true, latencyMs: Date.now() - start, hits: [] };
      }
      const idsPayload = await this.fetchKomiicQuery(account, {
        operationName: "folderComicIds",
        variables: {
          folderId,
          pagination: { limit: pageSize, offset: (page - 1) * pageSize, orderBy: "DATE_UPDATED", status: "", asc: true }
        },
        query:
          "query folderComicIds($folderId: ID!, $pagination: Pagination!) { folderComicIds(folderId: $folderId, pagination: $pagination) { folderId key comicIds } }"
      });
      const comicIds = list(object(object(idsPayload.data).folderComicIds).comicIds)
        .map((id) => text(id))
        .filter((id): id is string => Boolean(id));
      if (comicIds.length === 0) {
        return { source: this.source, healthy: true, latencyMs: Date.now() - start, hits: [] };
      }
      const comicsPayload = await this.fetchKomiicQuery(account, {
        operationName: "comicByIds",
        variables: { comicIds },
        query:
          "query comicByIds($comicIds: [ID]!) { comicByIds(comicIds: $comicIds) { id title status year imageUrl authors { id name } categories { id name } dateUpdated monthViews views favoriteCount lastBookUpdate lastChapterUpdate } }"
      });
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        hits: parseKomiicComics(list(object(comicsPayload.data).comicByIds)).slice(0, pageSize)
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async listWnacgFavorites(input: DiscoverAdapterQuery, start: number): Promise<DiscoverAdapterResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const cookie = accountCookie(account);
      if (!cookie) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "LOGIN_REQUIRED" };
      }
      const base = this.wnacgBase(account);
      let folderId = input.folderId?.trim();
      if (!folderId) {
        const folders = await this.fetchWnacgFavoriteFolders(account, base);
        folderId = folders[0]?.id;
      }
      if (!folderId) {
        return { source: this.source, healthy: true, latencyMs: Date.now() - start, hits: [] };
      }
      const page = Math.max(1, input.page ?? 1);
      const pageSize = Math.max(1, Math.min(30, input.pageSize ?? 30));
      const html = await this.fetchText(`${base}/users-users_fav-page-${page}-c-${encodeURIComponent(folderId)}.html.html`, {
        headers: this.wnacgHeaders(account, base)
      });
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        hits: parseWnacgFavorites(html, base).slice(0, pageSize)
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private wnacgBase(account: Record<string, unknown> | null): string {
    return normalizeBaseUrl(accountString(account, "baseUrl") ?? accountString(account, "domain0"), "https://www.wnacg.com");
  }

  private wnacgHeaders(account: Record<string, unknown> | null, base: string): Record<string, string> {
    const cookie = accountCookie(account);
    return {
      ...(cookie ? { cookie } : {}),
      referer: `${base}/`,
      "user-agent": DESKTOP_UA,
      accept: "text/html,application/xhtml+xml"
    };
  }

  private async fetchWnacgFavoriteFolders(account: Record<string, unknown> | null, base = this.wnacgBase(account)): Promise<SourceFavoriteFolder[]> {
    const html = await this.fetchText(`${base}/users-addfav-id-210814.html`, {
      headers: this.wnacgHeaders(account, base)
    });
    return parseWnacgFavoriteFolders(html);
  }

  private async fetchKomiicQuery(account: Record<string, unknown> | null, body: Record<string, unknown>): Promise<Record<string, unknown>> {
    const payload = await this.fetchJson<Record<string, unknown>>("https://komiic.com/api/query", {
      method: "POST",
      headers: buildKomiicHeaders(account),
      body: JSON.stringify(body)
    });
    const firstError = text(object(list(payload.errors)[0]).message);
    if (firstError) {
      if (firstError.includes("token is expired") || firstError.includes("no token")) {
        throw new Error("LOGIN_REQUIRED");
      }
      throw new Error("SEARCH_FAILED");
    }
    return payload;
  }

  private async fetchKomiicFavoriteFolders(account: Record<string, unknown> | null, sourceItemId?: string): Promise<SourceFavoriteFolder[]> {
    const foldersPayload = await this.fetchKomiicQuery(account, {
      operationName: "myFolder",
      variables: {},
      query: "query myFolder { folders { id key name views comicCount dateCreated dateUpdated } }"
    });
    const comicId = sourceItemId ? parseVeneraSourceItemId("komiic", sourceItemId) : null;
    if (!comicId) {
      return parseKomiicFavoriteFolders(foldersPayload);
    }
    const containedPayload = await this.fetchKomiicQuery(account, {
      operationName: "comicInAccountFolders",
      variables: { comicId },
      query: "query comicInAccountFolders($comicId: ID!) { comicInAccountFolders(comicId: $comicId) }"
    });
    const containedFolderIds = list(object(containedPayload.data).comicInAccountFolders)
      .map((id) => text(id))
      .filter((id): id is string => Boolean(id));
    return parseKomiicFavoriteFolders(foldersPayload, containedFolderIds);
  }

  async listFavoriteFolders(input: DiscoverAdapterQuery): Promise<SourceFavoriteFolderResult> {
    const start = Date.now();
    if (input.module !== "comic") {
      return { source: this.source, healthy: false, latencyMs: Date.now() - start, folders: [], errorCode: "UNSUPPORTED_MODULE" };
    }
    if (this.source === "ehentai") {
      return this.listEhentaiFavoriteFolders(input, start);
    }
    if (this.source === "jm") {
      return this.listJmFavoriteFolders(input, start);
    }
    if (this.source === "komiic") {
      return this.listKomiicFavoriteFolders(input, start);
    }
    if (this.source === "wnacg") {
      return this.listWnacgFavoriteFolders(input, start);
    }
    return { source: this.source, healthy: false, latencyMs: Date.now() - start, folders: [], errorCode: "FAVORITE_FOLDERS_NOT_IMPLEMENTED" };
  }

  private async markCurrentFavoriteFolders(input: DiscoverAdapterQuery, folders: SourceFavoriteFolder[]): Promise<SourceFavoriteFolder[]> {
    const targetId = input.sourceItemId?.trim();
    if (!targetId || folders.length === 0) {
      return folders;
    }

    const containsById = new Set<string>();
    const pageSize = 30;
    const maxPages = 3;
    const scanFolders = folders.filter((folder) => {
      if (this.source === "ehentai" && folder.id === "-1") {
        return false;
      }
      return folder.itemCount !== 0;
    });

    for (const folder of scanFolders) {
      for (let page = 1; page <= maxPages; page += 1) {
        const result = await this.listFavorites({
          ...input,
          folderId: folder.id,
          page,
          pageSize
        }).catch(() => null);
        if (!result?.healthy) {
          break;
        }
        if (result.hits.some((hit) => sourceFavoriteIdsMatch(this.source, hit.sourceItemId, targetId))) {
          containsById.add(folder.id);
          break;
        }
        if (result.hits.length < pageSize) {
          break;
        }
      }
    }

    const matchedAny = containsById.size > 0;
    return folders.map((folder) => ({
      ...folder,
      ...(containsById.has(folder.id) || (this.source === "ehentai" && folder.id === "-1" && matchedAny)
        ? { containsCurrent: true }
        : {})
    }));
  }

  private async hasCopyMangaFavoriteMatch(
    input: { ownerUserId: string; module: ModuleType; sourceItemId: string },
    account: Record<string, unknown> | null,
    token: string
  ): Promise<boolean> {
    const pageSize = 30;
    const maxPages = 3;
    const bases = apiBaseCandidates(account, "https://api.copy2000.online", ["https://api.copy-manga.com"]);
    const headers = buildCopyMangaHeadersForAccount(account, token);
    for (let page = 1; page <= maxPages; page += 1) {
      const payload = await this.fetchFirstJson<Record<string, unknown>>(
        bases,
        (apiBase) =>
          `${apiBase}/api/v3/member/collect/comics?limit=${pageSize}&offset=${(page - 1) * pageSize}&free_type=1&ordering=-datetime_updated`,
        { headers }
      );
      const hits = parseCopyLike("copy-manga", list(object(payload.results).list));
      if (hits.some((hit) => sourceFavoriteIdsMatch(this.source, hit.sourceItemId, input.sourceItemId))) {
        return true;
      }
      if (hits.length < pageSize) {
        break;
      }
    }
    return false;
  }

  private async fetchIkmmhFavoriteTitle(sourceItemId: string, account: Record<string, unknown> | null): Promise<string> {
    const detailUrl = ikmmhDetailUrl(sourceItemId);
    if (!detailUrl) {
      return parseVeneraSourceItemId("ikmmh", sourceItemId);
    }
    const html = await this.fetchText(detailUrl, {
      headers: ikmmhWebHeaders(account)
    });
    const title =
      metaContent(html, "og:title") ||
      decodeHtml(stripTags(html.match(/<div[^>]+class=["'][^"']*\bbook-hero__detail\b[^"']*["'][\s\S]*?<div[^>]+class=["'][^"']*\btitle\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? ""));
    return (title.split("~")[0]?.trim() || title || parseVeneraSourceItemId("ikmmh", sourceItemId));
  }

  async mutateSourceFavorite(input: SourceFavoriteMutationInput): Promise<SourceFavoriteMutationResult> {
    const start = Date.now();
    if (input.module !== "comic") {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: input.action === "add",
        errorCode: "SOURCE_FAVORITE_MUTATION_NOT_SUPPORTED"
      };
    }
    if (this.source === "copy-manga" && (input.action === "add" || input.action === "remove")) {
      return this.mutateCopyMangaFavorite(input, start);
    }
    if (this.source === "baozi" && (input.action === "add" || input.action === "remove")) {
      return this.mutateBaoziFavorite(input, start);
    }
    if (this.source === "picacg" && (input.action === "add" || input.action === "remove")) {
      return this.mutatePicacgFavorite(input, start);
    }
    if (this.source === "ehentai" && (input.action === "add" || input.action === "remove")) {
      return this.mutateEhentaiFavorite(input, start);
    }
    if (this.source === "jm" && (input.action === "add" || input.action === "remove")) {
      return this.mutateJmFavorite(input, start);
    }
    if (this.source === "nhentai" && (input.action === "add" || input.action === "remove")) {
      return this.mutateNhentaiFavorite(input, start);
    }
    if (this.source === "ccc" && (input.action === "add" || input.action === "remove")) {
      return this.mutateCccFavorite(input, start);
    }
    if (this.source === "ikmmh" && (input.action === "add" || input.action === "remove")) {
      return this.mutateIkmmhFavorite(input, start);
    }
    if (this.source === "hot-manga" && (input.action === "add" || input.action === "remove")) {
      return this.mutateHotMangaFavorite(input, start);
    }
    if (this.source === "komiic" && (input.action === "add" || input.action === "remove")) {
      return this.mutateKomiicFavorite(input, start);
    }
    if (this.source === "wnacg" && (input.action === "add" || input.action === "remove")) {
      return this.mutateWnacgFavorite(input, start);
    }
    if (this.source === "zaimanhua" && (input.action === "add" || input.action === "remove")) {
      return this.mutateZaimanhuaFavorite(input, start);
    }
    return {
      source: this.source,
      healthy: false,
      latencyMs: Date.now() - start,
      sourceItemId: input.sourceItemId,
      favorited: input.action === "add",
      errorCode: "SOURCE_FAVORITE_MUTATION_NOT_SUPPORTED"
    };
  }

  async mutateSourceFavoriteFolder(input: SourceFavoriteFolderMutationInput): Promise<SourceFavoriteFolderMutationResult> {
    const start = Date.now();
    if (input.module !== "comic") {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        folderId: input.folderId ?? null,
        folderName: input.name ?? null,
        errorCode: "SOURCE_FAVORITE_FOLDER_MUTATION_NOT_SUPPORTED"
      };
    }
    if (this.source === "jm" && (input.action === "create" || input.action === "delete")) {
      return this.mutateJmFavoriteFolder(input, start);
    }
    if (this.source === "komiic" && (input.action === "create" || input.action === "delete")) {
      return this.mutateKomiicFavoriteFolder(input, start);
    }
    if (this.source === "wnacg" && (input.action === "create" || input.action === "delete")) {
      return this.mutateWnacgFavoriteFolder(input, start);
    }
    return {
      source: this.source,
      healthy: false,
      latencyMs: Date.now() - start,
      folderId: input.folderId ?? null,
      folderName: input.name ?? null,
      errorCode: "SOURCE_FAVORITE_FOLDER_MUTATION_NOT_SUPPORTED"
    };
  }

  private async listEhentaiFavoriteFolders(input: DiscoverAdapterQuery, start: number): Promise<SourceFavoriteFolderResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const cookie = accountCookieFromFields(account, ["ipb_member_id", "ipb_pass_hash", "igneous", "star"]);
      if (!cookie) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, folders: [], errorCode: "LOGIN_REQUIRED" };
      }
      const base = normalizeBaseUrl(accountString(account, "baseUrl") ?? accountString(account, "domain"), "https://e-hentai.org");
      const html = await this.fetchText(`${base}/favorites.php`, {
        headers: {
          cookie,
          referer: `${base}/`,
          "user-agent": DESKTOP_UA,
          accept: "text/html,application/xhtml+xml"
        }
      });
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        folders: await this.markCurrentFavoriteFolders(input, parseEhentaiFavoriteFolders(html))
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        folders: [],
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async listKomiicFavoriteFolders(input: DiscoverAdapterQuery, start: number): Promise<SourceFavoriteFolderResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      if (!accountToken(account)) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, folders: [], errorCode: "LOGIN_REQUIRED" };
      }
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        folders: await this.fetchKomiicFavoriteFolders(account, input.sourceItemId)
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        folders: [],
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async listEhentaiFavorites(input: DiscoverAdapterQuery, start: number): Promise<DiscoverAdapterResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const cookie = accountCookieFromFields(account, ["ipb_member_id", "ipb_pass_hash", "igneous", "star"]);
      if (!cookie) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "LOGIN_REQUIRED" };
      }
      const base = normalizeBaseUrl(accountString(account, "baseUrl") ?? accountString(account, "domain"), "https://e-hentai.org");
      const page = Math.max(1, input.page ?? 1);
      const pageParam = page > 1 ? `page=${page - 1}` : "";
      const folderId = input.folderId?.trim();
      const folderParam = folderId && folderId !== "-1" ? `favcat=${encodeURIComponent(folderId)}` : "";
      const query = [folderParam, pageParam].filter(Boolean).join("&");
      const url = `${base}/favorites.php${query ? `?${query}` : ""}`;
      const html = await this.fetchText(url, {
        headers: {
          cookie,
          referer: `${base}/favorites.php`,
          "user-agent": DESKTOP_UA,
          accept: "text/html,application/xhtml+xml"
        }
      });
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        hits: dedupeHits(parseEhentai(html, base)).slice(0, Math.max(1, Math.min(30, input.pageSize ?? 30)))
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async listJmFavoriteFolders(input: DiscoverAdapterQuery, start: number): Promise<SourceFavoriteFolderResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      if (!accountCookie(account)) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, folders: [], errorCode: "LOGIN_REQUIRED" };
      }
      const base = normalizeBaseUrl(accountString(account, "apiDomain") ?? accountString(account, "baseUrl"), "https://www.cdntwice.org");
      const payload = await this.fetchJmJsonWithAccount(account, `${base}/favorite`);
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        folders: await this.markCurrentFavoriteFolders(input, parseJmFavoriteFolders(payload))
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        folders: [],
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async listJmFavorites(input: DiscoverAdapterQuery, start: number): Promise<DiscoverAdapterResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      if (!accountCookie(account)) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "LOGIN_REQUIRED" };
      }
      const base = normalizeBaseUrl(accountString(account, "apiDomain") ?? accountString(account, "baseUrl"), "https://www.cdntwice.org");
      const imageBase = accountString(account, "imageBaseUrl") ?? "https://cdn-msp.jmapinodeudzn.net";
      const folderId = input.folderId?.trim() || "0";
      const page = Math.max(1, input.page ?? 1);
      const pageSize = Math.max(1, Math.min(30, input.pageSize ?? 30));
      const order = input.sort?.trim() || accountString(account, "favoriteOrder") || "";
      const payload = await this.fetchJmJsonWithAccount(
        account,
        `${base}/favorite?folder_id=${encodeURIComponent(folderId)}&page=${page}${order ? `&o=${encodeURIComponent(order)}` : ""}`
      );
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        hits: parseJm(list(payload.list), base, imageBase).slice(0, pageSize)
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async listNhentaiFavorites(input: DiscoverAdapterQuery, start: number): Promise<DiscoverAdapterResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const cookie = accountCookie(account);
      if (!cookie) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "LOGIN_REQUIRED" };
      }

      const page = Math.max(1, input.page ?? 1);
      const pageSize = Math.max(1, Math.min(30, input.pageSize ?? 30));
      const headers = {
        cookie,
        referer: "https://nhentai.net/",
        accept: "application/json, text/html;q=0.9,*/*;q=0.8",
        "x-requested-with": "XMLHttpRequest"
      };

      try {
        const payload = await this.fetchJson<Record<string, unknown>>(
          `https://nhentai.net/api/v2/favorites?page=${page}`,
          { headers }
        );
        return {
          source: this.source,
          healthy: true,
          latencyMs: Date.now() - start,
          hits: parseNhentai(list(payload.result)).slice(0, pageSize)
        };
      } catch (error) {
        if (error instanceof Error && error.message === "HTTP_401") {
          return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "LOGIN_REQUIRED" };
        }
      }

      const html = await this.fetchText(`https://nhentai.net/favorites?page=${page}`, {
        headers: {
          ...headers,
          accept: "text/html,application/xhtml+xml"
        }
      });
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        hits: parseNhentaiHtml(html, "https://nhentai.net").slice(0, pageSize)
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async listWnacgFavoriteFolders(input: DiscoverAdapterQuery, start: number): Promise<SourceFavoriteFolderResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const cookie = accountCookie(account);
      if (!cookie) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, folders: [], errorCode: "LOGIN_REQUIRED" };
      }
      const base = this.wnacgBase(account);
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        folders: await this.markCurrentFavoriteFolders(input, await this.fetchWnacgFavoriteFolders(account, base))
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        folders: [],
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async mutateCopyMangaFavorite(input: SourceFavoriteMutationInput, start: number): Promise<SourceFavoriteMutationResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const token = accountToken(account);
      if (!token) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "LOGIN_REQUIRED"
        };
      }

      const pathWord = parseCopySourceItemId(input.sourceItemId);
      if (!pathWord) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "SOURCE_FAVORITE_ITEM_REQUIRED"
        };
      }

      const bases = apiBaseCandidates(account, "https://api.copy2000.online", ["https://api.copy-manga.com"]);
      const headers = buildCopyMangaHeadersForAccount(account, token);
      const detail = await this.fetchFirstJson<Record<string, unknown>>(
        bases,
        (apiBase) => `${apiBase}/api/v3/comic2/${encodeURIComponent(pathWord)}?in_mainland=true&platform=3`,
        { headers }
      );
      const comicUuid = text(object(object(detail.results).comic).uuid);
      if (!comicUuid) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "SOURCE_FAVORITE_ITEM_REQUIRED"
        };
      }

      let lastStatus = 0;
      for (const base of bases) {
        const response = await this.fetchWithTimeout(`${base}/api/v3/member/collect/comic`, {
          method: "POST",
          headers: {
            ...headers,
            "content-type": "application/x-www-form-urlencoded;charset=utf-8"
          },
          body: new URLSearchParams({
            comic_id: comicUuid,
            is_collect: input.action === "add" ? "1" : "0",
            authorization: `Token ${token}`
          }).toString()
        });
        lastStatus = response.status;
        if (response.ok) {
          return {
            source: this.source,
            healthy: true,
            latencyMs: Date.now() - start,
            sourceItemId: input.sourceItemId,
            favorited: input.action === "add"
          };
        }
        if (response.status === 401 || response.status === 403) {
          return {
            source: this.source,
            healthy: false,
            latencyMs: Date.now() - start,
            sourceItemId: input.sourceItemId,
            favorited: input.action !== "add",
            errorCode: "LOGIN_REQUIRED"
          };
        }
      }
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: input.action !== "add",
        errorCode: lastStatus === 0 ? "SOURCE_FAVORITE_MUTATION_FAILED" : `HTTP_${lastStatus}`
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: input.action !== "add",
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async mutateHotMangaFavorite(input: SourceFavoriteMutationInput, start: number): Promise<SourceFavoriteMutationResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const token = accountToken(account);
      if (!token) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "LOGIN_REQUIRED"
        };
      }
      const pathWord = parseVeneraSourceItemId("hot-manga", input.sourceItemId);
      if (!pathWord) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "SOURCE_FAVORITE_ITEM_REQUIRED"
        };
      }
      const apiBase = hotMangaApiBase(account);
      const headers = buildHotMangaHeadersForAccount(account, token);
      const detail = await this.fetchJson<Record<string, unknown>>(
        `${apiBase}/api/v3/comic2/${encodeURIComponent(pathWord)}?in_mainland=true&platform=3`,
        { headers }
      );
      const comicUuid = text(object(object(detail.results).comic).uuid);
      if (!comicUuid) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "SOURCE_FAVORITE_ITEM_REQUIRED"
        };
      }
      const response = await this.fetchWithTimeout(`${apiBase}/api/v3/member/collect/comic`, {
        method: "POST",
        headers: {
          ...headers,
          "content-type": "application/x-www-form-urlencoded;charset=utf-8"
        },
        body: new URLSearchParams({
          comic_id: comicUuid,
          is_collect: input.action === "add" ? "1" : "0",
          authorization: `Token ${token}`
        }).toString()
      });
      if (response.ok) {
        return {
          source: this.source,
          healthy: true,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action === "add"
        };
      }
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: input.action !== "add",
        errorCode: response.status === 401 || response.status === 403 ? "LOGIN_REQUIRED" : `HTTP_${response.status}`
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: input.action !== "add",
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async mutateZaimanhuaFavorite(input: SourceFavoriteMutationInput, start: number): Promise<SourceFavoriteMutationResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const token = accountToken(account);
      if (!token) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "LOGIN_REQUIRED"
        };
      }
      const comicId = parseVeneraSourceItemId("zaimanhua", input.sourceItemId);
      if (!comicId) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "SOURCE_FAVORITE_ITEM_REQUIRED"
        };
      }
      const path = input.action === "add" ? "add" : "del";
      const response = await this.fetchWithTimeout(
        `https://v4api.zaimanhua.com/app/v1/comic/sub/${path}?comic_id=${encodeURIComponent(comicId)}`,
        { headers: buildZaimanhuaHeaders(account, token) }
      );
      const payload = await response.json().catch(() => ({})) as Record<string, unknown>;
      const changed = response.ok && Number(payload.errno ?? 0) === 0;
      return {
        source: this.source,
        healthy: changed,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: changed ? input.action === "add" : input.action !== "add",
        ...(changed
          ? {}
          : { errorCode: response.status === 401 || response.status === 403 ? "LOGIN_REQUIRED" : "SOURCE_FAVORITE_MUTATION_FAILED" })
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: input.action !== "add",
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async mutateCccFavorite(input: SourceFavoriteMutationInput, start: number): Promise<SourceFavoriteMutationResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const token = accountToken(account);
      if (!token) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "LOGIN_REQUIRED"
        };
      }
      const comicId = parseVeneraSourceItemId("ccc", input.sourceItemId);
      if (!comicId) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "SOURCE_FAVORITE_ITEM_REQUIRED"
        };
      }
      const response = await this.fetchWithTimeout(`https://api.creative-comic.tw/book/${encodeURIComponent(comicId)}/collect`, {
        method: "PUT",
        headers: {
          ...cccApiHeaders(account),
          "content-type": "application/json"
        },
        body: JSON.stringify({ is_collected: input.action === "add" })
      });
      const body = await response.json().catch(() => ({})) as Record<string, unknown>;
      const changed = response.ok && text(body.message) === "ok";
      return {
        source: this.source,
        healthy: changed,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: changed ? input.action === "add" : input.action !== "add",
        ...(changed
          ? {}
          : { errorCode: response.status === 401 || response.status === 403 ? "LOGIN_REQUIRED" : "SOURCE_FAVORITE_MUTATION_FAILED" })
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: input.action !== "add",
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async mutateIkmmhFavorite(input: SourceFavoriteMutationInput, start: number): Promise<SourceFavoriteMutationResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const cookie = accountCookie(account);
      if (!cookie) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "LOGIN_REQUIRED"
        };
      }
      const comicId = ikmmhComicIdFromSourceItemId(input.sourceItemId);
      if (!comicId) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "SOURCE_FAVORITE_ITEM_REQUIRED"
        };
      }
      const headers = ikmmhJsonHeaders(account);
      const body = input.action === "add"
        ? new URLSearchParams({
            articleid: comicId,
            articlename: await this.fetchIkmmhFavoriteTitle(input.sourceItemId, account)
          }).toString()
        : new URLSearchParams({ articleid: comicId }).toString();
      const response = await this.fetchWithTimeout(
        `https://www.ikmmh.com/api/user/bookcase/${input.action === "add" ? "add" : "del"}`,
        {
          method: "POST",
          headers,
          body
        }
      );
      const payload = await response.json().catch(() => ({})) as Record<string, unknown>;
      const changed = response.ok && text(payload.code) === "0";
      return {
        source: this.source,
        healthy: changed,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: changed ? input.action === "add" : input.action !== "add",
        ...(changed
          ? {}
          : { errorCode: response.status === 401 || response.status === 403 ? "LOGIN_REQUIRED" : "SOURCE_FAVORITE_MUTATION_FAILED" })
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: input.action !== "add",
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async mutateKomiicFavorite(input: SourceFavoriteMutationInput, start: number): Promise<SourceFavoriteMutationResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      if (!accountToken(account)) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "LOGIN_REQUIRED"
        };
      }
      const comicId = parseVeneraSourceItemId("komiic", input.sourceItemId);
      if (!comicId) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "SOURCE_FAVORITE_ITEM_REQUIRED"
        };
      }
      let folderId = input.folderId?.trim();
      if (!folderId) {
        const folders = await this.fetchKomiicFavoriteFolders(account);
        folderId = folders[0]?.id;
      }
      if (!folderId) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "SOURCE_FAVORITE_FOLDER_REQUIRED"
        };
      }
      const operationName = input.action === "add" ? "addComicToFolder" : "removeComicToFolder";
      await this.fetchKomiicQuery(account, {
        operationName,
        variables: { comicId, folderId },
        query: input.action === "add"
          ? "mutation addComicToFolder($comicId: ID!, $folderId: ID!) { addComicToFolder(comicId: $comicId, folderId: $folderId) }"
          : "mutation removeComicToFolder($comicId: ID!, $folderId: ID!) { removeComicToFolder(comicId: $comicId, folderId: $folderId) }"
      });
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: input.action === "add"
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: input.action !== "add",
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async mutateWnacgFavorite(input: SourceFavoriteMutationInput, start: number): Promise<SourceFavoriteMutationResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const cookie = accountCookie(account);
      if (!cookie) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "LOGIN_REQUIRED"
        };
      }
      const comicId = parseWnacgSourceItemId(input.sourceItemId);
      if (!comicId) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "SOURCE_FAVORITE_ITEM_REQUIRED"
        };
      }
      const base = this.wnacgBase(account);
      const folderId = await this.resolveWnacgFavoriteFolderId(account, base, input.folderId);
      if (!folderId) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "SOURCE_FAVORITE_FOLDER_REQUIRED"
        };
      }

      const response = input.action === "add"
        ? await this.fetchWithTimeout(`${base}/users-save_fav-id-${encodeURIComponent(comicId)}.html`, {
            method: "POST",
            headers: {
              ...this.wnacgHeaders(account, base),
              "content-type": "application/x-www-form-urlencoded;charset=utf-8"
            },
            body: new URLSearchParams({ favc_id: folderId }).toString()
          })
        : await this.fetchWithTimeout(
            `${base}/users-fav_del-id-${encodeURIComponent(await this.findWnacgFavoriteId(account, base, folderId, input.sourceItemId))}.html?ajax=true&_t=${Date.now()}`,
            { headers: this.wnacgHeaders(account, base) }
          );
      return {
        source: this.source,
        healthy: response.ok,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: response.ok ? input.action === "add" : input.action !== "add",
        ...(response.ok
          ? {}
          : { errorCode: response.status === 401 || response.status === 403 ? "LOGIN_REQUIRED" : `HTTP_${response.status}` })
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: input.action !== "add",
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async resolveWnacgFavoriteFolderId(account: Record<string, unknown> | null, base: string, folderId: string | undefined): Promise<string | null> {
    const explicit = folderId?.trim();
    if (explicit) {
      return explicit;
    }
    const folders = await this.fetchWnacgFavoriteFolders(account, base);
    return folders[0]?.id ?? null;
  }

  private async findWnacgFavoriteId(account: Record<string, unknown> | null, base: string, folderId: string, sourceItemId: string): Promise<string> {
    const pageSize = 30;
    const maxPages = 3;
    for (let page = 1; page <= maxPages; page += 1) {
      const html = await this.fetchText(`${base}/users-users_fav-page-${page}-c-${encodeURIComponent(folderId)}.html.html`, {
        headers: this.wnacgHeaders(account, base)
      });
      const hits = parseWnacgFavorites(html, base).slice(0, pageSize);
      const match = hits.find((hit) => sourceFavoriteIdsMatch("wnacg", hit.sourceItemId, sourceItemId));
      const favoriteId = text(match?.meta?.favoriteId);
      if (favoriteId) {
        return favoriteId;
      }
      if (hits.length < pageSize) {
        break;
      }
    }
    throw new Error("SOURCE_FAVORITE_ITEM_REQUIRED");
  }

  private async mutateWnacgFavoriteFolder(input: SourceFavoriteFolderMutationInput, start: number): Promise<SourceFavoriteFolderMutationResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const cookie = accountCookie(account);
      if (!cookie) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          folderId: input.folderId ?? null,
          folderName: input.name ?? null,
          errorCode: "LOGIN_REQUIRED"
        };
      }
      const base = this.wnacgBase(account);
      if (input.action === "create") {
        const name = input.name?.trim();
        if (!name) {
          return {
            source: this.source,
            healthy: false,
            latencyMs: Date.now() - start,
            folderId: null,
            folderName: null,
            errorCode: "SOURCE_FAVORITE_FOLDER_REQUIRED"
          };
        }
        const response = await this.fetchWithTimeout(`${base}/users-favc_save-id.html`, {
          method: "POST",
          headers: {
            ...this.wnacgHeaders(account, base),
            "content-type": "application/x-www-form-urlencoded;charset=utf-8"
          },
          body: new URLSearchParams({ favc_name: name }).toString()
        });
        return {
          source: this.source,
          healthy: response.ok,
          latencyMs: Date.now() - start,
          folderId: null,
          folderName: name,
          ...(response.ok ? {} : { errorCode: response.status === 401 || response.status === 403 ? "LOGIN_REQUIRED" : `HTTP_${response.status}` })
        };
      }
      const folderId = input.folderId?.trim();
      if (!folderId) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          folderId: null,
          folderName: input.name ?? null,
          errorCode: "SOURCE_FAVORITE_FOLDER_REQUIRED"
        };
      }
      const response = await this.fetchWithTimeout(`${base}/users-favclass_del-id-${encodeURIComponent(folderId)}.html?ajax=true&_t=${Date.now()}`, {
        headers: this.wnacgHeaders(account, base)
      });
      return {
        source: this.source,
        healthy: response.ok,
        latencyMs: Date.now() - start,
        folderId,
        folderName: input.name ?? null,
        ...(response.ok ? {} : { errorCode: response.status === 401 || response.status === 403 ? "LOGIN_REQUIRED" : `HTTP_${response.status}` })
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        folderId: input.folderId ?? null,
        folderName: input.name ?? null,
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async mutateBaoziFavorite(input: SourceFavoriteMutationInput, start: number): Promise<SourceFavoriteMutationResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const cookie = accountCookie(account);
      if (!cookie) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "LOGIN_REQUIRED"
        };
      }
      const comicId = parseBaoziSourceItemId(input.sourceItemId);
      if (!comicId) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "SOURCE_FAVORITE_ITEM_REQUIRED"
        };
      }
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://cn.baozimh.com");
      const operation = input.action === "add" ? "set_bookmark" : "del_bookmark";
      const chapterSlot = input.action === "add" ? "&chapter_slot=0" : "";
      const response = await this.fetchWithTimeout(
        `${base}/user/operation_v2?op=${operation}&comic_id=${encodeURIComponent(comicId)}${chapterSlot}`,
        {
          method: "POST",
          headers: {
            cookie,
            referer: `${base}/comic/${encodeURIComponent(comicId)}`,
            "user-agent": DESKTOP_UA
          }
        }
      );
      return {
        source: this.source,
        healthy: response.ok,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: response.ok ? input.action === "add" : input.action !== "add",
        ...(response.ok
          ? {}
          : { errorCode: response.status === 401 || response.status === 403 ? "LOGIN_REQUIRED" : `HTTP_${response.status}` })
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: input.action !== "add",
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async mutateJmFavorite(input: SourceFavoriteMutationInput, start: number): Promise<SourceFavoriteMutationResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      if (!accountCookie(account)) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "LOGIN_REQUIRED"
        };
      }
      const comicId = parseVeneraSourceItemId("jm", input.sourceItemId);
      if (!comicId) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "SOURCE_FAVORITE_ITEM_REQUIRED"
        };
      }
      const base = normalizeBaseUrl(accountString(account, "apiDomain") ?? accountString(account, "baseUrl"), "https://www.cdntwice.org");
      const time = Math.floor(Date.now() / 1000).toString();
      const headers = {
        ...buildJmHeaders(time),
        cookie: accountCookie(account) ?? "",
        "content-type": "application/x-www-form-urlencoded"
      };
      const configuredFolder = accountString(account, "defaultFavoriteFolderId") ?? accountString(account, "favoriteFolderId");
      const folderId = input.folderId || configuredFolder || "0";
      if (input.action === "add" && input.folderId?.trim()) {
        const folders = await this.listJmFavoriteFolders({ ownerUserId: input.ownerUserId, module: input.module, sourceItemId: input.sourceItemId }, start).catch(() => null);
        const alreadyFavorited = Boolean(folders?.healthy && folders.folders.some((folder) => folder.containsCurrent));
        if (alreadyFavorited) {
          return this.moveJmFavoriteToFolder(base, headers, folderId, comicId, input.sourceItemId, start);
        }
      }
      const response = await this.fetchWithTimeout(`${base}/favorite`, {
        method: "POST",
        headers,
        body: `aid=${encodeURIComponent(comicId)}`
      });
      if (response.ok && input.action === "add") {
        return this.moveJmFavoriteToFolder(base, headers, folderId, comicId, input.sourceItemId, start);
      }
      return {
        source: this.source,
        healthy: response.ok,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: response.ok ? input.action === "add" : input.action !== "add",
        ...(response.ok
          ? {}
          : { errorCode: response.status === 401 || response.status === 403 ? "LOGIN_REQUIRED" : "SOURCE_FAVORITE_MUTATION_FAILED" })
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: input.action !== "add",
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async moveJmFavoriteToFolder(
    base: string,
    headers: Record<string, string>,
    folderId: string,
    comicId: string,
    sourceItemId: string,
    start: number
  ): Promise<SourceFavoriteMutationResult> {
    const moveResponse = await this.fetchWithTimeout(`${base}/favorite_folder`, {
      method: "POST",
      headers,
      body: new URLSearchParams({
        type: "move",
        folder_id: folderId,
        aid: comicId
      }).toString()
    });
    return {
      source: this.source,
      healthy: moveResponse.ok,
      latencyMs: Date.now() - start,
      sourceItemId,
      favorited: moveResponse.ok,
      ...(moveResponse.ok
        ? {}
        : { errorCode: moveResponse.status === 401 || moveResponse.status === 403 ? "LOGIN_REQUIRED" : "SOURCE_FAVORITE_MUTATION_FAILED" })
    };
  }

  private async mutateJmFavoriteFolder(input: SourceFavoriteFolderMutationInput, start: number): Promise<SourceFavoriteFolderMutationResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const cookie = accountCookie(account);
      if (!cookie) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          folderId: input.folderId ?? null,
          folderName: input.name ?? null,
          errorCode: "LOGIN_REQUIRED"
        };
      }
      const base = normalizeBaseUrl(accountString(account, "apiDomain") ?? accountString(account, "baseUrl"), "https://www.cdntwice.org");
      const time = Math.floor(Date.now() / 1000).toString();
      const headers = {
        ...buildJmHeaders(time),
        cookie,
        "content-type": "application/x-www-form-urlencoded"
      };
      const folderName = input.name?.trim();
      const folderId = input.folderId?.trim();
      if (input.action === "create") {
        if (!folderName) {
          return {
            source: this.source,
            healthy: false,
            latencyMs: Date.now() - start,
            folderId: null,
            folderName: null,
            errorCode: "SOURCE_FAVORITE_FOLDER_NAME_REQUIRED"
          };
        }
        const response = await this.fetchWithTimeout(`${base}/favorite_folder`, {
          method: "POST",
          headers,
          body: new URLSearchParams({
            type: "add",
            folder_name: folderName
          }).toString()
        });
        return {
          source: this.source,
          healthy: response.ok,
          latencyMs: Date.now() - start,
          folderId: null,
          folderName,
          ...(response.ok
            ? {}
            : { errorCode: response.status === 401 || response.status === 403 ? "LOGIN_REQUIRED" : "SOURCE_FAVORITE_FOLDER_MUTATION_FAILED" })
        };
      }
      if (!folderId || folderId === "0") {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          folderId: folderId ?? null,
          folderName: null,
          errorCode: "SOURCE_FAVORITE_FOLDER_REQUIRED"
        };
      }
      const response = await this.fetchWithTimeout(`${base}/favorite_folder`, {
        method: "POST",
        headers,
        body: new URLSearchParams({
          type: "del",
          folder_id: folderId
        }).toString()
      });
      return {
        source: this.source,
        healthy: response.ok,
        latencyMs: Date.now() - start,
        folderId,
        folderName: null,
        ...(response.ok
          ? {}
          : { errorCode: response.status === 401 || response.status === 403 ? "LOGIN_REQUIRED" : "SOURCE_FAVORITE_FOLDER_MUTATION_FAILED" })
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        folderId: input.folderId ?? null,
        folderName: input.name ?? null,
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async mutateKomiicFavoriteFolder(input: SourceFavoriteFolderMutationInput, start: number): Promise<SourceFavoriteFolderMutationResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      if (!accountToken(account)) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          folderId: input.folderId ?? null,
          folderName: input.name ?? null,
          errorCode: "LOGIN_REQUIRED"
        };
      }
      const folderName = input.name?.trim();
      const folderId = input.folderId?.trim();
      if (input.action === "create") {
        if (!folderName) {
          return {
            source: this.source,
            healthy: false,
            latencyMs: Date.now() - start,
            folderId: null,
            folderName: null,
            errorCode: "SOURCE_FAVORITE_FOLDER_NAME_REQUIRED"
          };
        }
        await this.fetchKomiicQuery(account, {
          operationName: "createFolder",
          variables: { name: folderName },
          query: "mutation createFolder($name: String!) { createFolder(name: $name) { id key name comicCount dateCreated dateUpdated } }"
        });
        return {
          source: this.source,
          healthy: true,
          latencyMs: Date.now() - start,
          folderId: null,
          folderName
        };
      }
      if (!folderId) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          folderId: null,
          folderName: null,
          errorCode: "SOURCE_FAVORITE_FOLDER_REQUIRED"
        };
      }
      await this.fetchKomiicQuery(account, {
        operationName: "removeFolder",
        variables: { folderId },
        query: "mutation removeFolder($folderId: ID!) { removeFolder(folderId: $folderId) }"
      });
      return {
        source: this.source,
        healthy: true,
        latencyMs: Date.now() - start,
        folderId,
        folderName: null
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        folderId: input.folderId ?? null,
        folderName: input.name ?? null,
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async mutateEhentaiFavorite(input: SourceFavoriteMutationInput, start: number): Promise<SourceFavoriteMutationResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const cookie = accountCookieFromFields(account, ["ipb_member_id", "ipb_pass_hash", "igneous", "star"]);
      if (!cookie) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "LOGIN_REQUIRED"
        };
      }
      const gallery = parseEhentaiGalleryIdentity(input.sourceItemId);
      if (!gallery) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "SOURCE_FAVORITE_ITEM_REQUIRED"
        };
      }
      const base = normalizeBaseUrl(accountString(account, "baseUrl") ?? accountString(account, "domain"), "https://e-hentai.org");
      const configuredFolder = accountString(account, "defaultFavoriteFolderId") ?? accountString(account, "favoriteFolderId");
      const folderId = input.folderId && input.folderId !== "-1" ? input.folderId : (configuredFolder && configuredFolder !== "-1" ? configuredFolder : "0");
      const response = await this.fetchWithTimeout(
        `${base}/gallerypopups.php?gid=${encodeURIComponent(gallery.gid)}&t=${encodeURIComponent(gallery.token)}&act=addfav`,
        {
          method: "POST",
          headers: {
            cookie,
            "content-type": "application/x-www-form-urlencoded",
            referer: gallery.url,
            "user-agent": DESKTOP_UA,
            accept: "text/html,application/xhtml+xml"
          },
          body: input.action === "add"
            ? new URLSearchParams({
                favcat: folderId,
                favnote: "",
                apply: "Add to Favorites",
                update: "1"
              }).toString()
            : "favcat=favdel&favnote=&apply=Apply+Changes&update=1"
        }
      );
      const body = await response.text();
      const changed = response.ok && body.trimStart().startsWith("<");
      return {
        source: this.source,
        healthy: changed,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: changed ? input.action === "add" : input.action !== "add",
        ...(changed
          ? {}
          : { errorCode: response.status === 401 || response.status === 403 ? "LOGIN_REQUIRED" : "SOURCE_FAVORITE_MUTATION_FAILED" })
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: input.action !== "add",
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async mutatePicacgFavorite(input: SourceFavoriteMutationInput, start: number): Promise<SourceFavoriteMutationResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const token = accountToken(account);
      if (!token) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "LOGIN_REQUIRED"
        };
      }
      const comicId = parseVeneraSourceItemId("picacg", input.sourceItemId);
      if (!comicId) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action !== "add",
          errorCode: "SOURCE_FAVORITE_ITEM_REQUIRED"
        };
      }
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://picaapi.picacomic.com");
      const host = new URL(base).host;
      const path = `comics/${encodeURIComponent(comicId)}/favourite`;
      const response = await this.fetchWithTimeout(`${base}/${path}`, {
        method: "POST",
        headers: buildPicacgHeaders({ method: "POST", path, token, host }),
        body: "{}"
      });
      return {
        source: this.source,
        healthy: response.ok,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: response.ok ? input.action === "add" : input.action !== "add",
        ...(response.ok
          ? {}
          : { errorCode: response.status === 401 || response.status === 403 ? "LOGIN_REQUIRED" : `HTTP_${response.status}` })
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: input.action !== "add",
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async mutateNhentaiFavorite(input: SourceFavoriteMutationInput, start: number): Promise<SourceFavoriteMutationResult> {
    try {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const cookie = accountCookie(account);
      if (!cookie) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: true,
          errorCode: "LOGIN_REQUIRED"
        };
      }

      const comicId = normalizeNhentaiId(input.sourceItemId);
      if (!comicId || !/^\d+$/.test(comicId)) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: true,
          errorCode: "SOURCE_FAVORITE_ITEM_REQUIRED"
        };
      }

      const headers = {
        cookie,
        referer: "https://nhentai.net/",
        "x-requested-with": "XMLHttpRequest"
      };
      const v2Response = await this.fetchWithTimeout(`https://nhentai.net/api/v2/galleries/${comicId}/favorite`, {
        method: input.action === "add" ? "POST" : "DELETE",
        headers
      });
      if (v2Response.ok) {
        return {
          source: this.source,
          healthy: true,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: input.action === "add"
        };
      }
      if (v2Response.status === 401 || v2Response.status === 403) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: true,
          errorCode: "LOGIN_REQUIRED"
        };
      }

      const html = await this.fetchText(`https://nhentai.net/g/${comicId}/`, {
        headers: {
          cookie,
          referer: "https://nhentai.net/",
          accept: "text/html,application/xhtml+xml"
        }
      });
      const csrfToken = parseNhentaiCsrfToken(html);
      if (!csrfToken) {
        return {
          source: this.source,
          healthy: false,
          latencyMs: Date.now() - start,
          sourceItemId: input.sourceItemId,
          favorited: true,
          errorCode: "SOURCE_FAVORITE_MUTATION_FAILED"
        };
      }

      const legacyAction = input.action === "add" ? "favorite" : "unfavorite";
      const legacyResponse = await this.fetchWithTimeout(`https://nhentai.net/api/gallery/${comicId}/${legacyAction}`, {
        method: "POST",
        headers: {
          cookie,
          referer: `https://nhentai.net/g/${comicId}/`,
          "x-csrftoken": csrfToken,
          "x-requested-with": "XMLHttpRequest"
        }
      });
      return {
        source: this.source,
        healthy: legacyResponse.ok,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: legacyResponse.ok ? input.action === "add" : input.action !== "add",
        ...(legacyResponse.ok
          ? {}
          : { errorCode: legacyResponse.status === 401 || legacyResponse.status === 403 ? "LOGIN_REQUIRED" : "SOURCE_FAVORITE_MUTATION_FAILED" })
      };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        sourceItemId: input.sourceItemId,
        favorited: true,
        errorCode: codeForAccountSourceError(error)
      };
    }
  }

  private async fetchCopyMangaBrowseProgressByPath(
    account: Record<string, unknown> | null,
    token: string,
    favorites: DiscoverHit[]
  ): Promise<Map<string, Record<string, unknown>>> {
    const needed = new Set(
      favorites
        .map((hit) => (typeof hit.meta?.pathWord === "string" ? hit.meta.pathWord : null))
        .filter((pathWord): pathWord is string => Boolean(pathWord))
    );
    const progressByPath = new Map<string, Record<string, unknown>>();
    if (needed.size === 0) {
      return progressByPath;
    }

    const pageSize = 100;
    const maxPages = 5;
    const bases = apiBaseCandidates(account, "https://api.copy2000.online", ["https://api.copy-manga.com"]);
    const headers = buildCopyMangaHeadersForAccount(account, token);
    for (let page = 1; page <= maxPages && progressByPath.size < needed.size; page += 1) {
      const offset = (page - 1) * pageSize;
      const payload = await this.fetchFirstJson<Record<string, unknown>>(
        bases,
        (apiBase) => `${apiBase}/api/v3/member/browse/comics?limit=${pageSize}&offset=${offset}&platform=3`,
        { headers }
      );
      const rows = list(object(payload.results).list);
      if (rows.length === 0) {
        break;
      }
      for (const rawRow of rows) {
        const raw = object(rawRow);
        const comic = object(object(raw).comic ?? raw);
        const pathWord = text(comic.path_word ?? comic.pathWord);
        if (!pathWord || !needed.has(pathWord) || progressByPath.has(pathWord)) {
          continue;
        }
        const progress = readCopyLikeSourceProgress("copy-manga", raw, comic);
        if (progress) {
          progressByPath.set(pathWord, progress);
        }
      }
      if (rows.length < pageSize) {
        break;
      }
    }
    return progressByPath;
  }

  private async fetchKomiicChapters(account: Record<string, unknown> | null, comicId: string): Promise<unknown[]> {
    const payload = await this.fetchJson<Record<string, unknown>>("https://komiic.com/api/query", {
      method: "POST",
      headers: buildKomiicHeaders(account),
      body: JSON.stringify({
        operationName: "chaptersByComicId",
        variables: { comicId },
        query:
          "query chapterByComicId($comicId: ID!) { chaptersByComicId(comicId: $comicId) { id serial type dateCreated dateUpdated size } }"
      })
    });
    return list(object(payload.data).chaptersByComicId);
  }

  private async fetchHappyChapters(comicId: string): Promise<unknown[]> {
    const firstPayload = await this.fetchJson<Record<string, unknown>>(
      `https://m.happymh.com/v2.0/apis/manga/chapterByPage?code=${encodeURIComponent(comicId)}&page=1&lang=cn&order=asc`
    );
    const firstData = object(firstPayload.data);
    const chapters = [...list(firstData.items)];
    const total = typeof firstData.total === "number" && Number.isFinite(firstData.total)
      ? firstData.total
      : chapters.length;
    const pageSize = Math.max(1, chapters.length);
    const totalPages = Math.min(50, Math.ceil(total / pageSize));
    for (let page = 2; page <= totalPages; page += 1) {
      const payload = await this.fetchJson<Record<string, unknown>>(
        `https://m.happymh.com/v2.0/apis/manga/chapterByPage?code=${encodeURIComponent(comicId)}&page=${page}&lang=cn&order=asc`
      );
      chapters.push(...list(object(payload.data).items));
    }
    return chapters;
  }

  async getBySourceItemId(input: { ownerUserId: string; module: ModuleType; sourceItemId: string }): Promise<DiscoverHit | null> {
    if (input.module !== "comic") {
      return null;
    }
    if (this.source === "baozi") {
      const slug = parseBaoziSourceItemId(input.sourceItemId);
      if (!slug) {
        return null;
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://cn.baozimh.com");
      const html = await this.fetchText(`${base}/comic/${encodeURIComponent(slug)}`, {
        headers: { referer: `${base}/`, "user-agent": DESKTOP_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseBaoziDetail(html, base, slug);
    }
    if (this.source === "nhentai") {
      const comicId = normalizeNhentaiId(input.sourceItemId);
      if (!comicId) {
        return null;
      }
      const payload = await this.fetchJson<Record<string, unknown>>(`https://nhentai.net/api/gallery/${encodeURIComponent(comicId)}`, {
        headers: { referer: `https://nhentai.net/g/${encodeURIComponent(comicId)}/`, accept: "application/json" }
      });
      return parseNhentaiDetail(payload);
    }
    if (this.source === "hitomi") {
      const id = parseHitomiSourceItemId(input.sourceItemId);
      if (!id) {
        return null;
      }
      const script = await this.fetchText(`https://ltn.gold-usergeneratedcontent.net/galleries/${encodeURIComponent(id)}.js`, {
        headers: { referer: "https://hitomi.la/", "user-agent": DESKTOP_UA, accept: "application/javascript,text/javascript,*/*" }
      });
      return parseHitomiDetailPayload(parseHitomiGalleryPayload(script), id);
    }
    if (this.source === "ykmh") {
      const id = parseYkmhSourceItemId(input.sourceItemId);
      if (!id) {
        return null;
      }
      const html = await this.fetchText(ykmhMobileComicUrl(id), {
        headers: { "user-agent": MOBILE_UA, referer: "https://m.ykmh.net/", accept: "text/html,application/xhtml+xml" }
      });
      return parseYkmhDetail(html, id);
    }
    if (this.source === "zaimanhua") {
      const id = parseVeneraSourceItemId("zaimanhua", input.sourceItemId);
      if (!id) {
        return null;
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const token = accountToken(account);
      const payload = await this.fetchJson<Record<string, unknown>>(
        `https://v4api.zaimanhua.com/app/v1/comic/detail/${encodeURIComponent(id)}?channel=android`,
        { headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), "user-agent": MOBILE_UA } }
      );
      return parseZaimanhuaDetailPayload(payload, id);
    }
    if (this.source === "jcomic") {
      const id = parseVeneraSourceItemId("jcomic", input.sourceItemId);
      if (!id) {
        return null;
      }
      const base = "https://jcomic.net";
      const html = await this.fetchText(`${base}/eps/${encodeURIComponent(id)}`, {
        headers: { referer: `${base}/`, "user-agent": DESKTOP_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseJcomicDetail(html, base, id);
    }
    if (this.source === "mxs") {
      const id = parseVeneraSourceItemId("mxs", input.sourceItemId);
      if (!id) {
        return null;
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://www.mxs.co");
      const html = await this.fetchText(`${base}/book/${encodeURIComponent(id)}`, {
        headers: { referer: `${base}/`, "user-agent": DESKTOP_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseMxsDetail(html, base, id);
    }
    if (this.source === "goda") {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = godaBase(account);
      const detailUrl = godaDetailUrl(base, input.sourceItemId);
      if (!detailUrl) {
        return null;
      }
      const html = await this.fetchText(detailUrl, {
        headers: { referer: `${base}/`, "user-agent": MOBILE_UA, accept: "text/html,application/xhtml+xml" }
      });
      const mangaId = parseGodaMangaId(html);
      const chapters = mangaId
        ? parseGodaChapters(
            await this.fetchJson<Record<string, unknown>>(godaChapterListUrl(godaApiBase(account), mangaId), {
              headers: { referer: detailUrl, "user-agent": MOBILE_UA, accept: "application/json" }
            }),
            mangaId,
            detailUrl
          )
        : [];
      return parseGodaDetail(html, base, input.sourceItemId, chapters);
    }
    if (this.source === "mh18") {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = mh18Base(account);
      const detailUrl = mh18DetailUrl(base, input.sourceItemId);
      if (!detailUrl) {
        return null;
      }
      const html = await this.fetchText(detailUrl, {
        headers: { referer: `${base}/`, "user-agent": MOBILE_UA, accept: "text/html,application/xhtml+xml" }
      });
      const mangaId = parseGodaMangaId(html);
      const chapters = mangaId
        ? parseMh18Chapters(
            await this.fetchText(mh18ChapterListUrl(base, mangaId), {
              headers: { referer: detailUrl, "user-agent": MOBILE_UA, accept: "text/html,application/xhtml+xml" }
            }),
            base
          )
        : [];
      return parseMh18Detail(html, base, input.sourceItemId, chapters);
    }
    if (this.source === "mh1234") {
      const id = parseVeneraSourceItemId("mh1234", input.sourceItemId);
      if (!id) {
        return null;
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://www.mh1234.com");
      const html = await this.fetchText(`${base}/comic/${encodeURIComponent(id)}.html`, {
        headers: { referer: `${base}/`, "user-agent": DESKTOP_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseMh1234Detail(html, base, id);
    }
    if (this.source === "hcomic") {
      const identity = parseHcomicIdentity(input.sourceItemId);
      if (!identity) {
        return null;
      }
      const url = hcomicDetailUrl(identity);
      const html = await this.fetchText(url, {
        headers: { referer: "https://h-comic.com/", "user-agent": DESKTOP_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseHcomicComic(object(extractHcomicData(html).comic));
    }
    if (this.source === "happy") {
      const id = parseVeneraSourceItemId("happy", input.sourceItemId);
      if (!id) {
        return null;
      }
      const html = await this.fetchText(`https://m.happymh.com/manga/${encodeURIComponent(id)}`, {
        headers: { referer: "https://m.happymh.com/", "user-agent": MOBILE_UA, accept: "text/html,application/xhtml+xml" }
      });
      const chapters = parseHappyChapters(await this.fetchHappyChapters(id), id);
      return parseHappyDetail(html, id, chapters);
    }
    if (this.source === "manhuaren") {
      const url = manhuaRenDetailUrl(input.sourceItemId);
      if (!url) {
        return null;
      }
      const html = await this.fetchText(url, {
        headers: { referer: "https://www.manhuaren.com/", "user-agent": MOBILE_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseManhuaRenDetail(html, url);
    }
    if (this.source === "ehentai") {
      const raw = parseVeneraSourceItemId("ehentai", input.sourceItemId);
      const url = decodeURIComponent(raw);
      if (!/^https:\/\/e-hentai\.org\/g\//i.test(url)) {
        return null;
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const html = await this.fetchText(url, {
        headers: {
          ...(accountCookie(account) ? { cookie: accountCookie(account) ?? "" } : {}),
          referer: "https://e-hentai.org/",
          "user-agent": DESKTOP_UA,
          accept: "text/html,application/xhtml+xml"
        }
      });
      const title =
        decodeHtml(stripTags(html.match(/<h1[^>]+id=["']gn["'][^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "")) ||
        decodeHtml(stripTags(html.match(/<h1[^>]+id=["']gj["'][^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? ""));
      return makeHit("ehentai", {
        id: url,
        title,
        subtitle: decodeHtml(stripTags(html.match(/<div[^>]+id=["']gdn["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "")),
        cover: html.match(/<div[^>]+id=["']gd1["'][\s\S]*?<img[^>]+src=["']([^"']+)["']/i)?.[1],
        summary: decodeHtml(stripTags(html.match(/<div[^>]+id=["']gd5["'][^>]*>([\s\S]*?)<\/div>/i)?.[1] ?? "")),
        tags: uniqueText([...html.matchAll(/<div[^>]+class=["']gt[^"']*["'][^>]*>([\s\S]*?)<\/div>/gi)].map((tag) => decodeHtml(stripTags(tag[1]))), 16),
        sourceUrl: url,
        meta: { sourceUrl: url }
      });
    }
    if (this.source === "komiic") {
      const comicId = parseVeneraSourceItemId("komiic", input.sourceItemId);
      if (!comicId) {
        return null;
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const headers = buildKomiicHeaders(account);
      const detail = await this.fetchJson<Record<string, unknown>>("https://komiic.com/api/query", {
        method: "POST",
        headers,
        body: JSON.stringify({
          operationName: "comicByIds",
          variables: { comicIds: [comicId] },
          query:
            "query comicByIds($comicIds: [ID]!) { comicByIds(comicIds: $comicIds) { id title status year imageUrl authors { id name } categories { id name } dateUpdated monthViews views favoriteCount lastBookUpdate lastChapterUpdate } }"
        })
      });
      const hit = parseKomiicComics(list(object(detail.data).comicByIds))[0] ?? null;
      if (!hit) {
        return null;
      }
      const chapters = await this.fetchKomiicChapters(account, comicId);
      return {
        ...hit,
        meta: {
          ...(hit.meta ?? {}),
          chapterCount: chapters.length
        }
      };
    }
    if (this.source === "jm") {
      const id = parseVeneraSourceItemId("jm", input.sourceItemId);
      if (!id) {
        return null;
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = normalizeBaseUrl(accountString(account, "apiDomain") ?? accountString(account, "baseUrl"), "https://www.cdntwice.org");
      const imageBase = accountString(account, "imageBaseUrl") ?? "https://cdn-msp.jmapinodeudzn.net";
      const payload = await this.fetchJmJsonWithAccount(account, `${base}/album?id=${encodeURIComponent(id)}`);
      return parseJmDetail(payload, base, imageBase, id);
    }
    if (this.source === "hot-manga") {
      const pathWord = parseVeneraSourceItemId("hot-manga", input.sourceItemId);
      if (!pathWord) {
        return null;
      }
      const request = buildHotMangaLoginRequest({ username: "", password: "", salt: "0000" });
      const detail = await this.fetchJson<Record<string, unknown>>(
        `https://api.2024manga.com/api/v3/comic2/${encodeURIComponent(pathWord)}?in_mainland=true&platform=3`,
        { headers: request.headers }
      );
      return parseHotMangaDetail(object(object(detail.results).comic), pathWord, readCopyGroups(detail));
    }
    if (this.source === "picacg") {
      const comicId = parseVeneraSourceItemId("picacg", input.sourceItemId);
      if (!comicId) {
        return null;
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const token = accountToken(account);
      if (!token) {
        return null;
      }
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://picaapi.picacomic.com");
      const host = new URL(base).host;
      const path = `comics/${encodeURIComponent(comicId)}`;
      const payload = await this.fetchJson<Record<string, unknown>>(`${base}/${path}`, {
        headers: buildPicacgHeaders({ method: "GET", path, token, host })
      });
      return parsePicacgDetail(object(object(payload.data).comic), base, comicId);
    }
    if (this.source === "manhuagui") {
      const id = parseVeneraSourceItemId("manhuagui", input.sourceItemId);
      if (!id) {
        return null;
      }
      const base = "https://www.manhuagui.com";
      const html = await this.fetchText(`${base}/comic/${encodeURIComponent(id)}/`, {
        headers: { "user-agent": DESKTOP_UA, referer: `${base}/`, accept: "text/html,application/xhtml+xml" }
      });
      return parseManhuaGuiDetail(html, base, id);
    }
    if (this.source === "manwaba") {
      const id = parseVeneraSourceItemId("manwaba", input.sourceItemId);
      if (!id) {
        return null;
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://www.mhtmh.org/api");
      const detail = await this.fetchJson<Record<string, unknown>>(`${base}/comic/${encodeURIComponent(id)}`);
      return parseManwabaDetail(object(detail.data), base, id);
    }
    if (this.source === "wnacg") {
      const id = parseWnacgSourceItemId(input.sourceItemId);
      if (!id) {
        return null;
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = normalizeBaseUrl(accountString(account, "baseUrl") ?? accountString(account, "domain0"), "https://www.wnacg.com");
      const html = await this.fetchText(`${base}/photos-index-page-1-aid-${encodeURIComponent(id)}.html`, {
        headers: { cookie: accountCookie(account) ?? "", "user-agent": DESKTOP_UA, referer: `${base}/`, accept: "text/html,application/xhtml+xml" }
      });
      return parseWnacgDetail(html, base, id);
    }
    if (this.source === "ccc") {
      const id = parseVeneraSourceItemId("ccc", input.sourceItemId);
      if (!id) {
        return null;
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const headers = cccApiHeaders(account);
      const [detail, chapterPayload] = await Promise.all([
        this.fetchJson<Record<string, unknown>>(`https://api.creative-comic.tw/book/${encodeURIComponent(id)}/info`, { headers }),
        this.fetchJson<Record<string, unknown>>(`https://api.creative-comic.tw/book/${encodeURIComponent(id)}/chapter`, { headers })
      ]);
      return parseCccDetail(detail, parseCccChapters(chapterPayload, id), id);
    }
    if (this.source === "ikmmh") {
      const detailUrl = ikmmhDetailUrl(input.sourceItemId);
      const comicId = ikmmhComicIdFromSourceItemId(input.sourceItemId);
      if (!detailUrl || !comicId) {
        return null;
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const [html, chapterPayload] = await Promise.all([
        this.fetchText(detailUrl, { headers: ikmmhWebHeaders(account) }),
        this.fetchJson<Record<string, unknown>>(`https://www.ikmmh.com/api/comic/zyz/chapterlink?id=${encodeURIComponent(comicId)}`, {
          headers: {
            ...ikmmhJsonHeaders(account),
            referer: detailUrl
          }
        })
      ]);
      return parseIkmmhDetail(html, detailUrl, parseIkmmhChapters(chapterPayload, "https://www.ikmmh.com"));
    }
    if (this.source !== "copy-manga") {
      return null;
    }
    const pathWord = parseCopySourceItemId(input.sourceItemId);
    if (!pathWord) {
      return null;
    }

    const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
    const token = accountToken(account);
    const detail = await this.fetchFirstJson<Record<string, unknown>>(
      apiBaseCandidates(account, "https://api.copy2000.online", ["https://api.copy-manga.com"]),
      (apiBase) => `${apiBase}/api/v3/comic2/${encodeURIComponent(pathWord)}?in_mainland=true&platform=3`,
      { headers: buildCopyMangaHeadersForAccount(account, token) }
    );
    const hit = parseCopyMangaDetail(object(object(detail.results).comic), pathWord, readCopyGroups(detail));
    if (!hit) {
      return null;
    }
    if (object(hit.meta?.sourceFavorite).favorited === true) {
      return hit;
    }
    const favorited = token
      ? await this.hasCopyMangaFavoriteMatch(input, account, token).catch(() => false)
      : false;
    return favorited ? withSourceFavoriteStatus(hit, true) : hit;
  }

  private async fetchFirstJson<T>(bases: string[], buildUrl: (base: string) => string, init?: RequestInit): Promise<T> {
    let lastError: unknown = null;
    for (const base of bases) {
      try {
        return await this.fetchJson<T>(buildUrl(base), init);
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError instanceof Error ? lastError : new Error("SOURCE_REQUEST_FAILED");
  }

  private async fetchJmJsonWithAccount(account: Record<string, unknown> | null, url: string): Promise<Record<string, unknown>> {
    const time = Math.floor(Date.now() / 1000).toString();
    const cookie = accountCookie(account);
    const payload = await this.fetchJson<Record<string, unknown>>(url, {
      headers: {
        ...buildJmHeaders(time),
        ...(cookie ? { cookie } : {})
      }
    });
    if (typeof payload.data !== "string") {
      throw new Error("JM_INVALID_DATA");
    }
    return JSON.parse(decodeJmData(payload.data, `${time}185Hcomic3PAPP7R`)) as Record<string, unknown>;
  }

  private async fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
    const response = await this.fetchWithTimeout(url, init);
    if (!response.ok) throw new Error(`HTTP_${response.status}`);
    return await response.json() as T;
  }

  private async fetchText(url: string, init?: RequestInit): Promise<string> {
    const response = await this.fetchWithTimeout(url, init);
    if (!response.ok) throw new Error(`HTTP_${response.status}`);
    return await response.text();
  }

  async loadChapterImages(input: { ownerUserId: string; module: ModuleType; sourceItemId: string; chapterId: string }): Promise<ChapterImages> {
    if (input.module !== "comic") {
      throw new Error("SOURCE_CHAPTER_IMAGES_NOT_SUPPORTED");
    }
    if (this.source === "nhentai") {
      const comicId = normalizeNhentaiId(input.sourceItemId);
      if (!comicId || !input.chapterId) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const payload = await this.fetchJson<Record<string, unknown>>(`https://nhentai.net/api/gallery/${encodeURIComponent(comicId)}`, {
        headers: { referer: `https://nhentai.net/g/${encodeURIComponent(comicId)}/`, accept: "application/json" }
      });
      return parseNhentaiChapterImages(payload);
    }
    if (this.source === "hitomi") {
      const comicId = parseHitomiSourceItemId(input.sourceItemId);
      if (!comicId || input.chapterId !== "gallery") {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const [galleryScript, ggScript] = await Promise.all([
        this.fetchText(`https://ltn.gold-usergeneratedcontent.net/galleries/${encodeURIComponent(comicId)}.js`, {
          headers: { referer: "https://hitomi.la/", "user-agent": DESKTOP_UA, accept: "application/javascript,text/javascript,*/*" }
        }),
        this.fetchText(`https://ltn.gold-usergeneratedcontent.net/gg.js`, {
          headers: { referer: "https://hitomi.la/", "user-agent": DESKTOP_UA, accept: "application/javascript,text/javascript,*/*" }
        })
      ]);
      const payload = parseHitomiGalleryPayload(galleryScript);
      const ggBase = parseHitomiGgBase(ggScript);
      const pages = list(payload.files)
        .map((file, index): ChapterImages["pages"][number] | null => {
          const hash = text(object(file).hash);
          return hash
            ? {
                index,
                url: buildHitomiImageUrl(hash, ggBase),
                headers: { referer: "https://hitomi.la/" }
              }
            : null;
        })
        .filter((page): page is ChapterImages["pages"][number] => Boolean(page));
      if (pages.length === 0) {
        throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
      }
      return { pages };
    }
    if (this.source === "picacg") {
      const comicId = parseVeneraSourceItemId("picacg", input.sourceItemId);
      if (!comicId || !input.chapterId) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const token = accountToken(account);
      if (!token) {
        throw new Error("LOGIN_REQUIRED");
      }
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://picaapi.picacomic.com");
      const host = new URL(base).host;
      const pages: unknown[] = [];
      let page = 1;
      let totalPages = 1;
      while (page <= totalPages && page <= 20) {
        const path = `comics/${encodeURIComponent(comicId)}/order/${encodeURIComponent(input.chapterId)}/pages?page=${page}`;
        const payload = await this.fetchJson<Record<string, unknown>>(`${base}/${path}`, {
          headers: buildPicacgHeaders({ method: "GET", path, token, host })
        });
        const envelope = object(object(payload.data).pages);
        pages.push(...list(envelope.docs));
        totalPages = typeof envelope.pages === "number" && Number.isFinite(envelope.pages) ? envelope.pages : page;
        page += 1;
      }
      return parsePicacgChapterImagePages(pages);
    }
    if (this.source === "baozi") {
      const slug = parseBaoziSourceItemId(input.sourceItemId);
      const chapter = parseBaoziChapterIdentity(input.chapterId);
      if (!slug || !chapter) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const appBase = normalizeBaseUrl(accountString(account, "appBaseUrl"), "https://appcn.baozimh.com");
      const chapterUrl = `${appBase}/baozimhapp/comic/chapter/${encodeURIComponent(slug)}/${encodeURIComponent(chapter.sectionSlot)}_${encodeURIComponent(chapter.chapterSlot)}.html`;
      const html = await this.fetchText(chapterUrl, {
        headers: { referer: `${appBase}/`, "user-agent": DESKTOP_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseBaoziChapterImages(html, chapterUrl);
    }
    if (this.source === "ehentai") {
      const gallery = parseEhentaiGalleryIdentity(input.sourceItemId);
      if (!gallery || input.chapterId !== "gallery") {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const cookie = accountCookie(account);
      const headers = {
        ...(cookie ? { cookie } : {}),
        referer: "https://e-hentai.org/",
        "user-agent": DESKTOP_UA,
        accept: "text/html,application/xhtml+xml"
      };
      const galleryOrigin = new URL(gallery.url).origin;
      const firstHtml = await this.fetchText(ehentaiGalleryUrlWithPage(gallery.url, 0), { headers });
      const maxPageIndex = Math.min(19, Math.max(0, ...parseEhentaiGalleryPageIndexes(firstHtml)));
      const imagePageLinks = new Set(parseEhentaiImagePageLinks(firstHtml, galleryOrigin));
      for (let page = 1; page <= maxPageIndex; page += 1) {
        const html = await this.fetchText(ehentaiGalleryUrlWithPage(gallery.url, page), {
          headers: { ...headers, referer: ehentaiGalleryUrlWithPage(gallery.url, page - 1) }
        });
        for (const imagePageLink of parseEhentaiImagePageLinks(html, galleryOrigin)) {
          imagePageLinks.add(imagePageLink);
        }
      }
      if (imagePageLinks.size === 0) {
        throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
      }
      const pages: ChapterImages["pages"] = [];
      for (const [index, imagePageUrl] of [...imagePageLinks].entries()) {
        const html = await this.fetchText(imagePageUrl, {
          headers: { ...headers, referer: gallery.url }
        });
        const imageUrl = parseEhentaiFullImageUrl(html, imagePageUrl);
        if (imageUrl) {
          pages.push({
            index,
            url: imageUrl,
            headers: { referer: imagePageUrl }
          });
        }
      }
      if (pages.length === 0) {
        throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
      }
      return { pages };
    }
    if (this.source === "komiic") {
      const comicId = parseVeneraSourceItemId("komiic", input.sourceItemId);
      if (!comicId || !input.chapterId) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const payload = await this.fetchJson<Record<string, unknown>>("https://komiic.com/api/query", {
        method: "POST",
        headers: buildKomiicHeaders(account),
        body: JSON.stringify({
          operationName: "imagesByChapterId",
          variables: { chapterId: input.chapterId },
          query:
            "query imagesByChapterId($chapterId: ID!) { imagesByChapterId(chapterId: $chapterId) { id kid height width } }"
        })
      });
      return parseKomiicChapterImages(list(object(payload.data).imagesByChapterId), comicId, input.chapterId);
    }
    if (this.source === "manwaba") {
      const comicId = parseVeneraSourceItemId("manwaba", input.sourceItemId);
      if (!comicId || !input.chapterId) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://www.mhtmh.org/api");
      const publicBase = base.replace(/\/api$/, "");
      const referer = `${publicBase}/comic/${encodeURIComponent(comicId)}`;
      const pageSize = 60;
      const pages: ChapterImages["pages"] = [];
      let page = 1;
      let totalPages = 1;
      while (page <= totalPages && page <= 20) {
        const payload = await this.fetchJson<Record<string, unknown>>(
          `${base}/comic/image/${encodeURIComponent(input.chapterId)}?page=${page}&page_size=${pageSize}`
        );
        const envelope = object(payload.data);
        const pageImages = parseManwabaChapterImages(list(envelope.images ?? payload.data), referer)
          .map((image) => ({ ...image, index: pages.length + image.index }));
        pages.push(...pageImages);
        const pagination = object(payload.pagination ?? envelope.pagination);
        const total =
          typeof pagination.total === "number" && Number.isFinite(pagination.total)
            ? pagination.total
            : pages.length;
        const size =
          typeof pagination.page_size === "number" && Number.isFinite(pagination.page_size)
            ? pagination.page_size
            : pageSize;
        totalPages = Math.max(page, Math.ceil(total / Math.max(1, size)));
        page += 1;
      }
      if (pages.length === 0) {
        throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
      }
      return { pages };
    }
    if (this.source === "wnacg") {
      const comicId = parseWnacgSourceItemId(input.sourceItemId);
      if (!comicId || input.chapterId !== "gallery") {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = normalizeBaseUrl(accountString(account, "baseUrl") ?? accountString(account, "domain0"), "https://www.wnacg.com");
      const galleryUrl = `${base}/photos-gallery-aid-${encodeURIComponent(comicId)}.html`;
      const html = await this.fetchText(galleryUrl, {
        headers: { cookie: accountCookie(account) ?? "", "user-agent": DESKTOP_UA, referer: `${base}/photos-index-aid-${encodeURIComponent(comicId)}.html`, accept: "text/html,application/xhtml+xml" }
      });
      return parseWnacgChapterImages(html, galleryUrl);
    }
    if (this.source === "ykmh") {
      const comicId = parseYkmhSourceItemId(input.sourceItemId);
      if (!comicId || !input.chapterId) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const chapterUrl = ykmhMobileChapterUrl(input.chapterId);
      const html = await this.fetchText(chapterUrl, {
        headers: { "user-agent": MOBILE_UA, referer: ykmhMobileComicUrl(comicId), accept: "text/html,application/xhtml+xml" }
      });
      return parseYkmhChapterImages(html, chapterUrl);
    }
    if (this.source === "zaimanhua") {
      const comicId = parseVeneraSourceItemId("zaimanhua", input.sourceItemId);
      if (!comicId || !input.chapterId) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const token = accountToken(account);
      const payload = await this.fetchJson<Record<string, unknown>>(
        `https://v4api.zaimanhua.com/app/v1/comic/chapter/${encodeURIComponent(comicId)}/${encodeURIComponent(input.chapterId)}`,
        { headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), "user-agent": MOBILE_UA } }
      );
      return parseZaimanhuaChapterImages(payload, comicId, input.chapterId);
    }
    if (this.source === "jcomic") {
      const comicId = parseVeneraSourceItemId("jcomic", input.sourceItemId);
      if (!comicId || !input.chapterId) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const base = "https://jcomic.net";
      const html = await this.fetchText(`${base}/page/${encodeURIComponent(comicId)}/${encodeURIComponent(input.chapterId)}`, {
        headers: { referer: `${base}/`, "user-agent": DESKTOP_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseJcomicChapterImages(html, base);
    }
    if (this.source === "mxs") {
      if (!input.chapterId) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://www.mxs.co");
      const chapterUrl = mxsChapterUrl(base, input.chapterId);
      const html = await this.fetchText(chapterUrl, {
        headers: { referer: `${base}/book/${encodeURIComponent(parseVeneraSourceItemId("mxs", input.sourceItemId))}`, "user-agent": DESKTOP_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseMxsChapterImages(html, base, chapterUrl);
    }
    if (this.source === "goda") {
      const chapter = parseGodaChapterId(input.chapterId);
      if (!chapter) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const payload = await this.fetchJson<Record<string, unknown>>(godaChapterInfoUrl(godaApiBase(account), chapter.mangaId, chapter.chapterId), {
        headers: { referer: `${godaBase(account)}/`, "user-agent": MOBILE_UA, accept: "application/json" }
      });
      return parseGodaChapterImages(payload, godaImageBase(account), `${godaBase(account)}/`);
    }
    if (this.source === "mh18") {
      const chapter = parseGodaChapterId(input.chapterId);
      if (!chapter) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = mh18Base(account);
      const html = await this.fetchText(mh18ChapterInfoUrl(base, chapter.mangaId, chapter.chapterId), {
        headers: { referer: `${base}/`, "user-agent": MOBILE_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseMh18ChapterImages(html, base);
    }
    if (this.source === "ikmmh") {
      const chapterUrl = ikmmhChapterUrl(input.chapterId);
      if (!chapterUrl) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const html = await this.fetchText(chapterUrl, {
        headers: {
          ...ikmmhWebHeaders(account),
          referer: chapterUrl
        }
      });
      return parseIkmmhChapterImages(html, chapterUrl);
    }
    if (this.source === "mh1234") {
      const chapter = parseMh1234ChapterIdentity(input.sourceItemId, input.chapterId);
      if (!chapter) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://www.mh1234.com");
      const chapterUrl = `${base}/comic/${encodeURIComponent(chapter.comicId)}/${encodeURIComponent(chapter.chapterNo)}.html`;
      const html = await this.fetchText(chapterUrl, {
        headers: { referer: `${base}/comic/${encodeURIComponent(chapter.comicId)}.html`, "user-agent": DESKTOP_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseMh1234ChapterImages(html, chapterUrl);
    }
    if (this.source === "hcomic") {
      return parseHcomicChapterImages(input.chapterId);
    }
    if (this.source === "happy") {
      const comicId = parseVeneraSourceItemId("happy", input.sourceItemId);
      if (!comicId || !input.chapterId) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const originalImage = accountString(account, "originalImage") === "true" || accountString(account, "originalImage") === "1";
      const payload = await this.fetchJson<Record<string, unknown>>(
        `https://m.happymh.com/v2.0/apis/manga/reading?code=${encodeURIComponent(comicId)}&cid=${encodeURIComponent(input.chapterId)}&v=v3.1919111`,
        { headers: { referer: "https://m.happymh.com/", "x-requested-with": "XMLHttpRequest" } }
      );
      return parseHappyChapterImages(payload, originalImage);
    }
    if (this.source === "manhuaren") {
      if (!input.chapterId) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const chapterUrl = /^https?:\/\//i.test(input.chapterId)
        ? input.chapterId
        : absoluteUrl(input.chapterId, "https://www.manhuaren.com");
      if (!chapterUrl) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const html = await this.fetchText(chapterUrl, {
        headers: { referer: manhuaRenDetailUrl(input.sourceItemId) ?? "https://www.manhuaren.com/", "user-agent": MOBILE_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseManhuaRenChapterImages(html, chapterUrl);
    }
    if (this.source === "manhuagui") {
      const comicId = parseVeneraSourceItemId("manhuagui", input.sourceItemId);
      if (!comicId || !input.chapterId) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const base = "https://www.manhuagui.com";
      const chapterUrl = `${base}/comic/${encodeURIComponent(comicId)}/${encodeURIComponent(input.chapterId)}.html`;
      const html = await this.fetchText(chapterUrl, {
        headers: { "user-agent": DESKTOP_UA, referer: `${base}/comic/${encodeURIComponent(comicId)}/`, accept: "text/html,application/xhtml+xml" }
      });
      return parseManhuaGuiChapterImages(html, chapterUrl);
    }
    if (this.source === "hot-manga") {
      const pathWord = parseVeneraSourceItemId("hot-manga", input.sourceItemId);
      if (!pathWord || !input.chapterId) {
        throw new Error("SOURCE_CHAPTER_REQUIRED");
      }
      const request = buildHotMangaLoginRequest({ username: "", password: "", salt: "0000" });
      const payload = await this.fetchJson<Record<string, unknown>>(
        `https://api.2024manga.com/api/v3/comic/${encodeURIComponent(pathWord)}/chapter2/${encodeURIComponent(input.chapterId)}?in_mainland=true&request_id=`,
        { headers: request.headers }
      );
      return parseCopyMangaChapterImages(payload, "1500");
    }
    if (this.source !== "copy-manga") {
      throw new Error("SOURCE_CHAPTER_IMAGES_NOT_SUPPORTED");
    }
    const pathWord = parseCopySourceItemId(input.sourceItemId);
    if (!pathWord || !input.chapterId) {
      throw new Error("SOURCE_CHAPTER_REQUIRED");
    }
    const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
    const headers = buildCopyMangaHeadersForAccount(account);
    const bases = apiBaseCandidates(account, "https://api.copy2000.online", ["https://api.copy-manga.com"]);
    let emptyResult: ChapterImages | null = null;
    let restrictedError: Error | null = null;
    let lastError: unknown = null;
    for (const apiBase of bases) {
      try {
        const payload = await this.fetchJson<Record<string, unknown>>(
          `${apiBase}/api/v3/comic/${encodeURIComponent(pathWord)}/chapter2/${encodeURIComponent(input.chapterId)}?in_mainland=true&request_id=`,
          { headers }
        );
        const result = parseCopyMangaChapterImages(payload, copyMangaImageQuality(account));
        if (result.pages.length > 0) {
          return result;
        }
        emptyResult ??= result;
      } catch (error) {
        if (error instanceof Error && error.message === "COPY_MANGA_DEVICE_RESTRICTED") {
          restrictedError ??= error;
          continue;
        }
        lastError = error;
      }
    }
    if (restrictedError) {
      throw restrictedError;
    }
    if (emptyResult) {
      return emptyResult;
    }
    throw lastError instanceof Error ? lastError : new Error("SOURCE_REQUEST_FAILED");
  }

  async listChapters(input: ListChaptersInput): Promise<SourceChapter[]> {
    if (input.module !== "comic") {
      return [];
    }
    if (this.source === "baozi") {
      const slug = parseBaoziSourceItemId(input.sourceItemId);
      if (!slug) {
        return [];
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://cn.baozimh.com");
      const html = await this.fetchText(`${base}/comic/${encodeURIComponent(slug)}`, {
        headers: { referer: `${base}/`, "user-agent": DESKTOP_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseBaoziChapters(html, base, slug, input.page, input.pageSize);
    }
    if (this.source === "nhentai") {
      const comicId = normalizeNhentaiId(input.sourceItemId);
      if (!comicId) {
        return [];
      }
      const payload = await this.fetchJson<Record<string, unknown>>(`https://nhentai.net/api/gallery/${encodeURIComponent(comicId)}`, {
        headers: { referer: `https://nhentai.net/g/${encodeURIComponent(comicId)}/`, accept: "application/json" }
      });
      return parseNhentaiChapterList(payload);
    }
    if (this.source === "hitomi") {
      const id = parseHitomiSourceItemId(input.sourceItemId);
      if (!id) {
        return [];
      }
      const script = await this.fetchText(`https://ltn.gold-usergeneratedcontent.net/galleries/${encodeURIComponent(id)}.js`, {
        headers: { referer: "https://hitomi.la/", "user-agent": DESKTOP_UA, accept: "application/javascript,text/javascript,*/*" }
      });
      return parseHitomiChapterList(parseHitomiGalleryPayload(script), id);
    }
    if (this.source === "picacg") {
      const comicId = parseVeneraSourceItemId("picacg", input.sourceItemId);
      if (!comicId) {
        return [];
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const token = accountToken(account);
      if (!token) {
        return [];
      }
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://picaapi.picacomic.com");
      const host = new URL(base).host;
      const page = Math.max(1, input.page ?? 1);
      const path = `comics/${encodeURIComponent(comicId)}/eps?page=${page}`;
      const payload = await this.fetchJson<Record<string, unknown>>(`${base}/${path}`, {
        headers: buildPicacgHeaders({ method: "GET", path, token, host })
      });
      return parsePicacgChapters(list(object(object(payload.data).eps).docs), 1, input.pageSize);
    }
    if (this.source === "ehentai") {
      const gallery = parseEhentaiGalleryIdentity(input.sourceItemId);
      if (!gallery) {
        return [];
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const cookie = accountCookie(account);
      const html = await this.fetchText(ehentaiGalleryUrlWithPage(gallery.url, 0), {
        headers: {
          ...(cookie ? { cookie } : {}),
          referer: "https://e-hentai.org/",
          "user-agent": DESKTOP_UA,
          accept: "text/html,application/xhtml+xml"
        }
      });
      return parseEhentaiChapterList(gallery, html);
    }
    if (this.source === "komiic") {
      const comicId = parseVeneraSourceItemId("komiic", input.sourceItemId);
      if (!comicId) {
        return [];
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const chapters = await this.fetchKomiicChapters(account, comicId);
      return parseKomiicChapters(chapters, comicId, input.page, input.pageSize);
    }
    if (this.source === "jm") {
      const id = parseVeneraSourceItemId("jm", input.sourceItemId);
      if (!id) {
        return [];
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = normalizeBaseUrl(accountString(account, "apiDomain") ?? accountString(account, "baseUrl"), "https://www.cdntwice.org");
      const payload = await this.fetchJmJsonWithAccount(account, `${base}/album?id=${encodeURIComponent(id)}`);
      return parseJmChapters(payload, base, id, input.page, input.pageSize);
    }
    if (this.source === "manwaba") {
      const id = parseVeneraSourceItemId("manwaba", input.sourceItemId);
      if (!id) {
        return [];
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://www.mhtmh.org/api");
      const page = Math.max(1, input.page ?? 1);
      const pageSize = Math.max(1, Math.min(500, input.pageSize ?? 500));
      const payload = await this.fetchJson<Record<string, unknown>>(
        `${base}/comic/chapter?comicId=${encodeURIComponent(id)}&page=${page}&pageSize=${pageSize}`
      );
      return parseManwabaChapters(list(payload.data), page, pageSize);
    }
    if (this.source === "wnacg") {
      const id = parseWnacgSourceItemId(input.sourceItemId);
      if (!id) {
        return [];
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = normalizeBaseUrl(accountString(account, "baseUrl") ?? accountString(account, "domain0"), "https://www.wnacg.com");
      const html = await this.fetchText(`${base}/photos-index-page-1-aid-${encodeURIComponent(id)}.html`, {
        headers: { cookie: accountCookie(account) ?? "", "user-agent": DESKTOP_UA, referer: `${base}/`, accept: "text/html,application/xhtml+xml" }
      });
      const detail = parseWnacgDetail(html, base, id);
      return parseWnacgChapterList(id, detail?.meta?.pageCount, base);
    }
    if (this.source === "ykmh") {
      const id = parseYkmhSourceItemId(input.sourceItemId);
      if (!id) {
        return [];
      }
      const html = await this.fetchText(ykmhMobileComicUrl(id), {
        headers: { "user-agent": MOBILE_UA, referer: "https://m.ykmh.net/", accept: "text/html,application/xhtml+xml" }
      });
      return parseYkmhChapters(html, input.page, input.pageSize);
    }
    if (this.source === "zaimanhua") {
      const id = parseVeneraSourceItemId("zaimanhua", input.sourceItemId);
      if (!id) {
        return [];
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const token = accountToken(account);
      const payload = await this.fetchJson<Record<string, unknown>>(
        `https://v4api.zaimanhua.com/app/v1/comic/detail/${encodeURIComponent(id)}?channel=android`,
        { headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), "user-agent": MOBILE_UA } }
      );
      const data = object(object(payload.data).data ?? payload.data);
      return parseZaimanhuaChapters(data.chapters, id, input.page, input.pageSize);
    }
    if (this.source === "jcomic") {
      const id = parseVeneraSourceItemId("jcomic", input.sourceItemId);
      if (!id) {
        return [];
      }
      const base = "https://jcomic.net";
      const html = await this.fetchText(`${base}/eps/${encodeURIComponent(id)}`, {
        headers: { referer: `${base}/`, "user-agent": DESKTOP_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseJcomicChapters(html, id, base, input.page, input.pageSize);
    }
    if (this.source === "mxs") {
      const id = parseVeneraSourceItemId("mxs", input.sourceItemId);
      if (!id) {
        return [];
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://www.mxs.co");
      const html = await this.fetchText(`${base}/book/${encodeURIComponent(id)}`, {
        headers: { referer: `${base}/`, "user-agent": DESKTOP_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseMxsChapters(html, base, input.page, input.pageSize);
    }
    if (this.source === "goda") {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = godaBase(account);
      const detailUrl = godaDetailUrl(base, input.sourceItemId);
      if (!detailUrl) {
        return [];
      }
      const html = await this.fetchText(detailUrl, {
        headers: { referer: `${base}/`, "user-agent": MOBILE_UA, accept: "text/html,application/xhtml+xml" }
      });
      const mangaId = parseGodaMangaId(html);
      if (!mangaId) {
        return [];
      }
      const payload = await this.fetchJson<Record<string, unknown>>(godaChapterListUrl(godaApiBase(account), mangaId), {
        headers: { referer: detailUrl, "user-agent": MOBILE_UA, accept: "application/json" }
      });
      return parseGodaChapters(payload, mangaId, detailUrl, input.page, input.pageSize);
    }
    if (this.source === "mh18") {
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = mh18Base(account);
      const detailUrl = mh18DetailUrl(base, input.sourceItemId);
      if (!detailUrl) {
        return [];
      }
      const html = await this.fetchText(detailUrl, {
        headers: { referer: `${base}/`, "user-agent": MOBILE_UA, accept: "text/html,application/xhtml+xml" }
      });
      const mangaId = parseGodaMangaId(html);
      if (!mangaId) {
        return [];
      }
      const chaptersHtml = await this.fetchText(mh18ChapterListUrl(base, mangaId), {
        headers: { referer: detailUrl, "user-agent": MOBILE_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseMh18Chapters(chaptersHtml, base, input.page, input.pageSize);
    }
    if (this.source === "ccc") {
      const id = parseVeneraSourceItemId("ccc", input.sourceItemId);
      if (!id) {
        return [];
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const payload = await this.fetchJson<Record<string, unknown>>(
        `https://api.creative-comic.tw/book/${encodeURIComponent(id)}/chapter`,
        { headers: cccApiHeaders(account) }
      );
      return parseCccChapters(payload, id, input.page, input.pageSize);
    }
    if (this.source === "ikmmh") {
      const comicId = ikmmhComicIdFromSourceItemId(input.sourceItemId);
      if (!comicId) {
        return [];
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const payload = await this.fetchJson<Record<string, unknown>>(
        `https://www.ikmmh.com/api/comic/zyz/chapterlink?id=${encodeURIComponent(comicId)}`,
        {
          headers: {
            ...ikmmhJsonHeaders(account),
            ...(ikmmhDetailUrl(input.sourceItemId) ? { referer: ikmmhDetailUrl(input.sourceItemId) ?? "" } : {})
          }
        }
      );
      return parseIkmmhChapters(payload, "https://www.ikmmh.com", input.page, input.pageSize);
    }
    if (this.source === "mh1234") {
      const id = parseVeneraSourceItemId("mh1234", input.sourceItemId);
      if (!id) {
        return [];
      }
      const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
      const base = normalizeBaseUrl(accountString(account, "baseUrl"), "https://www.mh1234.com");
      const html = await this.fetchText(`${base}/comic/${encodeURIComponent(id)}.html`, {
        headers: { referer: `${base}/`, "user-agent": DESKTOP_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseMh1234Chapters(html, base, id, input.page, input.pageSize);
    }
    if (this.source === "hcomic") {
      const identity = parseHcomicIdentity(input.sourceItemId);
      if (!identity) {
        return [];
      }
      const url = hcomicDetailUrl(identity);
      const html = await this.fetchText(url, {
        headers: { referer: "https://h-comic.com/", "user-agent": DESKTOP_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseHcomicChapters(object(extractHcomicData(html).comic), url);
    }
    if (this.source === "happy") {
      const id = parseVeneraSourceItemId("happy", input.sourceItemId);
      if (!id) {
        return [];
      }
      return parseHappyChapters(await this.fetchHappyChapters(id), id, input.page, input.pageSize);
    }
    if (this.source === "manhuaren") {
      const url = manhuaRenDetailUrl(input.sourceItemId);
      if (!url) {
        return [];
      }
      const html = await this.fetchText(url, {
        headers: { referer: "https://www.manhuaren.com/", "user-agent": MOBILE_UA, accept: "text/html,application/xhtml+xml" }
      });
      return parseManhuaRenChapters(html, "https://www.manhuaren.com", input.page, input.pageSize);
    }
    if (this.source === "manhuagui") {
      const id = parseVeneraSourceItemId("manhuagui", input.sourceItemId);
      if (!id) {
        return [];
      }
      const base = "https://www.manhuagui.com";
      const html = await this.fetchText(`${base}/comic/${encodeURIComponent(id)}/`, {
        headers: { "user-agent": DESKTOP_UA, referer: `${base}/`, accept: "text/html,application/xhtml+xml" }
      });
      return parseManhuaGuiChapters(html, base, id, input.page, input.pageSize);
    }
    if (this.source === "hot-manga") {
      const pathWord = parseVeneraSourceItemId("hot-manga", input.sourceItemId);
      if (!pathWord) {
        return [];
      }
      const request = buildHotMangaLoginRequest({ username: "", password: "", salt: "0000" });
      const detail = await this.fetchJson<Record<string, unknown>>(
        `https://api.2024manga.com/api/v3/comic2/${encodeURIComponent(pathWord)}?in_mainland=true&platform=3&_update=true`,
        { headers: request.headers }
      );
      return parseCopyEmbeddedChapters(readCopyGroups(detail), input.page ?? 1, input.pageSize ?? 500);
    }
    if (this.source !== "copy-manga") {
      return [];
    }
    const pathWord = parseCopySourceItemId(input.sourceItemId);
    if (!pathWord) {
      return [];
    }

    const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
    const headers = buildCopyMangaHeadersForAccount(account);
    const bases = apiBaseCandidates(account, "https://api.copy2000.online", ["https://api.copy-manga.com"]);
    const detail = await this.fetchFirstJson<Record<string, unknown>>(
      bases,
      (apiBase) => `${apiBase}/api/v3/comic2/${encodeURIComponent(pathWord)}?in_mainland=true&platform=3&_update=true`,
      { headers }
    );
    const groupsRaw = readCopyGroups(detail);
    const embeddedChapters = parseCopyEmbeddedChapters(groupsRaw, input.page ?? 1, input.pageSize ?? 500);
    if (embeddedChapters.length > 0) {
      return embeddedChapters;
    }
    const groups = parseCopyChapterGroups(groupsRaw);
    const chapters: SourceChapter[] = [];
    const requestedPage = Math.max(1, input.page ?? 1);
    const requestedPageSize = Math.max(1, Math.min(500, input.pageSize ?? 500));
    const requestedStart = (requestedPage - 1) * requestedPageSize;
    const requestedEnd = requestedStart + requestedPageSize;
    let skipped = 0;

    for (const group of groups) {
      const groupTotal = parseCopyChapterTotal(groupsRaw, group);
      if (groupTotal !== null && skipped + groupTotal <= requestedStart) {
        skipped += groupTotal;
        continue;
      }

      let offset = groupTotal === null ? 0 : Math.max(0, requestedStart - skipped);
      let total = groupTotal ?? Number.POSITIVE_INFINITY;
      while (skipped + offset < requestedEnd && offset < total && chapters.length < requestedPageSize) {
        const limit = Math.min(100, requestedPageSize - chapters.length);
        const payload = await this.fetchFirstJson<Record<string, unknown>>(
          bases,
          (apiBase) => `${apiBase}/api/v3/comic/${encodeURIComponent(pathWord)}/group/${encodeURIComponent(group.pathWord)}/chapters?limit=${limit}&offset=${offset}&in_mainland=true`,
          { headers }
        );
        const result = object(payload.results);
        const rows = list(result.list);
        total = typeof result.total === "number" ? result.total : rows.length;
        const baseSort = skipped + offset + 1;
        for (const [index, raw] of rows.slice(0, requestedPageSize - chapters.length).entries()) {
          const chapter = object(raw);
          const sort = baseSort + index;
          chapters.push({
            id: text(chapter.uuid) ?? text(chapter.path_word) ?? `${group.pathWord}-${sort}`,
            sort,
            title: text(chapter.name) ?? `Chapter ${sort}`,
            number: text(chapter.index) ?? text(chapter.chapter) ?? String(sort),
            group: group.name,
            updatedAt: text(chapter.datetime_created) ?? text(chapter.datetime_updated),
            externalUrl: null
          });
        }
        offset += rows.length;
        if (rows.length === 0) break;
      }
      skipped += total === Number.POSITIVE_INFINITY ? offset : total;
      if (chapters.length >= requestedPageSize) break;
    }

    if (chapters.length > 0) {
      return chapters;
    }
    return await this.listCopyMangaHtmlChapters(account, pathWord, requestedPage, requestedPageSize);
  }

  private async listCopyMangaHtmlChapters(account: Record<string, unknown> | null, pathWord: string, page: number, pageSize: number): Promise<SourceChapter[]> {
    for (const base of copyMangaPublicBaseCandidates(account)) {
      try {
        const html = await this.fetchText(`${base}/comic/${encodeURIComponent(pathWord)}`, {
          headers: {
            referer: `${base}/`,
            "user-agent": DESKTOP_UA,
            accept: "text/html,application/xhtml+xml"
          }
        });
        const chapters = parseCopyMangaHtmlChapters(html, base, pathWord, page, pageSize);
        if (chapters.length > 0) {
          return chapters;
        }
      } catch {
        // Try the next public Copy Manga domain.
      }
    }
    return [];
  }

  private async fetchWithTimeout(url: string, init?: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), Number(process.env.VENERA_COMIC_TIMEOUT_MS ?? 8000));
    try {
      return await fetchWithProxyFallback(url, {
        ...init,
        headers: this.requestHeaders(init),
        signal: controller.signal
      }, Number(process.env.VENERA_COMIC_TIMEOUT_MS ?? 8000));
    } finally {
      clearTimeout(timeout);
    }
  }

  private requestHeaders(init?: RequestInit): Record<string, string> {
    return {
      "user-agent": DESKTOP_UA,
      accept: "application/json, text/html;q=0.9,*/*;q=0.8",
      ...Object.fromEntries(new Headers(init?.headers).entries())
    };
  }
}

export function createVeneraComicSearchAdapters(repo: DiscoverRepository): VeneraComicSearchAdapter[] {
  return Object.keys(SEARCHERS).map((source) => new VeneraComicSearchAdapter(repo, source));
}
