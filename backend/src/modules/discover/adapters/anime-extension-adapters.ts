import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import {
  DiscoverAdapterQuery,
  DiscoverAdapterResult,
  DiscoverHit,
  DiscoverSourceAdapter
} from "@/modules/discover/adapters/discover-adapter.types";
import { fetchWithProxyFallback } from "@/modules/discover/adapters/proxy-fetch";

type AnimeExtensionSource = "gogoanime" | "animepahe" | "hianime" | "allanime";

const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

function timeoutMs(): number {
  const configured = Number.parseInt(process.env.ANIME_EXTENSION_TIMEOUT_MS ?? "12000", 10);
  return Number.isFinite(configured) && configured > 0 ? configured : 12000;
}

function text(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (typeof value === "number") return String(value);
  return null;
}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function decodeHtml(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function stripTags(value: string): string {
  return decodeHtml(value.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
}

function absoluteUrl(value: string | null, base: string): string | null {
  if (!value) return null;
  if (value.startsWith("//")) return `https:${value}`;
  if (/^https?:\/\//i.test(value)) return value;
  return `${base}${value.startsWith("/") ? "" : "/"}${value}`;
}

function sourceId(input: string): string {
  return input.replace(/^\/+/, "").replace(/[/?#].*$/, "").replace(/[^a-z0-9_.-]+/gi, "-");
}

function uniqueTags(values: unknown[], max = 8): string[] {
  return Array.from(new Set(values.map(text).filter((value): value is string => Boolean(value)))).slice(0, max);
}

function makeHit(source: AnimeExtensionSource, item: {
  id?: unknown;
  title?: unknown;
  subtitle?: unknown;
  cover?: unknown;
  summary?: unknown;
  tags?: unknown[];
  score?: unknown;
  releaseDate?: unknown;
  sourceUrl?: unknown;
  meta?: Record<string, unknown>;
  totalEpisodes?: unknown;
}): DiscoverHit | null {
  const id = text(item.id);
  const title = text(item.title);
  if (!id || !title) return null;
  const score = typeof item.score === "number" ? item.score : Number.parseFloat(text(item.score) ?? "");
  return {
    module: "anime" as ModuleType,
    source,
    sourceItemId: `${source}-${sourceId(id)}`,
    title,
    subtitle: text(item.subtitle),
    coverUrl: text(item.cover),
    summary: text(item.summary),
    tags: uniqueTags(item.tags ?? []),
    score: Number.isFinite(score) ? score : null,
    releaseDate: text(item.releaseDate),
    meta: {
      sourceUrl: text(item.sourceUrl),
      ...(typeof item.totalEpisodes === "number" && Number.isFinite(item.totalEpisodes) ? { totalEpisodes: item.totalEpisodes } : {}),
      ...(item.meta ?? {})
    }
  };
}

async function fetchText(url: string, headers: Record<string, string>): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs());
  try {
    const response = await fetchWithProxyFallback(url, { headers, signal: controller.signal }, timeoutMs());
    if (!response.ok) throw new Error(`HTTP_${response.status}`);
    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson<T>(url: string, headers: Record<string, string>): Promise<T> {
  return JSON.parse(await fetchText(url, headers)) as T;
}

function parseGogoAnime(html: string, base: string): DiscoverHit[] {
  return [...html.matchAll(/<li\b[\s\S]*?<\/li>/gi)]
    .map((match) => match[0])
    .map((card) => {
      const href = card.match(/<a\b[^>]*href=["']([^"']*\/category\/[^"']+)["']/i)?.[1] ?? null;
      const title =
        decodeHtml(card.match(/<p\b[^>]*class=["'][^"']*name[^"']*["'][^>]*>[\s\S]*?<a\b[^>]*>([\s\S]*?)<\/a>/i)?.[1] ?? "") ||
        decodeHtml(card.match(/title=["']([^"']+)["']/i)?.[1] ?? "");
      const cover = card.match(/<img\b[^>]*(?:data-src|src)=["']([^"']+)["']/i)?.[1] ?? null;
      const released = stripTags(card.match(/<p\b[^>]*class=["'][^"']*released[^"']*["'][^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? "");
      return makeHit("gogoanime", {
        id: href?.split("/category/")[1],
        title,
        cover: absoluteUrl(cover, base),
        summary: released || null,
        tags: ["streaming"],
        sourceUrl: absoluteUrl(href, base)
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function parseAnimePahe(payload: Record<string, unknown>, base: string): DiscoverHit[] {
  return list(payload.data)
    .map((raw) => object(raw))
    .map((anime) => makeHit("animepahe", {
      id: anime.session ?? anime.id,
      title: anime.title,
      subtitle: anime.type,
      cover: anime.poster,
      summary: anime.status,
      tags: [anime.season, anime.year, anime.type, anime.status],
      score: anime.score,
      releaseDate: text(anime.year) ? `${text(anime.year)}-01-01` : null,
      totalEpisodes: anime.episodes,
      sourceUrl: text(anime.session) ? `${base}/anime/${text(anime.session)}` : null,
      meta: { episodes: anime.episodes ?? null, animePaheId: anime.id ?? null }
    }))
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function slicePage<T>(items: T[], page: number, pageSize: number): T[] {
  const safePage = Math.max(1, page);
  const safePageSize = Math.max(1, pageSize);
  const offset = (safePage - 1) * safePageSize;
  return items.slice(offset, offset + safePageSize);
}

function parseHiAnime(html: string, base: string): DiscoverHit[] {
  return [...html.matchAll(/<div\b[^>]*class=["'][^"']*flw-item[^"']*["'][\s\S]*?<\/div>\s*<\/div>/gi)]
    .map((match) => match[0])
    .map((card) => {
      const href = card.match(/<a\b[^>]*href=["']([^"']+)["']/i)?.[1] ?? null;
      const title =
        decodeHtml(card.match(/<h[1-6]\b[^>]*class=["'][^"']*film-name[^"']*["'][^>]*>[\s\S]*?<a\b[^>]*>([\s\S]*?)<\/a>/i)?.[1] ?? "") ||
        decodeHtml(card.match(/title=["']([^"']+)["']/i)?.[1] ?? "");
      const cover = card.match(/<img\b[^>]*(?:data-src|src)=["']([^"']+)["']/i)?.[1] ?? null;
      const metadata = [...card.matchAll(/<span\b[^>]*class=["'][^"']*fdi-item[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi)].map((item) => stripTags(item[1]));
      return makeHit("hianime", {
        id: href,
        title,
        cover: absoluteUrl(cover, base),
        summary: metadata.join(" · ") || null,
        tags: metadata,
        sourceUrl: absoluteUrl(href, base)
      });
    })
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

function allanimeCover(value: unknown): string | null {
  const raw = text(value);
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://wp.youtube-anime.com/aln.youtube-anime.com/${raw.replace(/^\/+/, "")}`;
}

function parseAllAnime(payload: Record<string, unknown>): DiscoverHit[] {
  return list(object(object(payload.data).shows).edges)
    .map((raw) => object(raw))
    .map((anime) => makeHit("allanime", {
      id: anime._id,
      title: anime.englishName ?? anime.name ?? anime.nativeName,
      subtitle: anime.nativeName,
      cover: allanimeCover(anime.thumbnail),
      summary: anime.status,
      tags: [anime.type, anime.status, anime.season],
      score: anime.score,
      releaseDate: text(anime.seasonYear) ? `${text(anime.seasonYear)}-01-01` : null,
      totalEpisodes: anime.episodeCount,
      sourceUrl: text(anime._id) ? `https://allanime.to/anime/${text(anime._id)}` : null,
      meta: { episodeCount: anime.episodeCount ?? null, availableEpisodes: anime.availableEpisodes ?? null }
    }))
    .filter((hit): hit is DiscoverHit => Boolean(hit));
}

abstract class AnimeExtensionAdapter implements DiscoverSourceAdapter {
  abstract readonly source: AnimeExtensionSource;

  async search(input: DiscoverAdapterQuery): Promise<DiscoverAdapterResult> {
    const start = Date.now();
    if (input.module !== "anime") {
      return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "UNSUPPORTED_MODULE" };
    }
    const keyword = input.q?.trim();
    try {
      const page = input.page ?? 1;
      const pageSize = input.pageSize ?? 24;
      const hits = keyword ? await this.searchKeyword(keyword, page, pageSize) : await this.browse(page, pageSize);
      return { source: this.source, healthy: true, latencyMs: Date.now() - start, hits };
    } catch (error) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: error instanceof Error && error.name === "AbortError" ? "TIMEOUT" : "NETWORK_ERROR"
      };
    }
  }

  protected abstract searchKeyword(keyword: string, page: number, pageSize: number): Promise<DiscoverHit[]>;

  protected async browse(_page: number, _pageSize: number): Promise<DiscoverHit[]> {
    return [];
  }
}

@Injectable()
export class GogoAnimeAdapter extends AnimeExtensionAdapter {
  readonly source = "gogoanime" as const;

  protected async browse(page: number, pageSize: number): Promise<DiscoverHit[]> {
    const base = "https://www.gogoanimes.app";
    const html = await fetchText(`${base}/popular.html${page > 1 ? `?page=${Math.max(1, page)}` : ""}`, {
      "user-agent": DESKTOP_UA,
      referer: `${base}/`
    });
    return parseGogoAnime(html, base).slice(0, pageSize);
  }

  protected async searchKeyword(keyword: string, page: number, pageSize: number): Promise<DiscoverHit[]> {
    const base = "https://www.gogoanimes.app";
    const html = await fetchText(`${base}/search.html?keyword=${encodeURIComponent(keyword)}&page=${Math.max(1, page)}`, {
      "user-agent": DESKTOP_UA,
      referer: `${base}/`
    });
    return parseGogoAnime(html, base).slice(0, pageSize);
  }
}

@Injectable()
export class AnimePaheAdapter extends AnimeExtensionAdapter {
  readonly source = "animepahe" as const;

  protected async browse(page: number, pageSize: number): Promise<DiscoverHit[]> {
    const base = "https://animepahe.ru";
    const payload = await fetchJson<Record<string, unknown>>(`${base}/api?m=airing&page=${Math.max(1, page)}`, {
      accept: "application/json",
      referer: `${base}/`,
      "user-agent": DESKTOP_UA
    });
    return parseAnimePahe(payload, base).slice(0, pageSize);
  }

  protected async searchKeyword(keyword: string, page: number, pageSize: number): Promise<DiscoverHit[]> {
    const base = "https://animepahe.ru";
    const payload = await fetchJson<Record<string, unknown>>(`${base}/api?m=search&q=${encodeURIComponent(keyword)}`, {
      accept: "application/json",
      referer: `${base}/`,
      "user-agent": DESKTOP_UA
    });
    return slicePage(parseAnimePahe(payload, base), page, pageSize);
  }
}

@Injectable()
export class HiAnimeAdapter extends AnimeExtensionAdapter {
  readonly source = "hianime" as const;

  protected async browse(page: number, pageSize: number): Promise<DiscoverHit[]> {
    const base = "https://hianime.to";
    const html = await fetchText(`${base}/most-popular${page > 1 ? `?page=${Math.max(1, page)}` : ""}`, {
      "user-agent": DESKTOP_UA,
      referer: `${base}/`
    });
    return parseHiAnime(html, base).slice(0, pageSize);
  }

  protected async searchKeyword(keyword: string, page: number, pageSize: number): Promise<DiscoverHit[]> {
    const base = "https://hianime.to";
    const url = `${base}/search?keyword=${encodeURIComponent(keyword)}${page > 1 ? `&page=${page}` : ""}`;
    const html = await fetchText(url, {
      "user-agent": DESKTOP_UA,
      referer: `${base}/`
    });
    return parseHiAnime(html, base).slice(0, pageSize);
  }
}

@Injectable()
export class AllAnimeAdapter extends AnimeExtensionAdapter {
  readonly source = "allanime" as const;

  protected browse(page: number, pageSize: number): Promise<DiscoverHit[]> {
    return this.searchKeyword("", page, pageSize);
  }

  protected async searchKeyword(keyword: string, page: number, pageSize: number): Promise<DiscoverHit[]> {
    const query = "query ($search: SearchInput, $limit: Int, $page: Int, $translationType: VaildTranslationTypeEnumType, $countryOrigin: VaildCountryOriginEnumType) { shows(search: $search, limit: $limit, page: $page, translationType: $translationType, countryOrigin: $countryOrigin) { edges { _id name englishName nativeName thumbnail score type status season seasonYear episodeCount availableEpisodes } } }";
    const variables = {
      search: { allowAdult: false, allowUnknown: false, query: keyword },
      limit: Math.max(1, Math.min(40, pageSize)),
      page: Math.max(1, page),
      translationType: "sub",
      countryOrigin: "ALL"
    };
    const params = new URLSearchParams({
      variables: JSON.stringify(variables),
      query
    });
    const payload = await fetchJson<Record<string, unknown>>(`https://api.allanime.day/api?${params.toString()}`, {
      accept: "application/json",
      "user-agent": DESKTOP_UA,
      referer: "https://allanime.to/"
    });
    return parseAllAnime(payload).slice(0, pageSize);
  }
}
