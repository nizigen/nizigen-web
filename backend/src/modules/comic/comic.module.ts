import { Module } from "@nestjs/common";
import { createVeneraComicSearchAdapters } from "@/modules/discover/adapters/venera-comic-search-adapter";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";
import { ComicController } from "@/modules/comic/controllers/comic.controller";
import { ComicAdapterRegistry, ComicService } from "@/modules/comic/services/comic.service";

@Module({
  controllers: [ComicController],
  providers: [
    DiscoverRepository,
    {
      provide: ComicService,
      inject: [DiscoverRepository],
      useFactory: (discoverRepo: DiscoverRepository) => {
        const registry: ComicAdapterRegistry = Object.fromEntries(
          createVeneraComicSearchAdapters(discoverRepo)
            .filter((adapter) => adapter.loadChapterImages)
            .map((adapter) => [adapter.source, adapter])
        );
        return new ComicService(registry);
      }
    }
  ]
})
export class ComicModule {}
