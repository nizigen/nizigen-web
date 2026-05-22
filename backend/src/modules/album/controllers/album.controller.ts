import { Body, Controller, Delete, Get, Param, Post, Query } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { ParseModulePipe } from "@/common/pipes/parse-module.pipe";
import {
  AlbumListQueryDto,
  AlbumSystemQueryDto,
  CreateAlbumAssetDto,
  CreateAlbumFolderDto,
  CreateAlbumReferenceDto,
  DeleteAlbumFolderDto,
  VerifyCleanupPolicyDto
} from "@/modules/album/dto/album.dto";
import { AlbumService } from "@/modules/album/services/album.service";

@Controller("album/assets")
export class AlbumController {
  constructor(private readonly service: AlbumService) {}

  @Get()
  async list(@CurrentUserCtx() user: CurrentUser, @Query() query: AlbumListQueryDto) {
    return { data: await this.service.listPaginated(user.userId, query) };
  }

  @Get("system/:module")
  async listSystemByModule(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseModulePipe) module: ModuleType,
    @Query() query: AlbumSystemQueryDto
  ) {
    return { data: await this.service.listSystem(user.userId, module, undefined, query) };
  }

  @Get("system/:module/:itemId")
  async listSystemByItem(
    @CurrentUserCtx() user: CurrentUser,
    @Param("module", ParseModulePipe) module: ModuleType,
    @Param("itemId") itemId: string,
    @Query() query: AlbumSystemQueryDto
  ) {
    return { data: await this.service.listSystem(user.userId, module, itemId, query) };
  }

  @Get("folders/:folderId/assets")
  async listCustomFolderAssets(
    @CurrentUserCtx() user: CurrentUser,
    @Param("folderId") folderId: string,
    @Query() query: AlbumSystemQueryDto
  ) {
    return { data: await this.service.listCustomFolder(user.userId, folderId, query) };
  }

  @Get("overview")
  async overview(@CurrentUserCtx() user: CurrentUser) {
    return { data: await this.service.getOverview(user.userId) };
  }

  @Post()
  async create(@CurrentUserCtx() user: CurrentUser, @Body() dto: CreateAlbumAssetDto) {
    return { data: await this.service.create(user.userId, dto) };
  }

  @Post(":id/trash")
  async trash(@CurrentUserCtx() user: CurrentUser, @Param("id") id: string) {
    return { data: await this.service.trash(user.userId, id) };
  }

  @Post(":id/restore")
  async restore(@CurrentUserCtx() user: CurrentUser, @Param("id") id: string) {
    return { data: await this.service.restore(user.userId, id) };
  }

  @Delete(":id/purge")
  async purge(@CurrentUserCtx() user: CurrentUser, @Param("id") id: string) {
    return { data: await this.service.purge(user.userId, id) };
  }

  @Get("/folders")
  async listFolders(@CurrentUserCtx() user: CurrentUser) {
    return { data: await this.service.listFolders(user.userId) };
  }

  @Post("/folders")
  async createFolder(@CurrentUserCtx() user: CurrentUser, @Body() dto: CreateAlbumFolderDto) {
    return { data: await this.service.createFolder(user.userId, dto) };
  }

  @Delete("/folders/:folderId")
  async deleteFolder(
    @CurrentUserCtx() user: CurrentUser,
    @Param("folderId") folderId: string,
    @Body() dto: DeleteAlbumFolderDto
  ) {
    return { data: await this.service.deleteFolder(user.userId, folderId, dto) };
  }

  @Get(":id/references")
  async listReferences(@CurrentUserCtx() user: CurrentUser, @Param("id") id: string) {
    return { data: await this.service.listReferences(user.userId, id) };
  }

  @Post(":id/references")
  async createReference(
    @CurrentUserCtx() user: CurrentUser,
    @Param("id") id: string,
    @Body() dto: CreateAlbumReferenceDto
  ) {
    return { data: await this.service.createReference(user.userId, id, dto) };
  }

  @Post(":id/verify-cleanup")
  async verifyCleanup(
    @CurrentUserCtx() user: CurrentUser,
    @Param("id") id: string,
    @Body() dto: VerifyCleanupPolicyDto
  ) {
    return { data: await this.service.verifyCleanupPolicy(user.userId, id, dto) };
  }
}
