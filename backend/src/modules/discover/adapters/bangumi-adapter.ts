import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { fetchWithProxyFallback } from "@/modules/discover/adapters/proxy-fetch";
import {
  DiscoverAdapterQuery,
  DiscoverAdapterResult,
  DiscoverHit,
  DiscoverSourceAdapter
} from "@/modules/discover/adapters/discover-adapter.types";

type BangumiSearchResponse = {
  data?: Array<{
    id: number;
    type?: number;
    platform?: string;
    name?: string;
    name_cn?: string;
    summary?: string;
    date?: string;
    images?: {
      large?: string;
      common?: string;
      medium?: string;
      small?: string;
      grid?: string;
    };
    tags?: Array<{ name?: string; count?: number }>;
    score?: number;
    rank?: number;
  }>;
};

type BangumiBrowseResponse = {
  data?: BangumiSearchResponse["data"];
};

type BangumiHttpMethod = "GET" | "POST";

type BangumiRequest = {
  method: BangumiHttpMethod;
  headers: Record<string, string>;
  body?: string;
  signal?: AbortSignal;
};

function mapModuleToBangumiType(module: ModuleType): number {
  switch (module) {
    case "anime":
      return 2;
    case "comic":
      return 1;
    case "game":
      return 4;
    case "novel":
      return 1;
    case "goods":
      return 1;
    default:
      return 2;
  }
}

// Bangumi type=1 ("Book") spans both manga and novel. Use the per-subject
// `platform` field to keep `discover/comic` and `discover/novel` disjoint.
// null means no platform constraint (anime / game / etc.).
function mapModuleToBangumiPlatforms(module: ModuleType): string[] | null {
  switch (module) {
    case "comic":
      return ["漫画"];
    case "novel":
      return ["小说", "轻小说"];
    default:
      return null;
  }
}

function getBangumiBaseUrl(): string {
  return process.env.BANGUMI_API_BASE_URL?.trim() || "https://api.bgm.tv";
}

function getBangumiTimeoutMs(): number {
  const configured = Number.parseInt(process.env.BANGUMI_TIMEOUT_MS ?? "8000", 10);
  if (Number.isNaN(configured) || configured <= 0) {
    return 8000;
  }
  return Math.max(1000, configured);
}

async function fetchBangumi(url: string, init: BangumiRequest): Promise<Response> {
  return fetchWithProxyFallback(url, init, getBangumiTimeoutMs());
}

function normalizeBangumiSort(input?: string): "rank" | "heat" | "score" {
  if (input === "heat" || input === "score") {
    return input;
  }
  return "rank";
}

function buildBangumiSearchFilter(
  input: DiscoverAdapterQuery,
  type: number,
  platformAllowList: string[] | null
): Record<string, unknown> {
  const filter: Record<string, unknown> = {
    type: [type],
    nsfw: true,
    ...(platformAllowList ? { platform: platformAllowList } : {})
  };
  const tag = input.tag?.trim();
  const year = input.year?.trim();
  const form = input.form?.trim();

  if (tag) {
    filter.tag = [tag];
  }
  if (/^\d{4}$/.test(year ?? "")) {
    filter.air_date = [`>=${year}-01-01`, `<${Number(year) + 1}-01-01`];
  }
  if (form) {
    filter.platform = [form];
  }

  return filter;
}

function toDiscoverHit(module: ModuleType, subject: NonNullable<BangumiSearchResponse["data"]>[number]): DiscoverHit {
  const title = subject.name_cn?.trim() || subject.name?.trim() || `Bangumi-${subject.id}`;
  return {
    module,
    source: "bangumi",
    sourceItemId: `bangumi-${subject.id}`,
    title,
    subtitle: subject.name_cn && subject.name && subject.name_cn !== subject.name ? subject.name : null,
    coverUrl: subject.images?.common ?? subject.images?.large ?? subject.images?.medium ?? subject.images?.small ?? null,
    summary: subject.summary ?? null,
    tags: (subject.tags ?? []).map((tag) => tag.name).filter((name): name is string => Boolean(name)),
    score: typeof subject.score === "number" ? subject.score : null,
    releaseDate: subject.date ?? null,
    meta: {
      bgmId: subject.id,
      bgmType: subject.type,
      rank: subject.rank ?? null,
      platform: subject.platform ?? null,
      titleCandidates: {
        ...(subject.name_cn?.trim() ? { zh: subject.name_cn.trim() } : {}),
        ...(subject.name?.trim() ? { ja: subject.name.trim() } : {})
      }
    }
  };
}

function matchesBangumiFilters(subject: NonNullable<BangumiSearchResponse["data"]>[number], input: DiscoverAdapterQuery): boolean {
  const tag = input.tag?.trim();
  const year = input.year?.trim();
  const form = input.form?.trim();
  const allowedPlatforms = mapModuleToBangumiPlatforms(input.module);
  const platform = subject.platform?.trim();

  // module-derived platform gate — keeps comic ≠ novel even though both are
  // Bangumi type=1. If the user passes an explicit `form` filter, that takes
  // precedence over the module-derived list.
  if (!form && allowedPlatforms) {
    if (!platform || !allowedPlatforms.includes(platform)) {
      return false;
    }
  }
  if (year && !subject.date?.startsWith(`${year}-`)) {
    return false;
  }
  if (form && platform !== form) {
    return false;
  }
  if (tag) {
    const hasTag = (subject.tags ?? []).some((item) => item.name?.trim() === tag);
    if (!hasTag) {
      return false;
    }
  }
  return true;
}

@Injectable()
export class BangumiAdapter implements DiscoverSourceAdapter {
  readonly source = "bangumi";

  async search(input: DiscoverAdapterQuery): Promise<DiscoverAdapterResult> {
    const start = Date.now();
    const keyword = input.q?.trim();
    const page = Math.max(1, input.page ?? 1);
    const pageSize = Math.max(1, Math.min(20, input.pageSize ?? 20));
    const offset = (page - 1) * pageSize;
    const type = mapModuleToBangumiType(input.module);
    const tag = input.tag?.trim();
    const year = input.year?.trim();
    const sort = normalizeBangumiSort(input.sort);
    const platformAllowList = mapModuleToBangumiPlatforms(input.module);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), getBangumiTimeoutMs());

    try {
      const useSearchApi = Boolean(keyword || tag || sort !== "rank");
      if (!useSearchApi) {
        const params = new URLSearchParams({
          type: String(type),
          sort,
          limit: String(pageSize),
          offset: String(offset)
        });
        if (year) {
          params.set("year", year);
        }

        const response = await fetchBangumi(`${getBangumiBaseUrl()}/v0/subjects?${params.toString()}`, {
          method: "GET",
          headers: {
            accept: "application/json",
            "user-agent": process.env.BANGUMI_USER_AGENT?.trim() || "nizigen-web/1.0"
          },
          signal: controller.signal
        });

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

        const payload = (await response.json()) as BangumiBrowseResponse;
        const subjects = (payload.data ?? []).filter((subject) => matchesBangumiFilters(subject, input));
        return {
          source: this.source,
          healthy: true,
          latencyMs,
          hits: subjects.map((subject) => toDiscoverHit(input.module, subject))
        };
      }

      const requestBody: Record<string, unknown> = {
        keyword: keyword || "",
        sort,
        filter: buildBangumiSearchFilter(input, type, platformAllowList),
        offset,
        limit: pageSize
      };

      const response = await fetchBangumi(`${getBangumiBaseUrl()}/v0/search/subjects`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "user-agent": process.env.BANGUMI_USER_AGENT?.trim() || "nizigen-web/1.0"
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal
      });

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

      const payload = (await response.json()) as BangumiSearchResponse;
      const subjects = (payload.data ?? []).filter((subject) => matchesBangumiFilters(subject, input));
      return {
        source: this.source,
        healthy: true,
        latencyMs,
        hits: subjects.map((subject) => toDiscoverHit(input.module, subject))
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

  async getBySourceItemId(input: { ownerUserId: string; module: ModuleType; sourceItemId: string }): Promise<DiscoverHit | null> {
    const subjectIdRaw = input.sourceItemId.startsWith("bangumi-") ? input.sourceItemId.slice("bangumi-".length) : input.sourceItemId;
    if (!/^\d+$/.test(subjectIdRaw)) {
      return null;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), getBangumiTimeoutMs());
    try {
      const response = await fetchBangumi(`${getBangumiBaseUrl()}/v0/subjects/${subjectIdRaw}`, {
        method: "GET",
        headers: {
          accept: "application/json",
          "user-agent": process.env.BANGUMI_USER_AGENT?.trim() || "nizigen-web/1.0"
        },
        signal: controller.signal
      });
      if (!response.ok) {
        return null;
      }

      const subject = (await response.json()) as NonNullable<BangumiSearchResponse["data"]>[number];
      if (!matchesBangumiFilters(subject, { ownerUserId: input.ownerUserId, module: input.module })) {
        return null;
      }
      return toDiscoverHit(input.module, subject);
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }
}
