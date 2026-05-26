import { Body, Controller, Delete, Get, Param, Post, Query } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { ParseContentModulePipe } from "@/common/pipes/parse-content-module.pipe";
import { LibraryQueryDto } from "@/modules/library/dto/library-query.dto";
import { CreateLibraryFolderDto, DeleteLibraryFolderDto, LibraryFolderItemsQueryDto, MoveLibraryItemsDto } from "@/modules/library/dto/library-folder.dto";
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

  @Get(":module/folders")
  async listFolders(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType
  ) {
    return {
      data: await this.service.listFolders(user.userId, module)
    };
  }

  @Post(":module/folders")
  async createFolder(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Body() dto: CreateLibraryFolderDto
  ) {
    return {
      data: await this.service.createFolder(user.userId, module, dto)
    };
  }

  @Get(":module/folders/:folderId/items")
  async listFolderItems(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Param("folderId") folderId: string,
    @Query() query: LibraryFolderItemsQueryDto
  ) {
    return {
      data: await this.service.getFolderCards(user.userId, module, folderId, query)
    };
  }

  @Post(":module/folders/:folderId/items")
  async moveItemsToFolder(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Param("folderId") folderId: string,
    @Body() dto: MoveLibraryItemsDto
  ) {
    return {
      data: await this.service.moveItemsToFolder(user.userId, module, folderId, dto.itemIds)
    };
  }

  @Delete(":module/folders/:folderId")
  async deleteFolder(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Param("folderId") folderId: string,
    @Body() dto: DeleteLibraryFolderDto
  ) {
    return {
      data: await this.service.deleteFolder(user.userId, module, folderId, dto.cleanupReferences ?? true)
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
