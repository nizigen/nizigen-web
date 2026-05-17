import { Injectable, NotFoundException } from "@nestjs/common";
import { AxisType, ModuleType, Prisma } from "@prisma/client";
import { getDayOfWeekKey, getCurrentIsoWeek, getWeekRange, parseIsoWeek } from "@/common/date/iso-week";
import { WeekGridDay, WeekGridItem, WeekGridResponse } from "@/modules/calendar/dto/week-grid.dto";
import { CalendarRepository } from "@/modules/calendar/repositories/calendar.repository";

type CalendarEventRow = Awaited<ReturnType<CalendarRepository["findEventsInWeekRange"]>>[number];

@Injectable()
export class CalendarService {
  constructor(private readonly repo: CalendarRepository) {}

  async list(ownerUserId: string, axis: AxisType, date?: string) {
    await this.consumeOutbox(ownerUserId);
    const rows = await this.repo.listEvents(ownerUserId, axis, date);
    return rows.map((row) => ({
      id: row.id,
      axis: row.axis,
      module: row.module,
      title: row.title,
      occurAt: row.occurAt,
      occurDate: row.occurDate,
      source: row.source,
      isUserAdjusted: row.isUserAdjusted
    }));
  }

  async aggregateWeekGrid(params: {
    ownerUserId: string;
    module: "anime" | "comic";
    weekKey?: string;
    tz?: string;
  }): Promise<WeekGridResponse> {
    await this.consumeOutbox(params.ownerUserId);
    const weekKey = params.weekKey ?? getCurrentIsoWeek();
    const { startDate, endDate } = parseIsoWeek(weekKey);
    const rows = await this.repo.findEventsInWeekRange(
      params.ownerUserId,
      params.module as ModuleType,
      startDate,
      endDate
    );

    const byDate = new Map<string, WeekGridItem[]>();
    for (const row of rows) {
      const list = byDate.get(row.occurDate) ?? [];
      list.push(this.toWeekGridItem(row));
      byDate.set(row.occurDate, list);
    }

    const days: WeekGridDay[] = getWeekRange(weekKey).map((date) => ({
      dayOfWeek: getDayOfWeekKey(date),
      date,
      items: byDate.get(date) ?? []
    }));

    return {
      data: {
        weekMeta: {
          weekKey,
          startDate,
          endDate,
          module: params.module,
          timezone: params.tz ?? "Asia/Shanghai"
        },
        days
      }
    };
  }

  async adjust(ownerUserId: string, eventId: string, occurAt: string) {
    const result = await this.repo.markAdjusted(ownerUserId, eventId, new Date(occurAt));
    if (!result.count) {
      throw new NotFoundException("NOT_FOUND");
    }
    return { eventId, adjusted: true };
  }

  async reset(ownerUserId: string, eventId: string) {
    const result = await this.repo.resetAdjusted(ownerUserId, eventId);
    if (!result.count) {
      throw new NotFoundException("NOT_FOUND");
    }
    return { eventId, reset: true };
  }

  private toWeekGridItem(row: CalendarEventRow): WeekGridItem {
    const payload = (row.payloadJson ?? {}) as Record<string, unknown>;
    const coverUrl = typeof payload.coverUrl === "string" ? payload.coverUrl : undefined;
    const episodeNumber = typeof payload.episodeNumber === "number" ? payload.episodeNumber : undefined;
    const episodeLabel = typeof payload.episodeLabel === "string" ? payload.episodeLabel : undefined;
    const itemId = row.itemId ?? undefined;
    const moduleName = row.module as "anime" | "comic";
    return {
      eventId: row.id,
      module: moduleName,
      itemId,
      title: row.title,
      coverUrl,
      occurAt: row.occurAt.toISOString(),
      occurDate: row.occurDate,
      episodeNumber,
      episodeLabel,
      mappedDetailPath: itemId ? `/detail/${moduleName}/${itemId}` : undefined,
      source: row.source,
      isUserAdjusted: row.isUserAdjusted
    };
  }

  private normalizeModule(input: Prisma.JsonValue): ModuleType | null {
    if (typeof input !== "string") {
      return null;
    }
    const valid = new Set<ModuleType>(["anime", "comic", "novel", "game", "goods"]);
    return valid.has(input as ModuleType) ? (input as ModuleType) : null;
  }

  private async consumeOutbox(ownerUserId: string) {
    const pending = await this.repo.listPendingOutboxDiscoverEvents(ownerUserId);
    for (const row of pending) {
      const payload = row.payloadJson as Record<string, unknown>;
      const itemId = typeof payload.itemId === "string" ? payload.itemId : null;
      const title = typeof payload.title === "string" ? payload.title : null;
      const occurredAt = typeof payload.occurredAt === "string" ? payload.occurredAt : null;
      const module = this.normalizeModule(payload.module as Prisma.JsonValue);

      if (!itemId || !title || !occurredAt || !module) {
        await this.repo.markOutboxDone(row.id);
        continue;
      }

      const existed = await this.repo.findCalendarEventByOutbox(ownerUserId, itemId);
      if (!existed) {
        await this.repo.createCalendarEventFromOutbox(ownerUserId, {
          module,
          title,
          itemId,
          occurredAt
        });
      }
      await this.repo.markOutboxDone(row.id);
    }
  }
}
