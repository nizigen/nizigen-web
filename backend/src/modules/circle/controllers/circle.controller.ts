import { Body, Controller, Delete, Get, Param, Patch, Post } from "@nestjs/common";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { CreateCirclePostDto, CreateCircleShareDto, PatchCirclePostDto } from "@/modules/circle/dto/circle-post.dto";
import { CircleService } from "@/modules/circle/services/circle.service";

@Controller("circle/posts")
export class CircleController {
  constructor(private readonly service: CircleService) {}

  @Get()
  async list(@CurrentUserCtx() user: CurrentUser) {
    return { data: await this.service.list(user.userId) };
  }

  @Post()
  async create(@CurrentUserCtx() user: CurrentUser, @Body() dto: CreateCirclePostDto) {
    return { data: await this.service.create(user.userId, dto) };
  }

  @Delete(":id")
  async remove(@CurrentUserCtx() user: CurrentUser, @Param("id") id: string) {
    return { data: await this.service.remove(user.userId, id) };
  }

  @Patch(":id")
  async patch(@CurrentUserCtx() user: CurrentUser, @Param("id") id: string, @Body() dto: PatchCirclePostDto) {
    return { data: await this.service.patch(user.userId, id, dto) };
  }

  @Post(":id/share")
  async share(
    @CurrentUserCtx() user: CurrentUser,
    @Param("id") id: string,
    @Body() dto: CreateCircleShareDto
  ) {
    return { data: await this.service.createShare(user.userId, id, dto) };
  }
}
