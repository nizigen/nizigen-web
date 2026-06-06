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
        summary: comic.datetime_updated,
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
      const image = card.match(/<img[^>]+(?:data-src|src)=["']([^"']+)["']/i)?.[1] ?? null;
      const author = decodeHtml(stripTags(card.match(/<p[^>]+class=["']auth["'][^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? ""));
      const latest = decodeHtml(stripTags(card.match(/<p[^>]+class=["']newPage["'][^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? ""));
      return makeHit("ykmh", {
        id,
        title: href?.[2],
        subtitle: author,
        cover: absoluteUrl(image, base),
        summary: latest,
        sourceUrl: absoluteUrl(href?.[1] ?? null, base)
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
  if (cards.length > 0) {
    return dedupeHits(cards);
  }

  return [...html.matchAll(/<li\s+data-key=["']([^"']+)["'][\s\S]*?<a[^>]+href=["']([^"']*\/manhua\/[^"']+)["'][^>]*>([\s\S]*?)<\/a><\/li>/gi)]
    .map((match) => makeHit("ykmh", {
      id: match[1],
      title: decodeHtml(stripTags(match[3])),
      sourceUrl: absoluteUrl(match[2], base)
    }))
    .filter((hit): hit is DiscoverHit => Boolean(hit));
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
  return left === right;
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
        tags: uniqueText([object(comic.category).title, object(comic.category_sub).title]),
        sourceUrl: id ? `${base}/album/${id}` : null
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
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
    const payload = await context.fetchJson<Record<string, unknown>>(`${base}/?q=${encodeURIComponent(input.q?.trim() ?? "")}&tag=&page=${Math.max(1, input.page ?? 1)}`);
    return list(payload.comics).map((comic) => object(comic)).map((comic) => makeHit("hcomic", {
      id: comic.id,
      title: object(comic.title).display ?? object(comic.title).pretty ?? object(comic.title).japanese,
      cover: comic.cover,
      tags: list(comic.tags).map((tag) => text(object(tag).name_zh ?? object(tag).name)).filter(Boolean)
    })).filter((hit): hit is DiscoverHit => Boolean(hit)).slice(0, input.pageSize ?? 24);
  },
  happy: async (input, context) => {
    const base = "https://m.happymh.com";
    const payload = await context.fetchJson<Record<string, unknown>>(`${base}/v2.0/apis/manga/ssearch`, {
      method: "POST",
      headers: { referer: `${base}/sssearch`, "content-type": "application/x-www-form-urlencoded" },
      body: `searchkey=${encodeURIComponent(input.q?.trim() ?? "")}&v=v2.13`
    });
    const hits = list(payload.data ?? object(payload).list).map((comic) => object(comic)).map((comic) => makeHit("happy", {
      id: comic.code ?? comic.id,
      title: comic.name ?? comic.title,
      cover: comic.cover ?? comic.cover_url,
      summary: comic.author,
      tags: uniqueText(list(comic.tags))
    })).filter((hit): hit is DiscoverHit => Boolean(hit));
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

function parseCopyMangaChapterImages(payload: Record<string, unknown>, quality: string): ChapterImages {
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
    return parseCopyMangaDetail(object(object(detail.results).comic), pathWord, readCopyGroups(detail));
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
    if (input.module !== "comic" || this.source !== "copy-manga") {
      throw new Error("SOURCE_CHAPTER_IMAGES_NOT_SUPPORTED");
    }
    const pathWord = parseCopySourceItemId(input.sourceItemId);
    if (!pathWord || !input.chapterId) {
      throw new Error("SOURCE_CHAPTER_REQUIRED");
    }
    const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
    const headers = buildCopyMangaHeadersForAccount(account);
    const bases = apiBaseCandidates(account, "https://api.copy2000.online", ["https://api.copy-manga.com"]);
    const payload = await this.fetchFirstJson<Record<string, unknown>>(
      bases,
      (apiBase) => `${apiBase}/api/v3/comic/${encodeURIComponent(pathWord)}/chapter2/${encodeURIComponent(input.chapterId)}?in_mainland=true&request_id=`,
      { headers }
    );
    return parseCopyMangaChapterImages(payload, copyMangaImageQuality(account));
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
