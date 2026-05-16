import { Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { ParseContentModulePipe } from "@/common/pipes/parse-content-module.pipe";
import {
  CreateDetailMomentDto,
  PatchDetailFavoriteDto,
  PatchDetailProgressDto,
  PatchDetailRatingDto
} from "@/modules/detail/dto/detail-write.dto";
import { DetailService } from "@/modules/detail/services/detail.service";

@Controller("detail")
export class DetailController {
  constructor(private readonly service: DetailService) {}

  @Get(":module/:id")
  async getDetail(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Param("id") id: string
  ) {
    return { data: await this.service.getDetail(user.userId, module, id) };
  }

  @Patch(":module/:id/progress")
  async patchProgress(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Param("id") id: string,
    @Body() dto: PatchDetailProgressDto
  ) {
    return { data: await this.service.patchProgress(user.userId, module, id, dto) };
  }

  @Patch(":module/:id/rating")
  async patchRating(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Param("id") id: string,
    @Body() dto: PatchDetailRatingDto
  ) {
    return { data: await this.service.patchRating(user.userId, module, id, dto) };
  }

  @Post(":module/:id/moments")
  async createMoment(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Param("id") id: string,
    @Body() dto: CreateDetailMomentDto
  ) {
    return { data: await this.service.createMoment(user.userId, module, id, dto) };
  }

  @Patch(":module/:id/favorite")
  async patchFavorite(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Param("id") id: string,
    @Body() dto: PatchDetailFavoriteDto
  ) {
    return { data: await this.service.patchFavorite(user.userId, module, id, dto) };
  }
}
