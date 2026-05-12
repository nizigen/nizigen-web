import { Body, Controller, Delete, Get, Param, Post, Query } from "@nestjs/common";
import { CurrentUser, CurrentUserCtx } from "@/common/decorators/current-user.decorator";
import { ProviderAccountService } from "@/modules/cloud-provider/services/provider-account.service";
import { StartAuthDto, PollTokenDto, UpdateProviderLabelDto, ListFilesDto } from "@/modules/cloud-provider/dto/provider-account.dto";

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
}
