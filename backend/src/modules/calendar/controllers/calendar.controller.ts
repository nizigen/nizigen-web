import { Controller, Get, Post, Query } from "@nestjs/common";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { GetWeekGridQueryDto } from "@/modules/calendar/dto/week-grid.dto";
import { CalendarService } from "@/modules/calendar/services/calendar.service";

@Controller("calendar")
export class CalendarController {
  constructor(private readonly service: CalendarService) {}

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

  @Get("seasonal-anime")
  async seasonalAnime(@CurrentUserCtx() user: CurrentUser) {
    return this.service.listSeasonalAnime(user.userId);
  }

  @Post("comic-updates/refresh")
  async refreshComicUpdates(@CurrentUserCtx() user: CurrentUser) {
    return this.service.refreshComicUpdates(user.userId);
  }
}
