import { Injectable } from "@nestjs/common";
import {
  DiscoverAdapterQuery,
  DiscoverAdapterResult,
  DiscoverHit,
  DiscoverSourceAdapter
} from "@/modules/discover/adapters/discover-adapter.types";
import { fetchWithProxyFallback } from "@/modules/discover/adapters/proxy-fetch";

type LightNovelPubResponse = {
  novels?: LightNovelPubNovel[];
};

type LightNovelPubNovel = {
  id?: number;
  title?: string;
  author?: string | null;
  slug?: string | null;
  rank?: number | null;
  status?: string | null;
  genres?: string[];
  cover_path?: string | null;
  latest_chapter_number?: number | null;
};

function getBaseUrl(): string {
  return process.env.LIGHTNOVELPUB_BASE_URL?.trim() || "https://lightnovelpub.org";
}

function getTimeoutMs(): number {
  const configured = Number.parseInt(process.env.LIGHTNOVELPUB_TIMEOUT_MS ?? "6000", 10);
  return Number.isNaN(configured) || configured <= 0 ? 6000 : configured;
}

function toAbsoluteUrl(path?: string | null): string | null {
  if (!path?.trim()) {
    return null;
  }
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  return `${getBaseUrl()}${path.startsWith("/") ? "" : "/"}${path}`;
}

function toHit(item: LightNovelPubNovel): DiscoverHit | null {
  if (!item.id || !item.title?.trim()) {
    return null;
  }
  const slug = item.slug?.trim() || String(item.id);
  return {
    module: "novel",
    source: "lightnovelpub",
    sourceItemId: `lightnovelpub-${slug}`,
    title: item.title.trim(),
    subtitle: item.author?.trim() || item.status || "LightNovelPub",
    coverUrl: toAbsoluteUrl(item.cover_path),
    summary: item.latest_chapter_number ? `Latest chapter: ${item.latest_chapter_number}` : null,
    tags: item.genres ?? [],
    score: typeof item.rank === "number" ? null : null,
    releaseDate: null,
    meta: {
      id: item.id,
      slug,
      rank: item.rank ?? null,
      status: item.status ?? null,
      latestChapterNumber: item.latest_chapter_number ?? null,
      sourceUrl: `${getBaseUrl()}/novel/${slug}/`
    }
  };
}

@Injectable()
export class LightNovelPubAdapter implements DiscoverSourceAdapter {
  readonly source = "lightnovelpub";

  async search(input: DiscoverAdapterQuery): Promise<DiscoverAdapterResult> {
    const start = Date.now();
    if (input.module !== "novel") {
      return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "UNSUPPORTED_MODULE" };
    }

    const keyword = input.q?.trim();
    if (!keyword) {
      return { source: this.source, healthy: true, latencyMs: Date.now() - start, hits: [] };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), getTimeoutMs());
    try {
      const url = `${getBaseUrl()}/api/search/?q=${encodeURIComponent(keyword)}&search_type=title`;
      const response = await fetchWithProxyFallback(url, {
        headers: {
          accept: "application/json",
          "user-agent": process.env.DISCOVER_USER_AGENT?.trim() || "nizigen-web/1.0"
        },
        signal: controller.signal
      }, getTimeoutMs());
      const latencyMs = Date.now() - start;
      if (!response.ok) {
        return { source: this.source, healthy: false, latencyMs, hits: [], errorCode: `HTTP_${response.status}` };
      }

      const payload = (await response.json()) as LightNovelPubResponse;
      const page = Math.max(1, input.page ?? 1);
      const pageSize = Math.max(1, Math.min(50, input.pageSize ?? 24));
      const allHits = (payload.novels ?? []).map(toHit).filter((hit): hit is DiscoverHit => hit !== null);
      const hits = allHits.slice((page - 1) * pageSize, page * pageSize);
      return { source: this.source, healthy: true, latencyMs, hits };
    } catch (error) {
      const latencyMs = Date.now() - start;
      const errorCode = error instanceof Error && error.name === "AbortError" ? "TIMEOUT" : "NETWORK_ERROR";
      return { source: this.source, healthy: false, latencyMs, hits: [], errorCode };
    } finally {
      clearTimeout(timeout);
    }
  }
}
