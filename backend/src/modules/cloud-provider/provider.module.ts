import { Module } from "@nestjs/common";
import { PrismaService } from "@/infra/prisma/prisma.service";
import { ProviderAccountController } from "@/modules/cloud-provider/controllers/provider-account.controller";
import { ProviderAccountService } from "@/modules/cloud-provider/services/provider-account.service";
import { ProviderAccountRepository } from "@/modules/cloud-provider/repositories/provider-account.repository";
import { BaiduOAuthService } from "@/modules/cloud-provider/providers/baidu/baidu-oauth.service";
import { GoogleDriveOAuthService } from "@/modules/cloud-provider/providers/google/google-drive-oauth.service";

@Module({
  controllers: [ProviderAccountController],
  providers: [ProviderAccountService, ProviderAccountRepository, BaiduOAuthService, GoogleDriveOAuthService, PrismaService],
  exports: [ProviderAccountService, BaiduOAuthService, GoogleDriveOAuthService]
})
export class CloudProviderModule {}
