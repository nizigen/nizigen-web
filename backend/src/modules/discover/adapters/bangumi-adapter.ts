import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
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

function getBangumiBaseUrl(): string {
  return process.env.BANGUMI_API_BASE_URL?.trim() || "https://api.bgm.tv";
}

function getBangumiTimeoutMs(): number {
  const configured = Number.parseInt(process.env.BANGUMI_TIMEOUT_MS ?? "6000", 10);
  if (Number.isNaN(configured) || configured <= 0) {
    return 6000;
  }
  return configured;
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
      rank: subject.rank ?? null
    }
  };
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

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), getBangumiTimeoutMs());

    try {
      const requestBody: Record<string, unknown> = {
        sort: "rank",
        filter: {
          type: [type],
          nsfw: true
        },
        offset,
        limit: pageSize
      };
      if (keyword) {
        requestBody.keyword = keyword;
      }

      const response = await fetch(`${getBangumiBaseUrl()}/v0/search/subjects`, {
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
      const subjects = payload.data ?? [];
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
}
