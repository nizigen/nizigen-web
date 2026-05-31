import { fetchWithProxyFallback } from "@/modules/discover/adapters/proxy-fetch";

export type BgmListSchedule = {
  occurAt: string;
  episodeLabel?: string;
  provider: string;
  recurrence?: string;
  title?: string;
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
  begin?: string;
  broadcast?: string;
  end?: string;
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
