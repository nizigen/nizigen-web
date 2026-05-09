import { Module } from "@nestjs/common";
import { ShareController } from "@/modules/share/controllers/share.controller";
import { ShareService } from "@/modules/share/services/share.service";

@Module({
  controllers: [ShareController],
  providers: [ShareService]
})
export class ShareModule {}
