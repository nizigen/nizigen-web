import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import {
  DiscoverAdapterQuery,
  DiscoverAdapterResult,
  DiscoverHit,
  DiscoverSourceAdapter
} from "@/modules/discover/adapters/discover-adapter.types";
import { fetchWithProxyFallback } from "@/modules/discover/adapters/proxy-fetch";

type ComickSearchResponse = {
  data?: ComickManga[];
};

type ComickDetailResponse = {
  comic?: ComickManga;
};

type ComickManga = {
  id?: number;
  title?: string;
  slug?: string;
  hid?: string;
  description?: string | null;
  parsed_description?: string | null;
  country?: string | null;
  year?: number | null;
  status?: number | string | null;
  content_rating?: string | null;
  last_chapter?: number | string | null;
  chapter_count?: number | null;
  follow_count?: number | null;
  user_follow_count?: number | null;
  bayesian_rating?: string | number | null;
  default_thumbnail?: string | null;
  full_image_path?: string | null;
  uploaded_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  titles?: string[];
};

const COMICK_STATUS: Record<string, string> = {
  "1": "ongoing",
  "2": "completed",
  "3": "hiatus",
  "4": "paused"
};

function getComickBaseUrl(): string {
  return process.env.COMICK_BASE_URL?.trim() || "https://comick.art";
}

function getComickTimeoutMs(): number {
  const configured = Number.parseInt(process.env.COMICK_TIMEOUT_MS ?? "6000", 10);
  return Number.isNaN(configured) || configured <= 0 ? 6000 : configured;
}

function getComickHeaders(): HeadersInit {
  return {
    accept: "application/json, text/plain, */*",
    referer: `${getComickBaseUrl()}/`,
    "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome Safari"
  };
}

function parseScore(value: string | number | null | undefined): number | null {
  const parsed = typeof value === "number" ? value : Number.parseFloat(value ?? "");
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function formatComickDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

function toDiscoverHit(item: ComickManga): DiscoverHit {
  const slugOrId = item.hid ?? item.slug ?? String(item.id ?? "");
  const sourceItemId = `comick-${slugOrId}`;
  const status = item.status == null ? null : COMICK_STATUS[String(item.status)] ?? String(item.status);
  const tags = [
    item.country ? `country:${item.country}` : null,
    status ? `status:${status}` : null,
    item.content_rating ? `rating:${item.content_rating}` : null
  ].filter((tag): tag is string => Boolean(tag));

  return {
    module: "comic" as ModuleType,
    source: "comick",
    sourceItemId,
    title: item.title?.trim() || item.titles?.find(Boolean) || `Comick-${slugOrId}`,
    subtitle: item.last_chapter ? `最新 ${item.last_chapter}` : null,
    coverUrl: item.default_thumbnail ?? item.full_image_path ?? null,
    summary: item.parsed_description ?? item.description ?? null,
    tags,
    score: parseScore(item.bayesian_rating),
    releaseDate: item.year && item.year > 0 ? `${item.year}-01-01` : formatComickDate(item.created_at),
    meta: {
      comickId: item.id ?? null,
      slug: item.slug ?? null,
      hid: item.hid ?? null,
      status,
      contentRating: item.content_rating ?? null,
      chapterCount: item.chapter_count ?? null,
      followCount: item.follow_count ?? item.user_follow_count ?? null,
      updatedAt: item.updated_at ?? null,
      uploadedAt: item.uploaded_at ?? null,
      sourceUrl: item.slug ? `${getComickBaseUrl()}/comic/${item.slug}` : `${getComickBaseUrl()}/search?q=${encodeURIComponent(item.title ?? "")}`
    }
  };
}

function parseComickSourceItemId(sourceItemId: string): string | null {
  const raw = sourceItemId.startsWith("comick-") ? sourceItemId.slice("comick-".length) : sourceItemId;
  return raw.trim() || null;
}

@Injectable()
export class ComickAdapter implements DiscoverSourceAdapter {
  readonly source = "comick";

  async search(input: DiscoverAdapterQuery): Promise<DiscoverAdapterResult> {
    const start = Date.now();
    if (input.module !== "comic") {
      return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "UNSUPPORTED_MODULE" };
    }

    const keyword = input.q?.trim();
    if (!keyword) {
      return { source: this.source, healthy: true, latencyMs: Date.now() - start, hits: [] };
    }

    const page = Math.max(1, input.page ?? 1);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), getComickTimeoutMs());
    const params = new URLSearchParams({ q: keyword, page: String(page) });

    try {
      const response = await fetchWithProxyFallback(`${getComickBaseUrl()}/api/search?${params.toString()}`, {
        headers: getComickHeaders(),
        signal: controller.signal
      }, getComickTimeoutMs());
      const latencyMs = Date.now() - start;
      if (!response.ok) {
        return { source: this.source, healthy: false, latencyMs, hits: [], errorCode: `HTTP_${response.status}` };
      }
      const payload = (await response.json()) as ComickSearchResponse;
      return {
        source: this.source,
        healthy: true,
        latencyMs,
        hits: (payload.data ?? []).slice(0, Math.max(1, Math.min(50, input.pageSize ?? 24))).map(toDiscoverHit)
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
    if (input.module !== "comic") {
      return null;
    }
    const id = parseComickSourceItemId(input.sourceItemId);
    if (!id) {
      return null;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), getComickTimeoutMs());
    try {
      const response = await fetchWithProxyFallback(`${getComickBaseUrl()}/api/comic/${encodeURIComponent(id)}`, {
        headers: getComickHeaders(),
        signal: controller.signal
      }, getComickTimeoutMs());
      if (!response.ok) {
        return null;
      }
      const payload = (await response.json()) as ComickDetailResponse;
      return payload.comic ? toDiscoverHit(payload.comic) : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }
}
