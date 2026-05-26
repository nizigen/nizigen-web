import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import {
  DiscoverAdapterQuery,
  DiscoverAdapterResult,
  DiscoverHit,
  DiscoverSourceAdapter,
  SourceChapter
} from "@/modules/discover/adapters/discover-adapter.types";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";
import {
  buildCopyMangaLoginRequest,
  buildHotMangaLoginRequest,
  buildJmHeaders,
  buildPicacgHeaders
} from "@/modules/settings/services/settings.service";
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
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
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

function parseCopyLike(source: string, items: unknown[]): DiscoverHit[] {
  return items
    .map((raw) => object(object(raw).comic ?? raw))
    .map((comic) => {
      const author = list(comic.author).map((entry) => text(object(entry).name)).find(Boolean) ?? null;
      return makeHit(source, {
        id: comic.path_word ?? comic.uuid ?? comic.id,
        title: comic.name,
        subtitle: author,
        cover: comic.cover,
        summary: comic.datetime_updated,
        tags: uniqueText(list(comic.theme).map((entry) => text(object(entry).name))),
        meta: {
          uuid: comic.uuid ?? null,
          pathWord: comic.path_word ?? null
        }
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function parseCopyChapterGroups(input: Record<string, unknown>): Array<{ key: string; name: string; pathWord: string }> {
  return Object.entries(input)
    .map(([key, raw]) => {
      const group = object(raw);
      const pathWord = text(group.path_word);
      return pathWord ? { key, name: text(group.name) ?? key, pathWord } : null;
    })
    .filter((group): group is { key: string; name: string; pathWord: string } => Boolean(group));
}

function parseCopySourceItemId(sourceItemId: string): string {
  return sourceItemId.startsWith("copy-manga-")
    ? sourceItemId.slice("copy-manga-".length)
    : sourceItemId;
}

function parseCopyMangaDetail(comic: Record<string, unknown>, fallbackPathWord: string): DiscoverHit | null {
  const authors = list(comic.author).map((entry) => text(object(entry).name)).filter(Boolean);
  const themes = list(comic.theme).map((entry) => text(object(entry).name)).filter(Boolean);
  const status = object(comic.status);
  const statusLabel = text(status.display) ?? text(status.name);
  return makeHit("copy-manga", {
    id: comic.path_word ?? fallbackPathWord,
    title: comic.name,
    subtitle: authors[0] ?? null,
    cover: comic.cover,
    summary: comic.brief,
    tags: uniqueText([...themes, statusLabel]),
    releaseDate: comic.datetime_updated,
    meta: {
      uuid: comic.uuid ?? null,
      pathWord: comic.path_word ?? fallbackPathWord,
      authors,
      status: statusLabel,
      popular: comic.popular ?? null,
      region: comic.region ?? null,
      datetimeUpdated: comic.datetime_updated ?? null,
      lastChapter: object(comic.last_chapter).name ?? null
    }
  });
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
  const headers = buildCopyMangaLoginRequest({
    username: "",
    password: "",
    salt: "0000",
    timestamp: Math.floor(Date.now() / 1000).toString(),
    date: new Date(),
    device: "discover-search",
    deviceInfo: "1234567V-0000",
    pseudoId: "discover"
  }).headers;
  return token ? { ...headers, authorization: `Token ${token}` } : headers;
}

function parseKomiicComics(items: unknown[]): DiscoverHit[] {
  return items
    .map((raw) => object(raw))
    .map((comic) => {
      const author = list(comic.authors).map((entry) => text(object(entry).name)).find(Boolean) ?? null;
      return makeHit("komiic", {
        id: comic.id,
        title: comic.title,
        subtitle: author,
        cover: comic.imageUrl,
        summary: comic.dateUpdated,
        tags: uniqueText(list(comic.categories).map((entry) => text(object(entry).name))),
        releaseDate: text(comic.year) ? `${text(comic.year)}-01-01` : null,
        meta: {
          status: comic.status ?? null,
          views: comic.views ?? null,
          favoriteCount: comic.favoriteCount ?? null
        }
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function parseBaoziCards(html: string, base: string): DiscoverHit[] {
  return [...html.matchAll(/<div[^>]*class=["'][^"']*comics-card[^"']*["'][\s\S]*?<\/div>\s*<\/div>/gi)]
    .map((match) => match[0])
    .map((card) => {
      const href = card.match(/<a[^>]+href=["']([^"']+)["']/i)?.[1] ?? null;
      const id = href?.split("/").filter(Boolean).pop();
      const title = decodeHtml(stripTags(card.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i)?.[1] ?? ""));
      const cover = card.match(/<(?:amp-img|img)[^>]+(?:src|data-src)=["']([^"']+)["']/i)?.[1] ?? null;
      const summary = decodeHtml(stripTags(card.match(/<small[^>]*>([\s\S]*?)<\/small>/i)?.[1] ?? ""));
      const tags = uniqueText([...card.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/gi)].map((tag) => decodeHtml(stripTags(tag[1]))));
      return makeHit("baozi", { id, title, cover: absoluteUrl(cover, base), summary, tags, sourceUrl: absoluteUrl(href, base) });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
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
    .map((comic) => makeHit("zaimanhua", {
      id: [comic.comic_id, comic.id].find((id) => text(id) && text(id) !== "0"),
      title: comic.title ?? comic.name,
      subtitle: comic.authors ?? comic.author,
      cover: comic.cover ?? comic.cover_url ?? comic.vertical_cover,
      summary: comic.description ?? comic.desc ?? comic.last_update_chapter_name ?? comic.last_name,
      tags: uniqueText([...splitCsv(comic.types), comic.status]),
      meta: { rawId: comic.comic_id ?? comic.id ?? null }
    }))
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

function accountAuth(account: Record<string, unknown> | null): string | undefined {
  return accountString(account, "auth");
}

function splitCsv(value: unknown): string[] {
  return text(value)?.split(",").map((item) => item.trim()).filter(Boolean) ?? [];
}

function parseManwaba(items: unknown[]): DiscoverHit[] {
  return items
    .map((raw) => object(raw))
    .map((comic) => makeHit("manwaba", {
      id: comic.id,
      title: comic.title,
      subtitle: comic.author,
      cover: comic.cover ?? comic.pic,
      summary: comic.description ?? comic.intro,
      tags: splitCsv(comic.tags),
      meta: { status: comic.status ?? null }
    }))
    .filter((hit): hit is DiscoverHit => Boolean(hit));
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

const SEARCHERS: Record<string, SourceSearcher> = {
  "copy-manga": async (input, context) => {
    const page = Math.max(1, input.page ?? 1);
    const apiBase = context.baseUrl("https://api.copy2000.online");
    const headers = buildCopyMangaHeaders();
    const limit = Math.max(1, Math.min(30, input.pageSize ?? 24));
    const offset = (page - 1) * limit;
    const keyword = input.q?.trim() ?? "";
    const tag = input.tag?.trim();
    if (!keyword && tag) {
      const isRanking = tag === "ranking";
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
    const request = buildHotMangaLoginRequest({ username: "", password: "", salt: "0000" });
    const payload = await context.fetchJson<Record<string, unknown>>(
      `https://api.2024manga.com/api/v3/search/comic?platform=3&q=${encodeURIComponent(input.q?.trim() ?? "")}&limit=20&offset=${(page - 1) * 20}&free_type=1&_update=true`,
      { headers: request.headers }
    );
    return parseCopyLike("hot-manga", list(object(payload.results).list)).slice(0, input.pageSize ?? 24);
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
    return parseKomiicComics(comics).slice(0, input.pageSize ?? 24);
  },
  baozi: async (input, context) => {
    const base = context.baseUrl("https://cn.bzmgcn.com");
    const html = await context.fetchText(`${base}/search?q=${encodeURIComponent(input.q?.trim() ?? "")}`);
    return parseBaoziCards(html, base).slice(0, input.pageSize ?? 24);
  },
  ikmmh: async (input, context) => {
    const base = "https://www.ikmmh.com";
    const html = await context.fetchText(`${base}/search?searchkey=${encodeURIComponent(input.q?.trim() ?? "")}`, {
      headers: { "user-agent": DESKTOP_UA, referer: `${base}/` }
    });
    return parseAnchorCards("ikmmh", html, base, /<div[^>]+class=["'][^"']*(?:book|comic|mh)[^"']*["'][\s\S]*?<\/div>/gi).slice(0, input.pageSize ?? 24);
  },
  wnacg: async (input, context) => {
    const base = context.baseUrl("https://www.wnacg.com");
    const html = await context.fetchText(`${base}/search/?q=${encodeURIComponent(input.q?.trim() ?? "")}&f=_all&s=create_time_DESC&syn=yes`, {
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
    const html = await context.fetchText(`${base}/search?keyword=${encodeURIComponent(input.q?.trim() ?? "")}`, { headers: { "user-agent": DESKTOP_UA } });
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
    return list(payload.data ?? object(payload).list).map((comic) => object(comic)).map((comic) => makeHit("happy", {
      id: comic.code ?? comic.id,
      title: comic.name ?? comic.title,
      cover: comic.cover ?? comic.cover_url,
      summary: comic.author,
      tags: uniqueText(list(comic.tags))
    })).filter((hit): hit is DiscoverHit => Boolean(hit)).slice(0, input.pageSize ?? 24);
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
    const payload = await context.fetchJson<Record<string, unknown>>(`${base}/comics/advanced-search?page=${page}`, {
      method: "POST",
      headers: buildPicacgHeaders({ method: "POST", path: `comics/advanced-search?page=${page}`, token, host: url.host }),
      body: JSON.stringify({ keyword: input.q?.trim() ?? "", sort: input.sort ?? "dd" })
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
    return parseKavita(list(payload.series), base).slice(0, input.pageSize ?? 24);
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
    if (!input.q?.trim() && !(this.source === "copy-manga" && input.tag?.trim())) {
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
      const hits = await searcher(input, context);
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
        { headers: buildCopyMangaHeaders(token) }
      );
      const hits = parseCopyLike("copy-manga", list(object(payload.results).list));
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

  async getBySourceItemId(input: { ownerUserId: string; module: ModuleType; sourceItemId: string }): Promise<DiscoverHit | null> {
    if (this.source !== "copy-manga" || input.module !== "comic") {
      return null;
    }
    const pathWord = parseCopySourceItemId(input.sourceItemId);
    if (!pathWord) {
      return null;
    }

    const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
    const apiBase = normalizeBaseUrl(accountString(account, "baseUrl"), "https://api.copy2000.online");
    const token = accountToken(account);
    const detail = await this.fetchJson<Record<string, unknown>>(
      `${apiBase}/api/v3/comic2/${encodeURIComponent(pathWord)}?in_mainland=true&platform=3`,
      { headers: buildCopyMangaHeaders(token) }
    );
    return parseCopyMangaDetail(object(object(detail.results).comic), pathWord);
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

  async listChapters(input: { ownerUserId: string; module: ModuleType; sourceItemId: string }): Promise<SourceChapter[]> {
    if (this.source !== "copy-manga" || input.module !== "comic") {
      return [];
    }
    const pathWord = parseCopySourceItemId(input.sourceItemId);
    if (!pathWord) {
      return [];
    }

    const account = await this.repo.getComicSourceAccount(input.ownerUserId, this.source);
    const apiBase = normalizeBaseUrl(accountString(account, "baseUrl"), "https://api.copy2000.online");
    const headers = buildCopyMangaHeaders(accountToken(account));
    const detail = await this.fetchJson<Record<string, unknown>>(
      `${apiBase}/api/v3/comic2/${encodeURIComponent(pathWord)}?in_mainland=true&platform=3`,
      { headers }
    );
    const groups = parseCopyChapterGroups(object(object(detail.results).groups));
    const chapters: SourceChapter[] = [];

    for (const group of groups) {
      let offset = 0;
      let total = Number.POSITIVE_INFINITY;
      while (offset < total && chapters.length < 500) {
        const payload = await this.fetchJson<Record<string, unknown>>(
          `${apiBase}/api/v3/comic/${encodeURIComponent(pathWord)}/group/${encodeURIComponent(group.pathWord)}/chapters?limit=100&offset=${offset}&in_mainland=true`,
          { headers }
        );
        const result = object(payload.results);
        const rows = list(result.list);
        total = typeof result.total === "number" ? result.total : rows.length;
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
        offset += 100;
        if (rows.length === 0) break;
      }
    }

    return chapters;
  }

  private async fetchWithTimeout(url: string, init?: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), Number(process.env.VENERA_COMIC_TIMEOUT_MS ?? 8000));
    try {
      return await fetch(url, {
        ...init,
        headers: {
          "user-agent": DESKTOP_UA,
          accept: "application/json, text/html;q=0.9,*/*;q=0.8",
          ...(init?.headers ?? {})
        },
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeout);
    }
  }
}

export function createVeneraComicSearchAdapters(repo: DiscoverRepository): VeneraComicSearchAdapter[] {
  return Object.keys(SEARCHERS).map((source) => new VeneraComicSearchAdapter(repo, source));
}
