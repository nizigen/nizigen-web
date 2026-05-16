import { Injectable, NotFoundException } from "@nestjs/common";
import { AxisType, ModuleType, Prisma } from "@prisma/client";
import { CalendarRepository } from "@/modules/calendar/repositories/calendar.repository";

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

  private normalizeModule(input: Prisma.JsonValue): ModuleType | null {
    if (typeof input !== "string") {
      return null;
    }
    const valid = new Set<ModuleType>(["anime", "comic", "novel", "game", "goods", "vn"]);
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
