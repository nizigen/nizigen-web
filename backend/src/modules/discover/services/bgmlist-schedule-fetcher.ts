import { fetchWithProxyFallback } from "@/modules/discover/adapters/proxy-fetch";

export type BgmListSchedule = {
  occurAt: string;
  episodeLabel?: string;
  provider: string;
  recurrence?: string;
  title?: string;
};

export type BgmListSeasonalAnime = {
  source: "bgmlist";
  sourceItemId: string;
  title: string;
  subtitle?: string;
  coverUrl?: string;
  summary?: string;
  airDate?: string;
  broadcastAt?: string;
  recurrence?: string;
  platform?: string;
  provider: string;
  sites: string[];
};

type BgmListSite = {
  site?: string;
  id?: string;
  begin?: string;
  broadcast?: string;
};

type BgmListItem = {
  title?: string;
  titleTranslate?: Record<string, string[]>;
  summary?: string;
  begin?: string;
  broadcast?: string;
  end?: string;
  images?: {
    large?: string;
    common?: string;
    medium?: string;
    small?: string;
  };
  sites?: BgmListSite[];
};

type BgmListResponse = {
  items?: BgmListItem[];
};

let cachedAt = 0;
let cachedItems: BgmListItem[] | null = null;

function getBgmListUrl(): string {
  return process.env.BGMLIST_ONAIR_URL?.trim() || "https://bgmlist.com/api/v1/bangumi/onair";
}

function getBgmListTimeoutMs(): number {
  const configured = Number.parseInt(process.env.BGMLIST_TIMEOUT_MS ?? "8000", 10);
  return Number.isFinite(configured) && configured > 0 ? configured : 8000;
}

function getCacheTtlMs(): number {
  const configured = Number.parseInt(process.env.BGMLIST_CACHE_TTL_MS ?? "21600000", 10);
  return Number.isFinite(configured) && configured > 0 ? configured : 21600000;
}

function userAgent(): string {
  return process.env.BGMLIST_USER_AGENT?.trim() || process.env.BANGUMI_USER_AGENT?.trim() || "nizigen-web/1.0";
}

async function fetchBgmListItems(): Promise<BgmListItem[]> {
  if (cachedItems && Date.now() - cachedAt < getCacheTtlMs()) {
    return cachedItems;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), getBgmListTimeoutMs());
  try {
    const response = await fetchWithProxyFallback(getBgmListUrl(), {
      method: "GET",
      headers: { accept: "application/json", "user-agent": userAgent() },
      signal: controller.signal
    }, getBgmListTimeoutMs());
    if (!response.ok) {
      return cachedItems ?? [];
    }

    const payload = (await response.json()) as BgmListResponse;
    cachedItems = Array.isArray(payload.items) ? payload.items : [];
    cachedAt = Date.now();
    return cachedItems;
  } catch {
    return cachedItems ?? [];
  } finally {
    clearTimeout(timer);
  }
}

function getPreferredBroadcast(item: BgmListItem): { provider: string; value: string | null } {
  const preferredSites = ["bilibili", "gamer", "gamer_hk", "muse_tw", "muse_hk", "qq", "iqiyi", "youku"];
  for (const siteName of preferredSites) {
    const site = item.sites?.find((entry) => entry.site === siteName && entry.broadcast?.trim());
    if (site?.broadcast) {
      return { provider: `bgmlist:${siteName}`, value: site.broadcast };
    }
  }

  if (item.broadcast?.trim()) {
    return { provider: "bgmlist", value: item.broadcast };
  }

  return { provider: "bgmlist", value: item.begin?.trim() || null };
}

function getPreferredTitle(item: BgmListItem): { title: string | null; subtitle?: string } {
  const zhTitle =
    item.titleTranslate?.["zh-Hans"]?.find((entry) => entry.trim()) ??
    item.titleTranslate?.["zh-Hant"]?.find((entry) => entry.trim());
  const rawTitle = item.title?.trim();
  const title = zhTitle?.trim() || rawTitle || null;
  return {
    title,
    ...(title && rawTitle && title !== rawTitle ? { subtitle: rawTitle } : {})
  };
}

function readBangumiSubjectId(item: BgmListItem): string | null {
  const subjectId = item.sites?.find((site) => site.site === "bangumi" && site.id?.trim())?.id?.trim();
  return subjectId && /^\d+$/.test(subjectId) ? subjectId : null;
}

function normalizeDate(input?: string): string | undefined {
  if (!input) {
    return undefined;
  }
  const date = parseWeeklySeed(input);
  return date ? date.toISOString().slice(0, 10) : undefined;
}

function normalizeSiteList(item: BgmListItem): string[] {
  const sites = item.sites?.map((site) => site.site?.trim()).filter((site): site is string => Boolean(site)) ?? [];
  return Array.from(new Set(sites));
}

function readCoverUrl(item: BgmListItem): string | undefined {
  return item.images?.common ?? item.images?.large ?? item.images?.medium ?? item.images?.small;
}

export function parseWeeklySeed(input: string): Date | null {
  const recurrenceMatch = /^R\/([^/]+)\/P7D$/.exec(input);
  const rawDate = recurrenceMatch?.[1] ?? input;
  const parsed = new Date(rawDate);
  return Number.isFinite(parsed.getTime()) ? parsed : null;
}

export function nextWeeklyOccurrence(seed: Date, now = new Date()): string | null {
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const next = new Date(seed);
  if (next.getTime() < now.getTime()) {
    const diff = now.getTime() - next.getTime();
    next.setTime(next.getTime() + Math.ceil(diff / weekMs) * weekMs);
  }

  return next.toISOString();
}

function findByBangumiSubjectId(items: BgmListItem[], subjectId: string): BgmListItem | null {
  return items.find((item) => item.sites?.some((site) => site.site === "bangumi" && site.id === subjectId)) ?? null;
}

export async function fetchBgmListSeasonalAnime(): Promise<BgmListSeasonalAnime[]> {
  const items = await fetchBgmListItems();
  const seasonalItems: BgmListSeasonalAnime[] = [];
  for (const item of items) {
    const subjectId = readBangumiSubjectId(item);
    const titleInfo = getPreferredTitle(item);
    if (!subjectId || !titleInfo.title) {
      continue;
    }
    const broadcast = getPreferredBroadcast(item);
    const seed = broadcast.value ? parseWeeklySeed(broadcast.value) : null;
    const broadcastAt = seed ? nextWeeklyOccurrence(seed) ?? undefined : undefined;
    const airDate = normalizeDate(item.begin);
    const sites = normalizeSiteList(item);
    const platform = sites.find((site) => site !== "bangumi");
    seasonalItems.push({
      source: "bgmlist",
      sourceItemId: `bangumi-${subjectId}`,
      title: titleInfo.title,
      ...(titleInfo.subtitle ? { subtitle: titleInfo.subtitle } : {}),
      ...(readCoverUrl(item) ? { coverUrl: readCoverUrl(item) } : {}),
      ...(item.summary?.trim() ? { summary: item.summary.trim() } : {}),
      ...(airDate ? { airDate } : {}),
      ...(broadcastAt ? { broadcastAt } : {}),
      ...(broadcast.value ? { recurrence: broadcast.value } : {}),
      ...(platform ? { platform } : {}),
      provider: broadcast.provider,
      sites
    });
  }

  return seasonalItems.sort((a, b) => {
      const aDate = a.airDate ?? "9999-12-31";
      const bDate = b.airDate ?? "9999-12-31";
      if (aDate !== bDate) {
        return aDate.localeCompare(bDate);
      }
      return a.title.localeCompare(b.title, "zh-CN");
    });
}

export async function fetchBgmListScheduleByBangumiSubject(sourceItemId: string): Promise<BgmListSchedule | null> {
  const subjectId = sourceItemId.startsWith("bangumi-") ? sourceItemId.slice("bangumi-".length) : sourceItemId;
  if (!/^\d+$/.test(subjectId)) {
    return null;
  }
  const items = await fetchBgmListItems();
  const item = findByBangumiSubjectId(items, subjectId);
  if (!item) {
    return null;
  }

  const broadcast = getPreferredBroadcast(item);
  if (!broadcast.value) {
    return null;
  }

  const seed = parseWeeklySeed(broadcast.value);
  if (!seed) {
    return null;
  }

  const occurAt = nextWeeklyOccurrence(seed);
  if (!occurAt) {
    return null;
  }

  return {
    occurAt,
    provider: broadcast.provider,
    ...(broadcast.value ? { recurrence: broadcast.value } : {}),
    title: item.titleTranslate?.["zh-Hans"]?.[0] ?? item.title
  };
}
