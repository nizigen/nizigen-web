import { Controller, Get, Param } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { DetailService } from "@/modules/detail/services/detail.service";

@Controller("detail")
export class DetailController {
  constructor(private readonly service: DetailService) {}

  @Get(":module/:id")
  async getDetail(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module") module: ModuleType,
    @Param("id") id: string
  ) {
    return { data: await this.service.getDetail(user.userId, module, id) };
  }
}
