import { Body, Controller, Delete, Get, Param, Post, Query } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { ParseContentModulePipe } from "@/common/pipes/parse-content-module.pipe";
import { DiscoverImportDto } from "@/modules/discover/dto/discover-import.dto";
import { DiscoverQueryDto } from "@/modules/discover/dto/discover-query.dto";
import { DiscoverService } from "@/modules/discover/services/discover.service";

@Controller("discover")
export class DiscoverController {
  constructor(private readonly service: DiscoverService) {}

  @Get(":module/imported-item")
  async resolveImportedItem(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Query("source") source: string,
    @Query("sourceItemId") sourceItemId: string
  ) {
    return {
      data: await this.service.resolveImportedItem(user.userId, module, source, sourceItemId)
    };
  }

  @Get(":module/preview-item")
  async getPreviewItem(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Query("source") source: string,
    @Query("sourceItemId") sourceItemId: string
  ) {
    return {
      data: await this.service.getPreviewItem(user.userId, module, source, sourceItemId)
    };
  }

  @Get(":module/source-favorites")
  async listSourceFavorites(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Query("source") source: string,
    @Query("folderId") folderId?: string,
    @Query("sort") sort?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string
  ) {
    return {
      data: await this.service.listSourceFavorites(user.userId, module, source, {
        folderId,
        sort,
        page: page ? Number(page) : undefined,
        pageSize: pageSize ? Number(pageSize) : undefined
      })
    };
  }

  @Get(":module/source-favorite-folders")
  async listSourceFavoriteFolders(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Query("source") source: string,
    @Query("sourceItemId") sourceItemId?: string
  ) {
    return {
      data: await this.service.listSourceFavoriteFolders(user.userId, module, source, sourceItemId)
    };
  }

  @Post(":module/source-favorite-folders")
  async createSourceFavoriteFolder(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Query("source") source: string,
    @Body("name") name?: string
  ) {
    return {
      data: await this.service.mutateSourceFavoriteFolder(user.userId, module, source, {
        name,
        action: "create"
      })
    };
  }

  @Delete(":module/source-favorite-folders")
  async deleteSourceFavoriteFolder(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Query("source") source: string,
    @Query("folderId") folderId?: string
  ) {
    return {
      data: await this.service.mutateSourceFavoriteFolder(user.userId, module, source, {
        folderId,
        action: "delete"
      })
    };
  }

  @Delete(":module/source-favorites")
  async removeSourceFavorite(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Query("source") source: string,
    @Query("sourceItemId") sourceItemId: string,
    @Query("folderId") folderId?: string
  ) {
    return {
      data: await this.service.mutateSourceFavorite(user.userId, module, source, {
        sourceItemId,
        folderId,
        action: "remove"
      })
    };
  }

  @Post(":module/source-favorites")
  async addSourceFavorite(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Query("source") source: string,
    @Query("sourceItemId") sourceItemId: string,
    @Query("folderId") folderId?: string
  ) {
    return {
      data: await this.service.mutateSourceFavorite(user.userId, module, source, {
        sourceItemId,
        folderId,
        action: "add"
      })
    };
  }

  @Get(":module")
  async search(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseContentModulePipe) module: ModuleType,
    @Query() query: DiscoverQueryDto
  ) {
    return {
      data: await this.service.search(user.userId, module, query.q, query.source, {
        tag: query.tag,
        year: query.year,
        form: query.form,
        sort: query.sort,
        page: query.page,
        pageSize: query.pageSize
      })
    };
  }

  @Post("import")
  async import(@CurrentUserCtx() user: CurrentUser, @Body() dto: DiscoverImportDto) {
    return {
      data: await this.service.import(user.userId, dto)
    };
  }
}
