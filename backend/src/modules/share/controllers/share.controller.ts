import { Controller, Get, Param, Post } from "@nestjs/common";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { Public } from "@/common/decorators/public.decorator";
import { ShareService } from "@/modules/share/services/share.service";

@Controller("share")
export class ShareController {
  constructor(private readonly service: ShareService) {}

  @Public()
  @Get("circle/:shareId")
  async getPublic(@Param("shareId") shareId: string) {
    return { data: await this.service.getPublicShare(shareId) };
  }

  @Post("circle/post/:postId/revoke")
  async revoke(@CurrentUserCtx() user: CurrentUser, @Param("postId") postId: string) {
    return { data: await this.service.revoke(user.userId, postId) };
  }
}
