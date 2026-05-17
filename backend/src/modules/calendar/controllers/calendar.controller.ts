import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { AxisType } from "@prisma/client";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { CalendarAdjustDto } from "@/modules/calendar/dto/calendar-adjust.dto";
import { CalendarQueryDto } from "@/modules/calendar/dto/calendar-query.dto";
import { GetWeekGridQueryDto } from "@/modules/calendar/dto/week-grid.dto";
import { CalendarService } from "@/modules/calendar/services/calendar.service";

@Controller("calendar")
export class CalendarController {
  constructor(private readonly service: CalendarService) {}

  @Get()
  async list(@CurrentUserCtx() user: CurrentUser, @Query() query: CalendarQueryDto) {
    const axis = (query.axis ?? "past") as AxisType;
    return {
      data: await this.service.list(user.userId, axis, query.date)
    };
  }

  @Get("week-grid")
  async weekGrid(
    @CurrentUserCtx() user: CurrentUser,
    @Query() query: GetWeekGridQueryDto
  ) {
    return this.service.aggregateWeekGrid({
      ownerUserId: user.userId,
      module: query.module,
      weekKey: query.week,
      tz: query.tz
    });
  }

  @Post("future/:eventId/adjust")
  async adjust(
    @CurrentUserCtx() user: CurrentUser,
    @Param("eventId", new ParseUUIDPipe({ version: "4" })) eventId: string,
    @Body() body: CalendarAdjustDto
  ) {
    return {
      data: await this.service.adjust(user.userId, eventId, body.occurAt)
    };
  }

  @Post("future/:eventId/reset")
  async reset(
    @CurrentUserCtx() user: CurrentUser,
    @Param("eventId", new ParseUUIDPipe({ version: "4" })) eventId: string
  ) {
    return {
      data: await this.service.reset(user.userId, eventId)
    };
  }
}
