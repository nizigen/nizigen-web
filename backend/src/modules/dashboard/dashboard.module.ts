import { Module } from "@nestjs/common";
import { DashboardController } from "@/modules/dashboard/controllers/dashboard.controller";
import { DashboardService } from "@/modules/dashboard/services/dashboard.service";
import { DashboardRepository } from "@/modules/dashboard/repositories/dashboard.repository";

@Module({
  controllers: [DashboardController],
  providers: [DashboardService, DashboardRepository]
})
export class DashboardModule {}
