import { Body, Controller, Get, Param, Post, Query } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { ParseContentModulePipe } from "@/common/pipes/parse-content-module.pipe";
import { LibraryQueryDto } from "@/modules/library/dto/library-query.dto";
import { LibraryService } from "@/modules/library/services/library.service";

@Controller("library")
export class LibraryController {
  constructor(private readonly service: LibraryService) {}

  @Get("backup/export")
  async exportLibrary(@CurrentUserCtx() user: CurrentUser) {
    return {
      data: await this.service.exportLibrary(user.userId)
    };
  }

  @Post("backup/import")
  async importLibrary(@CurrentUserCtx() user: CurrentUser, @Body() payload: unknown) {
    return {
      data: await this.service.importLibrary(user.userId, payload)
    };
  }

  @Get(":module")
  async listByModule(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Query() _query: LibraryQueryDto
  ) {
    return {
      data: await this.service.getModuleCards(user.userId, module)
    };
  }
}
