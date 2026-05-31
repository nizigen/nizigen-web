import { Module } from "@nestjs/common";
import { AniListAdapter } from "@/modules/discover/adapters/anilist-adapter";
import {
  AcgRipAdapter,
  BangumiMoeAdapter,
  DmhyAdapter,
  MikanAdapter,
  NyaaAdapter
} from "@/modules/discover/adapters/anime-rss-adapters";
import {
  AllAnimeAdapter,
  AnimePaheAdapter,
  GogoAnimeAdapter,
  HiAnimeAdapter
} from "@/modules/discover/adapters/anime-extension-adapters";
import { BangumiAdapter } from "@/modules/discover/adapters/bangumi-adapter";
import { ComickAdapter } from "@/modules/discover/adapters/comick-adapter";
import { IgdbAdapter } from "@/modules/discover/adapters/igdb-adapter";
import { LightNovelPubAdapter } from "@/modules/discover/adapters/lightnovelpub-adapter";
import { MangaDexAdapter } from "@/modules/discover/adapters/mangadex-adapter";
import { ComicWalkerAdapter, ShonenJumpPlusAdapter } from "@/modules/discover/adapters/public-comic-adapters";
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
    MikanAdapter,
    DmhyAdapter,
    BangumiMoeAdapter,
    NyaaAdapter,
    AcgRipAdapter,
    GogoAnimeAdapter,
    AnimePaheAdapter,
    HiAnimeAdapter,
    AllAnimeAdapter,
    MangaDexAdapter,
    ComickAdapter,
    ComicWalkerAdapter,
    ShonenJumpPlusAdapter,
    SteamAdapter,
    IgdbAdapter,
    VndbAdapter,
    LightNovelPubAdapter,
    ImageSearchAdapter
  ]
})
export class DiscoverModule {}
