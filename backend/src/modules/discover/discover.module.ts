import { Module } from "@nestjs/common";
import { AniListAdapter } from "@/modules/discover/adapters/anilist-adapter";
import { BangumiAdapter } from "@/modules/discover/adapters/bangumi-adapter";
import { IgdbAdapter } from "@/modules/discover/adapters/igdb-adapter";
import { SteamAdapter } from "@/modules/discover/adapters/steam-adapter";
import { VndbAdapter } from "@/modules/discover/adapters/vndb-adapter";
import {
  ImageSearchAdapter
} from "@/modules/discover/adapters/stub-adapters";
import { DiscoverController } from "@/modules/discover/controllers/discover.controller";
import { DiscoverService } from "@/modules/discover/services/discover.service";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";

@Module({
  controllers: [DiscoverController],
  providers: [
    DiscoverService,
    DiscoverRepository,
    BangumiAdapter,
    AniListAdapter,
    SteamAdapter,
    IgdbAdapter,
    VndbAdapter,
    ImageSearchAdapter
  ]
})
export class DiscoverModule {}
