import { Injectable } from "@nestjs/common";
import { execFile } from "node:child_process";
import { request } from "node:https";
import {
  DiscoverAdapterQuery,
  DiscoverAdapterResult,
  DiscoverHit,
  DiscoverSourceAdapter
} from "@/modules/discover/adapters/discover-adapter.types";

type IgdbTokenResponse = {
  access_token?: string;
  expires_in?: number;
  token_type?: string;
};

type IgdbGame = {
  id?: number;
  name?: string;
  summary?: string | null;
  first_release_date?: number | null;
  total_rating?: number | null;
  slug?: string | null;
  cover?: {
    url?: string | null;
  } | null;
  platforms?: Array<{ name?: string | null }> | null;
  game_modes?: Array<{ name?: string | null }> | null;
  genres?: Array<{ name?: string | null }> | null;
  involved_companies?: Array<{
    developer?: boolean | null;
    publisher?: boolean | null;
    company?: {
      name?: string | null;
    } | null;
  }> | null;
};

type CachedToken = {
  accessToken: string;
  expiresAt: number;
};

type JsonHttpResponse<T> = {
  statusCode: number;
  payload: T;
};

function getIgdbClientId(): string | null {
  const value = process.env.IGDB_CLIENT_ID?.trim();
  return value ? value : null;
}

function getIgdbClientSecret(): string | null {
  const value = process.env.IGDB_CLIENT_SECRET?.trim();
  return value ? value : null;
}

function getIgdbApiBaseUrl(): string {
  return process.env.IGDB_API_BASE_URL?.trim() || "https://api.igdb.com/v4";
}

function getTwitchTokenUrl(): string {
  return process.env.TWITCH_TOKEN_URL?.trim() || "https://id.twitch.tv/oauth2/token";
}

function getIgdbTimeoutMs(): number {
  const configured = Number.parseInt(process.env.IGDB_TIMEOUT_MS ?? "6000", 10);
  if (Number.isNaN(configured) || configured <= 0) {
    return 6000;
  }
  return configured;
}

function normalizeStringArray(values: Array<string | null | undefined>): string[] {
  return values.filter((value): value is string => typeof value === "string" && value.trim().length > 0);
}

function normalizeIgdbImageUrl(input?: string | null): string | null {
  if (!input) {
    return null;
  }
  if (input.startsWith("//")) {
    return `https:${input}`;
  }
  if (input.startsWith("http://") || input.startsWith("https://")) {
    return input;
  }
  return `https://${input.replace(/^\/+/, "")}`;
}

function formatUnixDate(value?: number | null): string | null {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }
  return new Date(value * 1000).toISOString().slice(0, 10);
}

function buildIgdbSourceUrl(game: IgdbGame): string | null {
  if (game.slug?.trim()) {
    return `https://www.igdb.com/games/${game.slug.trim()}`;
  }
  if (typeof game.id === "number") {
    return `https://www.igdb.com/games/${game.id}`;
  }
  return null;
}

function postJson<T>(input: {
  url: string;
  headers: Record<string, string>;
  body?: string;
  timeoutMs: number;
}): Promise<JsonHttpResponse<T>> {
  if (process.platform === "win32") {
    return new Promise((resolve, reject) => {
      const args = ["-sS", "-X", "POST", input.url];
      for (const [key, value] of Object.entries(input.headers)) {
        args.push("-H", `${key}: ${value}`);
      }
      if (input.body) {
        args.push("--data-raw", input.body);
      }

      execFile(
        "curl.exe",
        args,
        {
          timeout: input.timeoutMs,
          windowsHide: true,
          maxBuffer: 4 * 1024 * 1024
        },
        (error, stdout) => {
          if (error) {
            reject(error);
            return;
          }
          try {
            const payload = stdout.length > 0 ? (JSON.parse(stdout) as T) : ([] as T);
            resolve({
              statusCode: 200,
              payload
            });
          } catch (parseError) {
            reject(parseError);
          }
        }
      );
    });
  }

  return new Promise((resolve, reject) => {
    const target = new URL(input.url);
    const req = request(
      {
        protocol: target.protocol,
        hostname: target.hostname,
        port: target.port ? Number(target.port) : undefined,
        path: `${target.pathname}${target.search}`,
        method: "POST",
        headers: input.body
          ? {
              ...input.headers,
              "content-length": String(Buffer.byteLength(input.body))
            }
          : input.headers,
        family: 4
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });
        res.on("end", () => {
          const raw = Buffer.concat(chunks).toString("utf8");
          try {
            const payload = raw.length > 0 ? (JSON.parse(raw) as T) : ([] as T);
            resolve({
              statusCode: res.statusCode ?? 0,
              payload
            });
          } catch (error) {
            reject(error);
          }
        });
      }
    );

    req.setTimeout(input.timeoutMs, () => {
      const timeoutError = new Error("TIMEOUT");
      timeoutError.name = "TimeoutError";
      req.destroy(timeoutError);
    });
    req.on("error", reject);
    if (input.body) {
      req.write(input.body);
    }
    req.end();
  });
}

function toDiscoverHit(game: IgdbGame): DiscoverHit | null {
  if (typeof game.id !== "number" || !game.name?.trim()) {
    return null;
  }

  const involvedCompanies = game.involved_companies ?? [];
  const developers = normalizeStringArray(
    involvedCompanies
      .filter((entry) => entry.developer)
      .map((entry) => entry.company?.name ?? null)
  );
  const publishers = normalizeStringArray(
    involvedCompanies
      .filter((entry) => entry.publisher)
      .map((entry) => entry.company?.name ?? null)
  );
  const platforms = normalizeStringArray((game.platforms ?? []).map((entry) => entry.name ?? null));
  const playModes = normalizeStringArray((game.game_modes ?? []).map((entry) => entry.name ?? null));
  const tags = normalizeStringArray((game.genres ?? []).map((entry) => entry.name ?? null));

  return {
    module: "game",
    source: "igdb",
    sourceItemId: `igdb-${game.id}`,
    title: game.name.trim(),
    subtitle: developers[0] ?? "IGDB",
    coverUrl: normalizeIgdbImageUrl(game.cover?.url),
    summary: game.summary?.trim() || null,
    tags,
    score: typeof game.total_rating === "number" ? Math.round(game.total_rating) / 10 : null,
    releaseDate: formatUnixDate(game.first_release_date),
    meta: {
      igdbId: game.id,
      platforms,
      developers,
      publishers,
      playModes,
      sourceUrl: buildIgdbSourceUrl(game)
    }
  };
}

@Injectable()
export class IgdbAdapter implements DiscoverSourceAdapter {
  readonly source = "igdb";
  private tokenCache: CachedToken | null = null;

  private hasCredentials(): boolean {
    return Boolean(getIgdbClientId() && getIgdbClientSecret());
  }

  private async getAccessToken(timeoutMs: number): Promise<string> {
    const now = Date.now();
    if (this.tokenCache && this.tokenCache.expiresAt > now + 30_000) {
      return this.tokenCache.accessToken;
    }

    const clientId = getIgdbClientId();
    const clientSecret = getIgdbClientSecret();
    if (!clientId || !clientSecret) {
      throw new Error("UNCONFIGURED");
    }

    const tokenUrl = new URL(getTwitchTokenUrl());
    tokenUrl.searchParams.set("client_id", clientId);
    tokenUrl.searchParams.set("client_secret", clientSecret);
    tokenUrl.searchParams.set("grant_type", "client_credentials");

    const response = await postJson<IgdbTokenResponse>({
      url: tokenUrl.toString(),
      headers: {
        accept: "application/json"
      },
      timeoutMs
    });

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw new Error(`AUTH_HTTP_${response.statusCode}`);
    }

    const payload = response.payload;
    if (!payload.access_token || typeof payload.expires_in !== "number") {
      throw new Error("INVALID_AUTH_RESPONSE");
    }

    this.tokenCache = {
      accessToken: payload.access_token,
      expiresAt: now + payload.expires_in * 1000
    };
    return payload.access_token;
  }

  private buildQuery(input: DiscoverAdapterQuery): string {
    const limit = Math.max(1, Math.min(20, input.pageSize ?? 20));
    const offset = (Math.max(1, input.page ?? 1) - 1) * limit;
    const fields = [
      "name",
      "summary",
      "first_release_date",
      "total_rating",
      "slug",
      "cover.url",
      "platforms.name",
      "game_modes.name",
      "genres.name",
      "involved_companies.company.name",
      "involved_companies.developer",
      "involved_companies.publisher"
    ];

    const keyword = input.q?.trim();
    if (keyword) {
      const escaped = keyword.replace(/"/g, '\\"');
      return `fields ${fields.join(",")}; search "${escaped}"; limit ${limit}; offset ${offset};`;
    }

    return `fields ${fields.join(",")}; where total_rating != null; sort total_rating desc; limit ${limit}; offset ${offset};`;
  }

  async search(input: DiscoverAdapterQuery): Promise<DiscoverAdapterResult> {
    const start = Date.now();
    if (input.module !== "game") {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: "UNSUPPORTED_MODULE"
      };
    }

    if (!this.hasCredentials()) {
      return {
        source: this.source,
        healthy: false,
        latencyMs: Date.now() - start,
        hits: [],
        errorCode: "UNCONFIGURED"
      };
    }

    const timeoutMs = getIgdbTimeoutMs();

    try {
      const token = await this.getAccessToken(timeoutMs);
      const response = await postJson<IgdbGame[]>({
        url: `${getIgdbApiBaseUrl()}/games`,
        headers: {
          accept: "application/json",
          "content-type": "text/plain",
          "Client-ID": getIgdbClientId() as string,
          Authorization: `Bearer ${token}`
        },
        body: this.buildQuery(input),
        timeoutMs
      });

      const latencyMs = Date.now() - start;
      if (response.statusCode < 200 || response.statusCode >= 300) {
        const errorCode = response.statusCode === 429 ? "RATE_LIMITED" : `HTTP_${response.statusCode}`;
        return {
          source: this.source,
          healthy: false,
          latencyMs,
          hits: [],
          errorCode
        };
      }

      const payload = response.payload;
      return {
        source: this.source,
        healthy: true,
        latencyMs,
        hits: payload.map((entry) => toDiscoverHit(entry)).filter((entry): entry is DiscoverHit => entry !== null)
      };
    } catch (error) {
      const latencyMs = Date.now() - start;
      const errorCode =
        error instanceof Error && error.message === "UNCONFIGURED"
          ? "UNCONFIGURED"
          : error instanceof Error && (error.name === "TimeoutError" || error.message === "TIMEOUT")
            ? "TIMEOUT"
          : error instanceof Error && error.message.startsWith("AUTH_HTTP_")
              ? error.message
              : "NETWORK_ERROR";
      return {
        source: this.source,
        healthy: false,
        latencyMs,
        hits: [],
        errorCode
      };
    }
  }
}
