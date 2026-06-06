import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { getDayOfWeekKey, getCurrentIsoWeek, getWeekRange, parseIsoWeek } from "@/common/date/iso-week";
import { SeasonalAnimeResponse, WeekGridDay, WeekGridItem, WeekGridResponse, WeekGridUpdateNotification } from "@/modules/calendar/dto/week-grid.dto";
import { CalendarRepository } from "@/modules/calendar/repositories/calendar.repository";
import { projectCalendarOccurrenceInRange } from "@/modules/calendar/services/calendar-schedule-projection";
import { deriveAnimeCollectionState } from "@/modules/detail/services/anime-collection-state";
import { normalizeChapterTitle } from "@/modules/detail/services/chapter-title-normalization";
import { MangaDexAdapter } from "@/modules/discover/adapters/mangadex-adapter";
import { createVeneraComicSearchAdapters } from "@/modules/discover/adapters/venera-comic-search-adapter";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";
import { ListChaptersInput, SourceChapter } from "@/modules/discover/adapters/discover-adapter.types";
import { fetchBgmListSeasonalAnime, type BgmListSeasonalAnime } from "@/modules/discover/services/bgmlist-schedule-fetcher";
import { fetchWithProxyFallback } from "@/modules/discover/adapters/proxy-fetch";
import { readCalendarScheduleMeta, summarizeComicChapterUpdates } from "@/modules/discover/services/calendar-schedule-meta";

type ScheduledItemRow = Awaited<ReturnType<CalendarRepository["findScheduledItems"]>>[number];

type BangumiSeasonalSubject = {
  summary?: string | null;
  images?: {
    large?: string;
    common?: string;
    medium?: string;
    small?: string;
    grid?: string;
  } | null;
};

function getSeasonalPreviewLimit(): number {
  const configured = Number.parseInt(process.env.BGMLIST_SEASONAL_PREVIEW_LIMIT ?? "12", 10);
  return Number.isFinite(configured) && configured > 0 ? Math.min(configured, 48) : 12;
}

function getSeasonalPreviewTimeoutMs(): number {
  const configured = Number.parseInt(process.env.BGMLIST_SEASONAL_PREVIEW_TIMEOUT_MS ?? "900", 10);
  return Number.isFinite(configured) && configured > 0 ? Math.min(configured, 3000) : 900;
}

function getComicRefreshLimit(): number {
  const configured = Number.parseInt(process.env.CALENDAR_COMIC_REFRESH_LIMIT ?? "5", 10);
  return Number.isFinite(configured) && configured > 0 ? Math.min(configured, 24) : 5;
}

function getBangumiBaseUrl(): string {
  return process.env.BANGUMI_API_BASE_URL?.trim() || "https://api.bgm.tv";
}

function bangumiUserAgent(): string {
  return process.env.BANGUMI_USER_AGENT?.trim() || "nizigen-web/1.0";
}

function parseBangumiSourceItemId(sourceItemId: string): string | null {
  const raw = sourceItemId.startsWith("bangumi-") ? sourceItemId.slice("bangumi-".length) : sourceItemId;
  return /^\d+$/.test(raw) ? raw : null;
}

function pickSubjectCover(images: BangumiSeasonalSubject["images"]): string | undefined {
  if (!images) {
    return undefined;
  }
  return images.common ?? images.large ?? images.medium ?? images.grid ?? images.small;
}

function normalizeSourceChapters(chapters: SourceChapter[]): SourceChapter[] {
  const sorted = chapters
    .map((chapter, index) => ({
      ...chapter,
      sort: Number.isFinite(chapter.sort) ? chapter.sort : index + 1,
      title: chapter.title?.trim() || `Chapter ${index + 1}`
    }))
    .map((chapter) => ({
      ...chapter,
      titleNormalized: normalizeChapterTitle({
        title: chapter.title,
        number: chapter.number,
        sort: chapter.sort
      })
    }))
    .sort((a, b) => a.sort - b.sort || a.title.localeCompare(b.title, "zh-CN"));
  const seen = new Set<string>();
  const unique: SourceChapter[] = [];
  for (const chapter of sorted) {
    const key = Number.isFinite(chapter.sort) ? `sort:${chapter.sort}` : `id:${chapter.id}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    unique.push(chapter);
  }
  return unique;
}

async function fetchBangumiSeasonalSubject(sourceItemId: string): Promise<Pick<BgmListSeasonalAnime, "coverUrl" | "summary"> | null> {
  const subjectId = parseBangumiSourceItemId(sourceItemId);
  if (!subjectId) {
    return null;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), getSeasonalPreviewTimeoutMs());
  try {
    const response = await fetchWithProxyFallback(`${getBangumiBaseUrl()}/v0/subjects/${subjectId}`, {
      method: "GET",
      headers: { accept: "application/json", "user-agent": bangumiUserAgent() },
      signal: controller.signal
    }, getSeasonalPreviewTimeoutMs());
    if (!response.ok) {
      return null;
    }
    const subject = (await response.json()) as BangumiSeasonalSubject;
    const coverUrl = pickSubjectCover(subject.images);
    const summary = subject.summary?.trim();
    return {
      ...(coverUrl ? { coverUrl } : {}),
      ...(summary ? { summary } : {})
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function enrichSeasonalPreviews(items: BgmListSeasonalAnime[]): Promise<BgmListSeasonalAnime[]> {
  const limit = getSeasonalPreviewLimit();
  const next = [...items];
  const targets = next.slice(0, limit);
  const chunkSize = 6;
  for (let index = 0; index < targets.length; index += chunkSize) {
    const chunk = targets.slice(index, index + chunkSize);
    const previews = await Promise.allSettled(
      chunk.map((item) => (item.coverUrl && item.summary ? Promise.resolve(null) : fetchBangumiSeasonalSubject(item.sourceItemId)))
    );
    previews.forEach((preview, offset) => {
      if (preview.status !== "fulfilled" || !preview.value) {
        return;
      }
      const itemIndex = index + offset;
      const current = next[itemIndex];
      if (!current) {
        return;
      }
      next[itemIndex] = {
        ...current,
        ...(current.coverUrl ? {} : preview.value.coverUrl ? { coverUrl: preview.value.coverUrl } : {}),
        ...(current.summary ? {} : preview.value.summary ? { summary: preview.value.summary } : {})
      };
    });
  }
  return next;
}

@Injectable()
export class CalendarService {
  private readonly chapterAdapters: Record<string, { listChapters(input: ListChaptersInput): Promise<SourceChapter[]> }> = {};

  constructor(
    private readonly repo: CalendarRepository,
    discoverRepo?: DiscoverRepository,
    mangadex?: MangaDexAdapter
  ) {
    if (mangadex) {
      this.chapterAdapters[mangadex.source] = mangadex;
    }
    if (discoverRepo) {
      for (const adapter of createVeneraComicSearchAdapters(discoverRepo)) {
        if (adapter.source === "copy-manga" || adapter.source === "baozi") {
          this.chapterAdapters[adapter.source] = adapter;
        }
      }
    }
  }

  async refreshComicUpdates(ownerUserId: string) {
    const rows = (await this.repo.findScheduledItems(ownerUserId, "comic" as ModuleType)).slice(0, getComicRefreshLimit());
    let checked = 0;
    let refreshed = 0;
    let unsupported = 0;
    let failed = 0;

    for (const row of rows) {
      if (!row.source || !row.sourceItemId) {
        unsupported += 1;
        continue;
      }
      const adapter = this.chapterAdapters[row.source];
      if (!adapter) {
        unsupported += 1;
        continue;
      }
      checked += 1;
      try {
        const chapters = await adapter.listChapters({
          ownerUserId,
          module: "comic" as ModuleType,
          sourceItemId: row.sourceItemId,
          page: 1,
          pageSize: 100
        });
        const normalized = normalizeSourceChapters(chapters);
        const syncedAt = new Date().toISOString();
        const chapterMetadata = {
          source: row.source,
          syncedAt,
          page: 1,
          pageSize: 100,
          hasMore: chapters.length >= 100,
          total: normalized.length,
          items: normalized
        };
        const latestUpdate = summarizeComicChapterUpdates({ chapters: chapterMetadata });
        const summaryPatch = latestUpdate
          ? {
              datetimeUpdated: latestUpdate.occurAt,
              ...(latestUpdate.episodeLabel ? { lastChapter: latestUpdate.episodeLabel } : {}),
              ...(latestUpdate.provider ? { sourceProvider: latestUpdate.provider } : {})
            }
          : {};
        await this.repo.patchItemMetadata(ownerUserId, row.id, {
          chapters: chapterMetadata,
          ...summaryPatch
        });
        refreshed += 1;
      } catch {
        failed += 1;
      }
    }

    return { checked, refreshed, unsupported, failed };
  }

  async listSeasonalAnime(ownerUserId: string): Promise<SeasonalAnimeResponse> {
    const items = await enrichSeasonalPreviews(await fetchBgmListSeasonalAnime());
    const imported = await this.repo.findImportedItemIds(
      ownerUserId,
      "anime" as ModuleType,
      "bangumi",
      items.map((item) => item.sourceItemId)
    );

    return {
      data: {
        source: "bgmlist",
        items: items.map((item) => ({
          ...item,
          ...(imported.get(item.sourceItemId) ? { importedItemId: imported.get(item.sourceItemId) } : {})
        })),
        sourceCandidates: [
          {
            id: "bgmlist",
            label: "bgmlist",
            role: "active",
            href: "https://bgmlist.com/"
          },
          {
            id: "yuc",
            label: "Yuc 新番表",
            role: "reference",
            href: "https://yuc.wiki/"
          },
          {
            id: "hazx",
            label: "Hazx 新番表",
            role: "reference",
            href: "https://xf.hmacg.cn/"
          }
        ]
      }
    };
  }

  async aggregateWeekGrid(params: {
    ownerUserId: string;
    module: "anime" | "comic";
    weekKey?: string;
    tz?: string;
  }): Promise<WeekGridResponse> {
    const weekKey = params.weekKey ?? getCurrentIsoWeek();
    const { startDate, endDate } = parseIsoWeek(weekKey);
    const rows = await this.repo.findScheduledItems(params.ownerUserId, params.module as ModuleType);

    const byDate = new Map<string, WeekGridItem[]>();
    for (const row of rows) {
      const item = this.toWeekGridItem(row, startDate, endDate);
      if (!item) {
        continue;
      }
      const list = byDate.get(item.occurDate) ?? [];
      list.push(item);
      byDate.set(item.occurDate, list);
    }

    const days: WeekGridDay[] = getWeekRange(weekKey).map((date) => ({
      dayOfWeek: getDayOfWeekKey(date),
      date,
      items: byDate.get(date) ?? []
    }));
    const notifications = this.buildUpdateNotifications(days.flatMap((day) => day.items));

    return {
      data: {
        weekMeta: {
          weekKey,
          startDate,
          endDate,
          module: params.module,
          timezone: params.tz ?? "Asia/Shanghai"
        },
        days,
        notifications
      }
    };
  }

  private toWeekGridItem(
    row: ScheduledItemRow,
    startDate: string,
    endDate: string
  ): WeekGridItem | null {
    const moduleName = row.module as "anime" | "comic";
    const schedule = readCalendarScheduleMeta(row.metadata, { sourceUpdates: moduleName === "comic" });
    if (!schedule) {
      return null;
    }

    const recurrence = schedule.recurrence;
    const projected = projectCalendarOccurrenceInRange({
      occurAt: schedule.occurAt,
      recurrence,
      startDate,
      endDate
    });
    if (!projected) {
      return null;
    }
    const progress = row.progressRecords?.[0];
    const collectionState = moduleName === "anime"
      ? deriveAnimeCollectionState({
          status: row.status,
          progressCurrent: progress?.current ?? 0,
          totalEpisodes: progress?.total ?? null,
          hasFutureAiring: true
        })
      : undefined;

    return {
      eventId: `item-${row.id}`,
      module: moduleName,
      itemId: row.id,
      title: row.title,
      coverUrl: row.coverUrl ?? undefined,
      occurAt: projected.occurAt,
      occurDate: projected.occurDate,
      episodeNumber: schedule.episodeNumber,
      episodeLabel: schedule.episodeLabel,
      recurrence,
      mappedDetailPath: `/detail/${moduleName}/${row.id}`,
      source: row.source ?? "metadata",
      scheduleProvider: schedule.provider,
      collectionState,
      isUserAdjusted: false
    };
  }

  private buildUpdateNotifications(items: WeekGridItem[]): WeekGridResponse["data"]["notifications"] {
    const notifications: WeekGridUpdateNotification[] = items
      .map((item) => ({
        id: `update-${item.eventId}-${item.occurDate}-${item.episodeLabel ?? "latest"}`,
        module: item.module,
        itemId: item.itemId,
        title: item.title,
        coverUrl: item.coverUrl,
        source: item.scheduleProvider ?? item.source,
        occurAt: item.occurAt,
        occurDate: item.occurDate,
        episodeLabel: item.episodeLabel,
        message: item.episodeLabel ? `${item.title} 更新到 ${item.episodeLabel}` : `${item.title} 有更新`,
        mappedDetailPath: item.mappedDetailPath,
        read: false
      }))
      .sort((a, b) => a.occurAt.localeCompare(b.occurAt));

    return {
      total: notifications.length,
      unread: notifications.filter((item) => !item.read).length,
      items: notifications
    };
  }
}
