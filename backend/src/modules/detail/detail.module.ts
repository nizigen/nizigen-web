import { Module } from "@nestjs/common";
import { DetailController } from "@/modules/detail/controllers/detail.controller";
import { DetailService } from "@/modules/detail/services/detail.service";
import { DetailRepository } from "@/modules/detail/repositories/detail.repository";

@Module({
  controllers: [DetailController],
  providers: [DetailService, DetailRepository]
})
export class DetailModule {}
