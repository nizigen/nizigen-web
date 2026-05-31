import { Body, Controller, Get, Patch, Post } from "@nestjs/common";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { ComicSourceLoginDto } from "@/modules/settings/dto/comic-source-login.dto";
import { UpdateSettingsSectionDto } from "@/modules/settings/dto/update-settings.dto";
import { SettingsService } from "@/modules/settings/services/settings.service";

@Controller("settings")
export class SettingsController {
  constructor(private readonly service: SettingsService) {}

  @Get()
  async getSettings(@CurrentUserCtx() user: CurrentUser) {
    return { data: await this.service.getSettings(user.userId) };
  }

  @Patch()
  async patchSection(@CurrentUserCtx() user: CurrentUser, @Body() dto: UpdateSettingsSectionDto) {
    return { data: await this.service.patchSection(user.userId, dto) };
  }

  @Post("comic-sources/login")
  async loginComicSource(@CurrentUserCtx() user: CurrentUser, @Body() dto: ComicSourceLoginDto) {
    return { data: await this.service.loginComicSource(user.userId, dto) };
  }

  @Post("comic-sources/session-check")
  async checkComicSourceSessions(@CurrentUserCtx() user: CurrentUser) {
    return { data: await this.service.checkComicSourceSessions(user.userId) };
  }
}
