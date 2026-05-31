import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { getDayOfWeekKey, getCurrentIsoWeek, getWeekRange, parseIsoWeek } from "@/common/date/iso-week";
import { WeekGridDay, WeekGridItem, WeekGridResponse, WeekGridUpdateNotification } from "@/modules/calendar/dto/week-grid.dto";
import { CalendarRepository } from "@/modules/calendar/repositories/calendar.repository";
import { projectCalendarOccurrenceInRange } from "@/modules/calendar/services/calendar-schedule-projection";
import { deriveAnimeCollectionState } from "@/modules/detail/services/anime-collection-state";
import { readCalendarScheduleMeta } from "@/modules/discover/services/calendar-schedule-meta";

type ScheduledItemRow = Awaited<ReturnType<CalendarRepository["findScheduledItems"]>>[number];

@Injectable()
export class CalendarService {
  constructor(private readonly repo: CalendarRepository) {}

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
