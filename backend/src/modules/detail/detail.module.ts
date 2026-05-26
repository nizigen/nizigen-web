import { Module } from "@nestjs/common";
import { DetailController } from "@/modules/detail/controllers/detail.controller";
import { DetailService } from "@/modules/detail/services/detail.service";
import { DetailRepository } from "@/modules/detail/repositories/detail.repository";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";
import { MangaDexAdapter } from "@/modules/discover/adapters/mangadex-adapter";

@Module({
  controllers: [DetailController],
  providers: [DetailService, DetailRepository, DiscoverRepository, MangaDexAdapter]
})
export class DetailModule {}
