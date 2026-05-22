import { Body, Controller, Get, Patch } from "@nestjs/common";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import {
  UpdateMineFavoritesDto,
  UpdateMineProfileDto,
  UpdateMineShowcaseDto,
  UpdateMineScopeDto,
  UpdateMineSharePolicyDto
} from "@/modules/mine/dto/update-mine.dto";
import { MineService } from "@/modules/mine/services/mine.service";

@Controller("mine")
export class MineController {
  constructor(private readonly service: MineService) {}

  @Get("profile")
  async getProfile(@CurrentUserCtx() user: CurrentUser) {
    return { data: await this.service.getProfile(user.userId) };
  }

  @Patch("profile")
  async patchProfile(@CurrentUserCtx() user: CurrentUser, @Body() dto: UpdateMineProfileDto) {
    return { data: await this.service.patchProfile(user.userId, dto) };
  }

  @Patch("share-policy")
  async patchShare(@CurrentUserCtx() user: CurrentUser, @Body() dto: UpdateMineSharePolicyDto) {
    return { data: await this.service.patchSharePolicy(user.userId, dto) };
  }

  @Patch("favorites")
  async patchFavorites(@CurrentUserCtx() user: CurrentUser, @Body() dto: UpdateMineFavoritesDto) {
    return { data: await this.service.patchFavorites(user.userId, dto) };
  }

  @Patch("scope")
  async patchScope(@CurrentUserCtx() user: CurrentUser, @Body() dto: UpdateMineScopeDto) {
    return { data: await this.service.patchScope(user.userId, dto) };
  }

  @Patch("showcase")
  async patchShowcase(@CurrentUserCtx() user: CurrentUser, @Body() dto: UpdateMineShowcaseDto) {
    return { data: await this.service.patchShowcase(user.userId, dto) };
  }

  @Get("share")
  async getSharePreview(@CurrentUserCtx() user: CurrentUser) {
    return { data: await this.service.getPublicPreview(user.userId) };
  }
}
