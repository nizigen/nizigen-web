import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import {
  DiscoverAdapterQuery,
  DiscoverAdapterResult,
  DiscoverHit,
  DiscoverSourceAdapter,
  ChapterImages,
  ListChaptersInput,
  SourceChapter
} from "@/modules/discover/adapters/discover-adapter.types";
import { fetchWithProxyFallback } from "@/modules/discover/adapters/proxy-fetch";

type MangaDexLocalizedString = Record<string, string | undefined>;

type MangaDexRelationship = {
  id: string;
  type: string;
  attributes?: {
    fileName?: string;
    name?: string;
  };
};

type MangaDexManga = {
  id: string;
  attributes?: {
    title?: MangaDexLocalizedString;
    altTitles?: MangaDexLocalizedString[];
    description?: MangaDexLocalizedString;
    tags?: Array<{ attributes?: { name?: MangaDexLocalizedString } }>;
    status?: string;
    year?: number;
    createdAt?: string;
    updatedAt?: string;
    latestUploadedChapter?: string;
  };
  relationships?: MangaDexRelationship[];
};

type MangaDexCollectionResponse = {
  data?: MangaDexManga[];
  total?: number;
  limit?: number;
  offset?: number;
};

type MangaDexSingleResponse = {
  data?: MangaDexManga;
};

type MangaDexChapter = {
  id: string;
  attributes?: {
    volume?: string | null;
    chapter?: string | null;
    title?: string | null;
    translatedLanguage?: string | null;
    updatedAt?: string | null;
    publishAt?: string | null;
    externalUrl?: string | null;
  };
};

type MangaDexChapterFeedResponse = {
  data?: MangaDexChapter[];
  total?: number;
};

type MangaDexAtHomeResponse = {
  baseUrl?: string;
  chapter?: {
    hash?: string;
    data?: string[];
    dataSaver?: string[];
  };
};

const MANGADEX_TAGS: Record<string, string> = {
  action: "391b0423-d847-456f-aff0-8b0cfc03066b",
  adventure: "87cc87cd-a395-47af-b27a-93258283bbc6",
  comedy: "4d32cc48-9f00-4cca-9b5a-a839f0764984",
  fantasy: "cdc58593-87dd-415e-bbc0-2ec27bf404cc",
  horror: "cdad7e68-1419-41dd-bdce-27753074a640",
  mystery: "ee968100-4191-4968-93d3-f82d72be7e46",
  romance: "423e2eae-a7a2-4a8b-ac03-a8351462d71d",
  "slice of life": "e5301a23-ebd9-49dd-a0cb-2add944c7fe9",
  sports: "69964a64-2f90-4d33-beeb-f3ed2875eb4c"
};

function getMangaDexBaseUrl(): string {
  return process.env.MANGADEX_API_BASE_URL?.trim() || "https://api.mangadex.org";
}

function getMangaDexTimeoutMs(): number {
  const configured = Number.parseInt(process.env.MANGADEX_TIMEOUT_MS ?? "6000", 10);
  return Number.isNaN(configured) || configured <= 0 ? 6000 : configured;
}

function pickLocalized(input?: MangaDexLocalizedString | null): string | null {
  if (!input) return null;
  return input["zh"] ?? input["zh-hk"] ?? input["zh-tw"] ?? input["en"] ?? input["ja"] ?? Object.values(input).find(Boolean) ?? null;
}

function findRelationship(manga: MangaDexManga, type: string): MangaDexRelationship | null {
  return manga.relationships?.find((item) => item.type === type) ?? null;
}

function toDiscoverHit(manga: MangaDexManga): DiscoverHit {
  const title =
    pickLocalized(manga.attributes?.title) ??
    manga.attributes?.altTitles?.map(pickLocalized).find((item): item is string => Boolean(item)) ??
    `MangaDex-${manga.id}`;
  const author = findRelationship(manga, "author")?.attributes?.name ?? null;
  const artist = findRelationship(manga, "artist")?.attributes?.name ?? null;
  const coverFile = findRelationship(manga, "cover_art")?.attributes?.fileName;
  const tags =
    manga.attributes?.tags
      ?.map((tag) => pickLocalized(tag.attributes?.name))
      .filter((tag): tag is string => Boolean(tag)) ?? [];

  return {
    module: "comic" as ModuleType,
    source: "mangadex",
    sourceItemId: `mangadex-${manga.id}`,
    title,
    subtitle: author ?? artist,
    coverUrl: coverFile ? `https://mangadex.org/covers/${manga.id}/${coverFile}.256.jpg` : null,
    summary: pickLocalized(manga.attributes?.description),
    tags,
    score: null,
    releaseDate: manga.attributes?.year ? `${manga.attributes.year}-01-01` : null,
    meta: {
      mangaDexId: manga.id,
      status: manga.attributes?.status ?? null,
      createdAt: manga.attributes?.createdAt ?? null,
      updatedAt: manga.attributes?.updatedAt ?? null,
      latestUploadedChapter: manga.attributes?.latestUploadedChapter ?? null,
      authors: [author, artist].filter(Boolean),
      sourceUrl: `https://mangadex.org/title/${manga.id}`
    }
  };
}

function appendMangaDexParams(params: URLSearchParams, input: DiscoverAdapterQuery, page: number, pageSize: number): void {
  params.set("limit", String(pageSize));
  params.set("offset", String((page - 1) * pageSize));
  params.append("includes[]", "cover_art");
  params.append("includes[]", "author");
  params.append("includes[]", "artist");
  params.append("contentRating[]", "safe");
  params.append("contentRating[]", "suggestive");
  params.set("hasAvailableChapters", "true");

  const keyword = input.q?.trim();
  if (keyword) params.set("title", keyword);

  const year = input.year?.trim();
  if (year && /^\d{4}$/.test(year)) params.set("year", year);

  const tag = input.tag?.trim().toLowerCase();
  const tagId = tag ? MANGADEX_TAGS[tag] : null;
  if (tagId) params.append("includedTags[]", tagId);

  switch (input.sort) {
    case "score":
      params.set("order[rating]", "desc");
      break;
    case "heat":
      params.set("order[followedCount]", "desc");
      break;
    default:
      params.set("order[latestUploadedChapter]", "desc");
      break;
  }
}

function parseChapterSort(chapter: MangaDexChapter, fallback: number): number {
  const raw = chapter.attributes?.chapter;
  if (!raw) return fallback;
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toSourceChapter(chapter: MangaDexChapter, fallback: number): SourceChapter {
  const sort = parseChapterSort(chapter, fallback);
  const number = chapter.attributes?.chapter ?? String(sort);
  return {
    id: chapter.id,
    sort,
    number,
    title: chapter.attributes?.title?.trim() || `Chapter ${number}`,
    volume: chapter.attributes?.volume ?? null,
    language: chapter.attributes?.translatedLanguage ?? null,
    updatedAt: chapter.attributes?.updatedAt ?? chapter.attributes?.publishAt ?? null,
    externalUrl: chapter.attributes?.externalUrl ?? `https://mangadex.org/chapter/${chapter.id}`
  };
}

function normalizeAtHomeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "");
}

function buildAtHomeImageUrl(input: { baseUrl: string; mode: "data" | "data-saver"; hash: string; file: string }): string {
  return `${normalizeAtHomeBaseUrl(input.baseUrl)}/${input.mode}/${encodeURIComponent(input.hash)}/${encodeURIComponent(input.file)}`;
}

function nonEmptyStrings(input: unknown): string[] {
  return Array.isArray(input) ? input.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];
}

@Injectable()
export class MangaDexAdapter implements DiscoverSourceAdapter {
  readonly source = "mangadex";

  async search(input: DiscoverAdapterQuery): Promise<DiscoverAdapterResult> {
    const start = Date.now();
    if (input.module !== "comic") {
      return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "UNSUPPORTED_MODULE" };
    }

    const page = Math.max(1, input.page ?? 1);
    const pageSize = Math.max(1, Math.min(50, input.pageSize ?? 24));
    const params = new URLSearchParams();
    appendMangaDexParams(params, input, page, pageSize);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), getMangaDexTimeoutMs());

    try {
      const response = await fetchWithProxyFallback(`${getMangaDexBaseUrl()}/manga?${params.toString()}`, {
        headers: { accept: "application/json" },
        signal: controller.signal
      }, getMangaDexTimeoutMs());
      const latencyMs = Date.now() - start;
      if (!response.ok) {
        return { source: this.source, healthy: false, latencyMs, hits: [], errorCode: `HTTP_${response.status}` };
      }
      const payload = (await response.json()) as MangaDexCollectionResponse;
      return {
        source: this.source,
        healthy: true,
        latencyMs,
        hits: (payload.data ?? []).map(toDiscoverHit)
      };
    } catch (error) {
      const latencyMs = Date.now() - start;
      return {
        source: this.source,
        healthy: false,
        latencyMs,
        hits: [],
        errorCode: error instanceof Error && error.name === "AbortError" ? "TIMEOUT" : "NETWORK_ERROR"
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  async getBySourceItemId(input: { ownerUserId: string; module: ModuleType; sourceItemId: string }): Promise<DiscoverHit | null> {
    if (input.module !== "comic") return null;
    const id = input.sourceItemId.startsWith("mangadex-") ? input.sourceItemId.slice("mangadex-".length) : input.sourceItemId;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

    const params = new URLSearchParams();
    params.append("includes[]", "cover_art");
    params.append("includes[]", "author");
    params.append("includes[]", "artist");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), getMangaDexTimeoutMs());
    try {
      const response = await fetchWithProxyFallback(`${getMangaDexBaseUrl()}/manga/${id}?${params.toString()}`, {
        headers: { accept: "application/json" },
        signal: controller.signal
      }, getMangaDexTimeoutMs());
      if (!response.ok) return null;
      const payload = (await response.json()) as MangaDexSingleResponse;
      return payload.data ? toDiscoverHit(payload.data) : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }

  async listChapters(input: ListChaptersInput): Promise<SourceChapter[]> {
    if (input.module !== "comic") return [];
    const id = input.sourceItemId.startsWith("mangadex-") ? input.sourceItemId.slice("mangadex-".length) : input.sourceItemId;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return [];

    const requestedPage = Math.max(1, input.page ?? 1);
    const requestedPageSize = Math.max(1, Math.min(500, input.pageSize ?? 500));
    let offset = (requestedPage - 1) * requestedPageSize;
    let total = Number.POSITIVE_INFINITY;
    const chapters: MangaDexChapter[] = [];
    const languages = (process.env.MANGADEX_CHAPTER_LANGUAGES ?? "zh,zh-hk,zh-tw,en")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);

    while (offset < total && chapters.length < requestedPageSize) {
      const limit = Math.min(100, requestedPageSize - chapters.length);
      const params = new URLSearchParams();
      params.set("limit", String(limit));
      params.set("offset", String(offset));
      params.set("order[chapter]", "asc");
      params.set("order[volume]", "asc");
      for (const language of languages) {
        params.append("translatedLanguage[]", language);
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), getMangaDexTimeoutMs());
      try {
        const response = await fetchWithProxyFallback(`${getMangaDexBaseUrl()}/manga/${id}/feed?${params.toString()}`, {
          headers: { accept: "application/json" },
          signal: controller.signal
        }, getMangaDexTimeoutMs());
        if (!response.ok) return chapters.map((chapter, index) => toSourceChapter(chapter, index + 1));
        const payload = (await response.json()) as MangaDexChapterFeedResponse;
        chapters.push(...(payload.data ?? []));
        total = typeof payload.total === "number" ? payload.total : chapters.length;
        offset += limit;
      } catch {
        return chapters.map((chapter, index) => toSourceChapter(chapter, index + 1));
      } finally {
        clearTimeout(timeout);
      }
    }

    return chapters.map((chapter, index) => toSourceChapter(chapter, index + 1));
  }

  async loadChapterImages(input: { ownerUserId: string; module: ModuleType; sourceItemId: string; chapterId: string }): Promise<ChapterImages> {
    if (input.module !== "comic" || !input.chapterId.trim()) {
      throw new Error("SOURCE_CHAPTER_REQUIRED");
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), getMangaDexTimeoutMs());
    try {
      const response = await fetchWithProxyFallback(`${getMangaDexBaseUrl()}/at-home/server/${encodeURIComponent(input.chapterId)}`, {
        headers: { accept: "application/json", referer: "https://mangadex.org/" },
        signal: controller.signal
      }, getMangaDexTimeoutMs());
      if (!response.ok) {
        throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
      }
      const payload = (await response.json()) as MangaDexAtHomeResponse;
      const baseUrl = payload.baseUrl?.trim();
      const hash = payload.chapter?.hash?.trim();
      const data = nonEmptyStrings(payload.chapter?.data);
      const dataSaver = nonEmptyStrings(payload.chapter?.dataSaver);
      const mode = data.length > 0 ? "data" : "data-saver";
      const files = data.length > 0 ? data : dataSaver;

      if (!baseUrl || !hash || files.length === 0) {
        throw new Error("SOURCE_CHAPTER_IMAGES_UNAVAILABLE");
      }

      return {
        pages: files.map((file, index) => ({
          index,
          url: buildAtHomeImageUrl({ baseUrl, mode, hash, file }),
          headers: { referer: "https://mangadex.org/" }
        }))
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}
