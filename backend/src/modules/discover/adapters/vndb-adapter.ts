import { Injectable } from "@nestjs/common";
import {
  DiscoverAdapterQuery,
  DiscoverAdapterResult,
  DiscoverHit,
  DiscoverSourceAdapter
} from "@/modules/discover/adapters/discover-adapter.types";
import { fetchWithProxyFallback } from "@/modules/discover/adapters/proxy-fetch";

type VndbResponse = {
  results?: VndbItem[];
};

type VndbItem = {
  id?: string;
  title?: string;
  alttitle?: string | null;
  released?: string | null;
  rating?: number | null;
  description?: string | null;
  image?: {
    url?: string | null;
  } | null;
  developers?: Array<{
    name?: string | null;
  }> | null;
};

function getVndbBaseUrl(): string {
  return process.env.VNDB_API_BASE_URL?.trim() || "https://api.vndb.org/kana";
}

function getVndbTimeoutMs(): number {
  const configured = Number.parseInt(process.env.VNDB_TIMEOUT_MS ?? "6000", 10);
  if (Number.isNaN(configured) || configured <= 0) {
    return 6000;
  }
  return configured;
}

function stripFormatting(input?: string | null): string | null {
  if (!input) {
    return null;
  }
  return input.replace(/\[\/?[a-z0-9_= -]+\]/gi, " ").replace(/\s+/g, " ").trim() || null;
}

function buildVndbSourceUrl(id?: string): string | null {
  return id?.trim() ? `https://vndb.org/${id.trim()}` : null;
}

function toDiscoverHit(item: VndbItem): DiscoverHit | null {
  if (!item.id?.trim() || !item.title?.trim()) {
    return null;
  }

  const developers = (item.developers ?? [])
    .map((entry) => entry.name?.trim())
    .filter((entry): entry is string => Boolean(entry));

  return {
    module: "novel",
    source: "vndb",
    sourceItemId: `vndb-${item.id.trim()}`,
    title: item.title.trim(),
    subtitle: item.alttitle?.trim() || developers[0] || "VNDB",
    coverUrl: item.image?.url?.trim() || null,
    summary: stripFormatting(item.description),
    tags: [],
    score: typeof item.rating === "number" ? item.rating / 10 : null,
    releaseDate: item.released?.trim() || null,
    meta: {
      vndbId: item.id.trim(),
      developers,
      platforms: [],
      publishers: [],
      playModes: [],
      sourceUrl: buildVndbSourceUrl(item.id)
    }
  };
}

@Injectable()
export class VndbAdapter implements DiscoverSourceAdapter {
  readonly source = "vndb";

  private buildBody(input: DiscoverAdapterQuery): Record<string, unknown> {
    const limit = Math.max(1, Math.min(20, input.pageSize ?? 20));
    const keyword = input.q?.trim();

    return {
      filters: keyword ? ["search", "=", keyword] : ["has_description", "=", 1],
      fields: "title, alttitle, released, rating, description, image.url, developers{name}",
      sort: keyword ? "searchrank" : "rating",
      reverse: !keyword,
      results: limit,
      page: Math.max(1, input.page ?? 1)
    };
  }

  async search(input: DiscoverAdapterQuery): Promise<DiscoverAdapterResult> {
    const start = Date.now();
    if (input.module !== "game" && input.module !== "novel") {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: "UNSUPPORTED_MODULE"
      };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), getVndbTimeoutMs());

    try {
      const response = await fetchWithProxyFallback(`${getVndbBaseUrl()}/vn`, {
        method: "POST",
        headers: {
          accept: "application/json",
          "content-type": "application/json"
        },
        body: JSON.stringify(this.buildBody(input)),
        signal: controller.signal
      }, getVndbTimeoutMs());

      const latencyMs = Date.now() - start;
      if (!response.ok) {
        const errorCode = response.status === 429 ? "RATE_LIMITED" : `HTTP_${response.status}`;
        return {
          source: this.source,
          healthy: false,
          latencyMs,
          hits: [],
          errorCode
        };
      }

      const payload = (await response.json()) as VndbResponse;
      return {
        source: this.source,
        healthy: true,
        latencyMs,
        hits: (payload.results ?? []).map((entry) => toDiscoverHit(entry)).filter((entry): entry is DiscoverHit => entry !== null)
      };
    } catch (error) {
      const latencyMs = Date.now() - start;
      const errorCode = error instanceof Error && error.name === "AbortError" ? "TIMEOUT" : "NETWORK_ERROR";
      return {
        source: this.source,
        healthy: false,
        latencyMs,
        hits: [],
        errorCode
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}
