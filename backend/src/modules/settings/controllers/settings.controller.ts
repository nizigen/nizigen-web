import { Body, Controller, Get, Patch } from "@nestjs/common";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { UpdateSettingsSectionDto } from "@/modules/settings/dto/update-settings.dto";
import { SettingsService } from "@/modules/settings/services/settings.service";

@Controller("settings")
export class SettingsController {
  constructor(private readonly service: SettingsService) {}

  @Get()
  async getSettings(@CurrentUserCtx() user: CurrentUser) {
    return { data: await this.service.getSettings(user.userId) };
  }

  @Patch("section")
  async patchSection(@CurrentUserCtx() user: CurrentUser, @Body() dto: UpdateSettingsSectionDto) {
    return { data: await this.service.patchSection(user.userId, dto) };
  }
}
