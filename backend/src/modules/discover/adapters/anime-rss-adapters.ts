import { Injectable } from "@nestjs/common";
import {
  DiscoverAdapterQuery,
  DiscoverAdapterResult,
  DiscoverHit,
  DiscoverSourceAdapter
} from "@/modules/discover/adapters/discover-adapter.types";

type AnimeRssSource = "mikan" | "dmhy";

function getTimeoutMs(): number {
  const configured = Number.parseInt(process.env.ANIME_RSS_TIMEOUT_MS ?? "45000", 10);
  return Number.isNaN(configured) || configured <= 0 ? 45000 : configured;
}

function stripCdata(input: string): string {
  return input.replace(/^<!\[CDATA\[/, "").replace(/\]\]>$/, "");
}

function decodeXml(input: string): string {
  return stripCdata(input)
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'");
}

function readTag(item: string, tag: string): string | null {
  const match = item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return match ? decodeXml(match[1].trim()) : null;
}

function hashSourceId(input: string): string {
  let hash = 5381;
  for (const char of input) {
    hash = (hash * 33) ^ char.charCodeAt(0);
  }
  return Math.abs(hash >>> 0).toString(36);
}

function splitTags(title: string): string[] {
  const tags = title.match(/\[[^\]]+\]/g)?.map((tag) => tag.slice(1, -1).trim()).filter(Boolean) ?? [];
  return Array.from(new Set(tags)).slice(0, 8);
}

function parseEpisodeNumber(title: string): string | null {
  const match = title.match(/(?:^|[\s\]\[_-])(\d{1,4})(?:\s*(?:v\d+)?)?(?:$|[\s\]\[_-])/i);
  return match?.[1] ?? null;
}

function buildUrl(source: AnimeRssSource, keyword: string): string {
  if (source === "mikan") {
    return `https://mikanani.me/RSS/Search?searchstr=${encodeURIComponent(keyword)}`;
  }
  return `https://share.dmhy.org/topics/rss/rss.xml?keyword=${encodeURIComponent(keyword)}`;
}

function mapItem(source: AnimeRssSource, raw: string, module: DiscoverAdapterQuery["module"]): DiscoverHit | null {
  const title = readTag(raw, "title");
  const link = readTag(raw, "link");
  if (!title || !link) {
    return null;
  }

  const pubDate = readTag(raw, "pubDate");
  const description = readTag(raw, "description");
  const episode = parseEpisodeNumber(title);
  const tags = splitTags(title);
  const sourceItemId = `${source}-${hashSourceId(link)}`;

  return {
    module,
    source,
    sourceItemId,
    title,
    subtitle: episode ? `Episode ${episode}` : source.toUpperCase(),
    coverUrl: null,
    summary: description ?? title,
    tags,
    score: null,
    releaseDate: pubDate ? new Date(pubDate).toISOString().slice(0, 10) : null,
    meta: {
      sourceUrl: link,
      rssPubDate: pubDate,
      episode,
      origin: source
    }
  };
}

abstract class AnimeRssAdapter implements DiscoverSourceAdapter {
  abstract readonly source: AnimeRssSource;

  async search(input: DiscoverAdapterQuery): Promise<DiscoverAdapterResult> {
    const start = Date.now();
    if (input.module !== "anime") {
      return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "UNSUPPORTED_MODULE" };
    }

    const keyword = input.q?.trim();
    if (!keyword) {
      return { source: this.source, healthy: true, latencyMs: Date.now() - start, hits: [] };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), getTimeoutMs());
    try {
      const response = await fetch(buildUrl(this.source, keyword), {
        headers: { "user-agent": process.env.DISCOVER_USER_AGENT?.trim() || "nizigen-web/1.0" },
        signal: controller.signal
      });
      const latencyMs = Date.now() - start;
      if (!response.ok) {
        return { source: this.source, healthy: false, latencyMs, hits: [], errorCode: `HTTP_${response.status}` };
      }

      const text = await response.text();
      const page = Math.max(1, input.page ?? 1);
      const pageSize = Math.max(1, Math.min(50, input.pageSize ?? 24));
      const allHits = Array.from(text.matchAll(/<item>([\s\S]*?)<\/item>/gi))
        .map((match) => mapItem(this.source, match[1], input.module))
        .filter((hit): hit is DiscoverHit => hit !== null);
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

@Injectable()
export class MikanAdapter extends AnimeRssAdapter {
  readonly source = "mikan" as const;
}

@Injectable()
export class DmhyAdapter extends AnimeRssAdapter {
  readonly source = "dmhy" as const;
}
