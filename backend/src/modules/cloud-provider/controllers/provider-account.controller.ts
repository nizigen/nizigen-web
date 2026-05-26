import { Body, Controller, Delete, Get, Param, Post, Query, Redirect } from "@nestjs/common";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { ProviderAccountService } from "@/modules/cloud-provider/services/provider-account.service";
import { DownloadTextDto, ListFilesDto, PollTokenDto, StartAuthDto, UploadTextDto, WebDavSyncDto } from "@/modules/cloud-provider/dto/provider-account.dto";

@Controller("providers")
export class ProviderAccountController {
  constructor(private readonly service: ProviderAccountService) {}

  @Get("accounts")
  async listAccounts(@CurrentUserCtx() user: CurrentUser) {
    return { data: await this.service.listAccounts(user.userId) };
  }

  @Post("auth/start")
  async startAuth(@CurrentUserCtx() user: CurrentUser, @Body() dto: StartAuthDto) {
    return { data: await this.service.startAuth(user.userId, dto.providerType) };
  }

  @Post("auth/poll")
  async pollToken(@CurrentUserCtx() user: CurrentUser, @Body() dto: PollTokenDto) {
    return { data: await this.service.pollToken(user.userId, dto.providerType, dto.deviceCode) };
  }

  @Get("oauth/google-drive/callback")
  @Redirect()
  async googleDriveCallback(@Query("code") code?: string, @Query("state") state?: string, @Query("error") error?: string) {
    if (error) {
      return { url: `http://localhost:3000/settings?tab=cloudStorage&googleDrive=error&reason=${encodeURIComponent(error)}` };
    }
    return { url: await this.service.handleGoogleDriveCallback(code, state) };
  }

  @Delete("accounts/:providerType")
  async unlinkAccount(@CurrentUserCtx() user: CurrentUser, @Param("providerType") providerType: string) {
    return { data: await this.service.unlinkAccount(user.userId, providerType) };
  }

  @Post("accounts/:providerType/test")
  async testConnection(@CurrentUserCtx() user: CurrentUser, @Param("providerType") providerType: string) {
    return { data: await this.service.testConnection(user.userId, providerType) };
  }

  @Get("accounts/:providerType/files")
  async listFiles(@CurrentUserCtx() user: CurrentUser, @Param("providerType") providerType: string, @Query() query: ListFilesDto) {
    return { data: await this.service.listFiles(user.userId, providerType, query.dir ?? "/") };
  }

  @Post("accounts/:providerType/files/upload-text")
  async uploadText(
    @CurrentUserCtx() user: CurrentUser,
    @Param("providerType") providerType: string,
    @Body() dto: UploadTextDto
  ) {
    return { data: await this.service.uploadText(user.userId, providerType, dto.path, dto.content) };
  }

  @Post("accounts/:providerType/files/download-text")
  async downloadText(
    @CurrentUserCtx() user: CurrentUser,
    @Param("providerType") providerType: string,
    @Body() dto: DownloadTextDto
  ) {
    return { data: { content: await this.service.downloadText(user.userId, providerType, dto.path) } };
  }

  @Post("webdav/upload-text")
  async uploadWebDavText(@Body() dto: WebDavSyncDto) {
    return {
      data: await this.service.uploadWebDav({
        endpoint: dto.endpoint,
        username: dto.username,
        password: dto.password,
        path: dto.path,
        content: dto.content ?? ""
      })
    };
  }

  @Post("webdav/download-text")
  async downloadWebDavText(@Body() dto: WebDavSyncDto) {
    return {
      data: {
        content: await this.service.downloadWebDav({
          endpoint: dto.endpoint,
          username: dto.username,
          password: dto.password,
          path: dto.path
        })
      }
    };
  }
}
