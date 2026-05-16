import { Controller, Get, Param, Query } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { ParseModulePipe } from "@/common/pipes/parse-module.pipe";
import { LibraryQueryDto } from "@/modules/library/dto/library-query.dto";
import { LibraryService } from "@/modules/library/services/library.service";

@Controller("library")
export class LibraryController {
  constructor(private readonly service: LibraryService) {}

  @Get(":module")
  async listByModule(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseModulePipe) module: ModuleType,
    @Query() _query: LibraryQueryDto
  ) {
    return {
      data: await this.service.getModuleCards(user.userId, module)
    };
  }
}
