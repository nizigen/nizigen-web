import { Injectable, NotFoundException } from "@nestjs/common";
import { AxisType } from "@prisma/client";
import { CalendarRepository } from "@/modules/calendar/repositories/calendar.repository";

@Injectable()
export class CalendarService {
  constructor(private readonly repo: CalendarRepository) {}

  async list(ownerUserId: string, axis: AxisType, date?: string) {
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
}
