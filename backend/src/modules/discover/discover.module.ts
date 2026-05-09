import { Module } from "@nestjs/common";
import { DiscoverController } from "@/modules/discover/controllers/discover.controller";
import { DiscoverService } from "@/modules/discover/services/discover.service";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";

@Module({
  controllers: [DiscoverController],
  providers: [DiscoverService, DiscoverRepository]
})
export class DiscoverModule {}
