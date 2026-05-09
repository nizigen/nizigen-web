import { Injectable } from "@nestjs/common";
import { AxisType } from "@prisma/client";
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
}
