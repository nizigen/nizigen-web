import { Controller, Get } from "@nestjs/common";
import { CurrentUserCtx, CurrentUser } from "@/common/decorators/current-user.decorator";
import { DashboardService } from "@/modules/dashboard/services/dashboard.service";

@Controller("dashboard")
export class DashboardController {
  constructor(private readonly service: DashboardService) {}

  @Get()
  async getDashboard(@CurrentUserCtx() user: CurrentUser) {
    return { data: await this.service.getDashboard(user.userId) };
  }
}
