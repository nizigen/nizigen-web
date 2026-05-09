import { Module } from "@nestjs/common";
import { MineModule } from "@/modules/mine/mine.module";
import { MineRepository } from "@/modules/mine/repositories/mine.repository";
import { SettingsController } from "@/modules/settings/controllers/settings.controller";
import { SettingsService } from "@/modules/settings/services/settings.service";

@Module({
  imports: [MineModule],
  controllers: [SettingsController],
  providers: [SettingsService, MineRepository]
})
export class SettingsModule {}
