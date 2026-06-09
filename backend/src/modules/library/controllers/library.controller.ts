import { Body, Controller, Delete, Get, NotFoundException, Param, Post, Query } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { ParseContentModulePipe } from "@/common/pipes/parse-content-module.pipe";
import { LibraryQueryDto } from "@/modules/library/dto/library-query.dto";
import { BindLibraryFolderSourceSyncDto, CreateLibraryFolderDto, DeleteLibraryFolderDto, LibraryFolderItemsQueryDto, MoveLibraryItemsDto, RefreshLibraryItemsSourceDto, ReorderLibraryFolderItemsDto } from "@/modules/library/dto/library-folder.dto";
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

  @Get(":module/items/:itemId/folders")
  async listItemFolders(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Param("itemId") itemId: string
  ) {
    return {
      data: await this.service.listItemFolders(user.userId, module, itemId)
    };
  }

  @Post(":module/items/refresh-source")
  async refreshItemsSourceMetadata(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Body() dto: RefreshLibraryItemsSourceDto
  ) {
    return {
      data: await this.service.refreshItemsSourceMetadata(user.userId, module, dto.itemIds)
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

  @Get(":module/folders/:folderId/export")
  async exportFolder(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Param("folderId") folderId: string
  ) {
    const data = await this.service.exportFolder(user.userId, module, folderId);
    if (!data) {
      throw new NotFoundException("LIBRARY_FOLDER_NOT_FOUND");
    }
    return { data };
  }

  @Post(":module/folders/:folderId/import")
  async importFolder(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Param("folderId") folderId: string,
    @Body() payload: unknown
  ) {
    return {
      data: await this.service.importFolder(user.userId, module, folderId, payload)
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

  @Post(":module/folders/:folderId/items/reorder")
  async reorderFolderItems(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Param("folderId") folderId: string,
    @Body() dto: ReorderLibraryFolderItemsDto
  ) {
    return {
      data: await this.service.reorderFolderItems(user.userId, module, folderId, dto.itemIds)
    };
  }

  @Delete(":module/folders/:folderId/items/:itemId")
  async removeItemFromFolder(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Param("folderId") folderId: string,
    @Param("itemId") itemId: string
  ) {
    return {
      data: await this.service.removeItemFromFolder(user.userId, module, folderId, itemId)
    };
  }

  @Post(":module/folders/:folderId/source-sync")
  async bindFolderSourceSync(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Param("folderId") folderId: string,
    @Body() dto: BindLibraryFolderSourceSyncDto
  ) {
    return {
      data: await this.service.bindFolderSourceSync(user.userId, module, folderId, dto)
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
