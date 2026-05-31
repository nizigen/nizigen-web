import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import {
  DiscoverAdapterQuery,
  DiscoverAdapterResult,
  DiscoverHit,
  DiscoverSourceAdapter
} from "@/modules/discover/adapters/discover-adapter.types";
import { fetchWithProxyFallback } from "@/modules/discover/adapters/proxy-fetch";

type ComicWalkerSearchResponse = {
  resources?: ComicWalkerComic[];
};

type ComicWalkerTokenResponse = {
  resources?: {
    access_token?: string;
  };
};

type ComicWalkerComic = {
  id?: string | number;
  title?: string;
  thumbnail_1x1?: string;
  image_url?: string;
  authors?: Array<{ name?: string }>;
  comic_labels?: Array<{ name?: string }>;
};

type JumpGraphQlResponse = {
  data?: {
    search?: {
      pageInfo?: { hasNextPage?: boolean; endCursor?: string | null };
      edges?: Array<{
        node?: {
          __typename?: string;
          databaseId?: string | number;
          title?: string;
          description?: string;
          thumbnailUriTemplate?: string;
          latestIssue?: { thumbnailUriTemplate?: string };
          author?: { name?: string };
        };
      }>;
    };
  };
  errors?: Array<{ message?: string }>;
};

type JumpTokenResponse = {
  access_token?: string;
  user_account_id?: string | number;
};

const JUMP_SEARCH_QUERY = `query SearchResult($keyword: String!) {
  search(first: 50, keyword: $keyword, types: [SERIES,MAGAZINE_LABEL]) {
    pageInfo { hasNextPage endCursor }
    edges {
      node {
        __typename
        ... on Series { databaseId title thumbnailUriTemplate author { name } description }
        ... on MagazineLabel { databaseId title thumbnailUriTemplate latestIssue { thumbnailUriTemplate } }
      }
    }
  }
}`;

function getTimeoutMs(envKey: string): number {
  const configured = Number.parseInt(process.env[envKey] ?? "6000", 10);
  return Number.isNaN(configured) || configured <= 0 ? 6000 : configured;
}

function normalizeTemplateImage(url?: string | null): string | null {
  return url?.replace("{height}", "900").replace("{width}", "900") ?? null;
}

async function timedFetchJson<T>(url: string, init: RequestInit, timeoutMs: number): Promise<{ payload: T | null; status: number }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchWithProxyFallback(url, { ...init, signal: controller.signal }, timeoutMs);
    if (!response.ok) {
      return { payload: null, status: response.status };
    }
    return { payload: (await response.json()) as T, status: response.status };
  } finally {
    clearTimeout(timeout);
  }
}

function createDeviceId(): string {
  return Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
}

@Injectable()
export class ComicWalkerAdapter implements DiscoverSourceAdapter {
  readonly source = "comic-walker";
  private readonly apiBase = process.env.COMIC_WALKER_API_BASE_URL?.trim() || "https://mobileapp.comic-walker.com";
  private readonly apiKey = process.env.COMIC_WALKER_API_KEY?.trim() || "ytBrdQ2ZYdRQguqEusVLxQVUgakNnVht";
  private readonly appVersion = process.env.COMIC_WALKER_APP_VERSION?.trim() || "1.4.13";
  private accessToken: string | null = null;

  private get headers(): Record<string, string> {
    const headers: Record<string, string> = {
      accept: "application/json",
      "content-type": "application/json",
      host: "mobileapp.comic-walker.com",
      "x-api-environment-key": this.apiKey,
      "user-agent": `BookWalkerApp/${this.appVersion} (Android 13)`
    };
    if (this.accessToken) {
      headers.authorization = `Bearer ${this.accessToken}`;
    }
    return headers;
  }

  private async refreshToken(timeoutMs: number): Promise<boolean> {
    const { payload } = await timedFetchJson<ComicWalkerTokenResponse>(
      `${this.apiBase}/v1/users`,
      { method: "POST", headers: this.headers },
      timeoutMs
    );
    this.accessToken = payload?.resources?.access_token ?? null;
    return Boolean(this.accessToken);
  }

  private async fetchSearch(params: URLSearchParams, timeoutMs: number): Promise<{ payload: ComicWalkerSearchResponse | null; status: number }> {
    const response = await timedFetchJson<ComicWalkerSearchResponse>(
      `${this.apiBase}/v1/search/comics?${params.toString()}`,
      { headers: this.headers },
      timeoutMs
    );
    if (response.status !== 401 && response.status !== 403) {
      return response;
    }
    this.accessToken = null;
    const refreshed = await this.refreshToken(timeoutMs);
    if (!refreshed) {
      return response;
    }
    return timedFetchJson<ComicWalkerSearchResponse>(
      `${this.apiBase}/v1/search/comics?${params.toString()}`,
      { headers: this.headers },
      timeoutMs
    );
  }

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
    const pageSize = Math.max(1, Math.min(50, input.pageSize ?? 20));
    const params = new URLSearchParams({
      keyword,
      limit: String(pageSize),
      offset: String((page - 1) * pageSize)
    });

    try {
      const timeoutMs = getTimeoutMs("COMIC_WALKER_TIMEOUT_MS");
      if (!this.accessToken) {
        await this.refreshToken(timeoutMs);
      }
      const { payload, status } = await this.fetchSearch(params, timeoutMs);
      const latencyMs = Date.now() - start;
      if (!payload) {
        return { source: this.source, healthy: false, latencyMs, hits: [], errorCode: `HTTP_${status}` };
      }
      return {
        source: this.source,
        healthy: true,
        latencyMs,
        hits: (payload.resources ?? []).map((item): DiscoverHit => {
          const id = String(item.id ?? item.title ?? "");
          return {
            module: "comic" as ModuleType,
            source: this.source,
            sourceItemId: `comic-walker-${id}`,
            title: item.title?.trim() || `ComicWalker-${id}`,
            subtitle: item.authors?.map((author) => author.name).filter(Boolean).join(" / ") || null,
            coverUrl: item.thumbnail_1x1 ?? item.image_url ?? null,
            summary: null,
            tags: item.comic_labels?.map((label) => label.name).filter((label): label is string => Boolean(label)) ?? [],
            score: null,
            releaseDate: null,
            meta: { comicWalkerId: id, sourceUrl: `https://comic-walker.com/detail/${id}` }
          };
        })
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
    }
  }
}

@Injectable()
export class ShonenJumpPlusAdapter implements DiscoverSourceAdapter {
  readonly source = "shonen-jump-plus";
  private readonly apiBase = process.env.SHONEN_JUMP_PLUS_API_BASE_URL?.trim() || "https://shonenjumpplus.com/api/v1";
  private readonly deviceId = createDeviceId();
  private bearerToken: string | null = null;
  private tokenExpiresAt = 0;

  private get headers(): Record<string, string> {
    return {
      accept: "application/json",
      origin: "https://shonenjumpplus.com",
      referer: "https://shonenjumpplus.com/",
      "x-giga-device-id": this.deviceId,
      "user-agent": "ShonenJumpPlus-Android/4.0.24"
    };
  }

  private async ensureBearerToken(timeoutMs: number): Promise<boolean> {
    if (this.bearerToken && Date.now() < this.tokenExpiresAt) {
      return true;
    }
    const { payload } = await timedFetchJson<JumpTokenResponse>(
      `${this.apiBase}/user_account/access_token`,
      { method: "POST", headers: this.headers, body: "" },
      timeoutMs
    );
    this.bearerToken = payload?.access_token ?? null;
    this.tokenExpiresAt = this.bearerToken ? Date.now() + 55 * 60 * 1000 : 0;
    return Boolean(this.bearerToken);
  }

  async search(input: DiscoverAdapterQuery): Promise<DiscoverAdapterResult> {
    const start = Date.now();
    if (input.module !== "comic") {
      return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "UNSUPPORTED_MODULE" };
    }

    const keyword = input.q?.trim();
    if (!keyword) {
      return { source: this.source, healthy: true, latencyMs: Date.now() - start, hits: [] };
    }

    try {
      const timeoutMs = getTimeoutMs("SHONEN_JUMP_PLUS_TIMEOUT_MS");
      const hasToken = await this.ensureBearerToken(timeoutMs);
      if (!hasToken) {
        return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "AUTH_TOKEN_UNAVAILABLE" };
      }
      const { payload, status } = await timedFetchJson<JumpGraphQlResponse>(
        `${this.apiBase}/graphql?opname=SearchResult`,
        {
          method: "POST",
          headers: {
            ...this.headers,
            authorization: `Bearer ${this.bearerToken}`,
            "content-type": "application/json",
            "x-apollo-operation-name": "SearchResult"
          },
          body: JSON.stringify({
            operationName: "SearchResult",
            variables: { keyword },
            query: JUMP_SEARCH_QUERY
          })
        },
        timeoutMs
      );
      const latencyMs = Date.now() - start;
      if (!payload || payload.errors?.length) {
        return { source: this.source, healthy: false, latencyMs, hits: [], errorCode: payload?.errors?.[0]?.message ?? `HTTP_${status}` };
      }
      return {
        source: this.source,
        healthy: true,
        latencyMs,
        hits:
          payload.data?.search?.edges
            ?.map((edge): DiscoverHit | null => {
              const node = edge.node;
              if (!node?.databaseId) return null;
              const cover = normalizeTemplateImage(node.latestIssue?.thumbnailUriTemplate ?? node.thumbnailUriTemplate);
              return {
                module: "comic" as ModuleType,
                source: this.source,
                sourceItemId: `shonen-jump-plus-${node.databaseId}`,
                title: node.title?.trim() || `Jump-${node.databaseId}`,
                subtitle: node.author?.name ?? null,
                coverUrl: cover,
                summary: node.description ?? null,
                tags: node.author?.name ? [node.author.name] : [],
                score: null,
                releaseDate: null,
                meta: {
                  shonenJumpPlusId: String(node.databaseId),
                  kind: node.__typename ?? null,
                  sourceUrl: `https://shonenjumpplus.com/app/episode/${node.databaseId}`
                }
              };
            })
            .filter((hit): hit is DiscoverHit => Boolean(hit)) ?? []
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
    }
  }
}
