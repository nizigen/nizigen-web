import { Injectable } from "@nestjs/common";
import { AxisType, ModuleType } from "@prisma/client";
import { PrismaService } from "@/infra/prisma/prisma.service";

@Injectable()
export class CalendarRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listEvents(ownerUserId: string, axis: AxisType, date?: string) {
    return this.prisma.calendarEvent.findMany({
      where: {
        ownerUserId,
        axis,
        deletedAt: null,
        ...(date ? { occurDate: date } : {})
      },
      orderBy: [{ occurDate: "desc" }, { occurAt: "asc" }]
    });
  }

  async findEventsInWeekRange(
    ownerUserId: string,
    module: ModuleType,
    startDate: string,
    endDate: string
  ) {
    return this.prisma.calendarEvent.findMany({
      where: {
        ownerUserId,
        axis: "future",
        module,
        deletedAt: null,
        occurDate: { gte: startDate, lte: endDate }
      },
      orderBy: [{ occurDate: "asc" }, { occurAt: "asc" }]
    });
  }

  async markAdjusted(ownerUserId: string, eventId: string, adjustedAt: Date) {
    return this.prisma.calendarEvent.updateMany({
      where: { id: eventId, ownerUserId, axis: "future", deletedAt: null },
      data: { occurAt: adjustedAt, isUserAdjusted: true }
    });
  }

  async resetAdjusted(ownerUserId: string, eventId: string) {
    return this.prisma.calendarEvent.updateMany({
      where: { id: eventId, ownerUserId, axis: "future", deletedAt: null },
      data: { isUserAdjusted: false }
    });
  }

  async listPendingOutboxDiscoverEvents(ownerUserId: string) {
    return this.prisma.outboxEvent.findMany({
      where: {
        ownerUserId,
        eventType: "discover_imported",
        status: "pending",
        deletedAt: null
      },
      orderBy: { createdAt: "asc" },
      take: 100
    });
  }

  async findCalendarEventByOutbox(ownerUserId: string, itemId: string) {
    return this.prisma.calendarEvent.findFirst({
      where: {
        ownerUserId,
        axis: "future",
        eventType: "discover_imported",
        source: "outbox",
        sourceItemId: itemId,
        deletedAt: null
      }
    });
  }

  async createCalendarEventFromOutbox(ownerUserId: string, payload: {
    module: ModuleType;
    title: string;
    itemId: string;
    occurredAt: string;
  }) {
    const occurAt = new Date(payload.occurredAt);
    return this.prisma.calendarEvent.create({
      data: {
        ownerUserId,
        axis: "future",
        module: payload.module,
        eventType: "discover_imported",
        itemId: payload.itemId,
        title: payload.title,
        occurAt,
        occurDate: occurAt.toISOString().slice(0, 10),
        source: "outbox",
        sourceItemId: payload.itemId,
        payloadJson: payload as never
      }
    });
  }

  async markOutboxDone(eventId: string) {
    return this.prisma.outboxEvent.update({
      where: { id: eventId },
      data: { status: "done" }
    });
  }
}
