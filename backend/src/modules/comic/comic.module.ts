import { Module } from "@nestjs/common";
import { join } from "node:path";
import { createVeneraComicSearchAdapters } from "@/modules/discover/adapters/venera-comic-search-adapter";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";
import { ComicController } from "@/modules/comic/controllers/comic.controller";
import { ComicAdapterRegistry, ComicService } from "@/modules/comic/services/comic.service";
import { ComicPageRepository } from "@/modules/comic/repositories/comic-page.repository";
import { ComicPageStore } from "@/modules/comic/services/comic-page-store";

function comicPageStorageRoot(): string {
  return process.env.COMIC_PAGE_STORAGE_ROOT ?? join(process.cwd(), "data", "comic-pages");
}

@Module({
  controllers: [ComicController],
  providers: [
    DiscoverRepository,
    ComicPageRepository,
    {
      provide: ComicPageStore,
      inject: [ComicPageRepository],
      useFactory: (pageRepo: ComicPageRepository) => new ComicPageStore(pageRepo, comicPageStorageRoot())
    },
    {
      provide: ComicService,
      inject: [DiscoverRepository, ComicPageRepository, ComicPageStore],
      useFactory: (discoverRepo: DiscoverRepository, pageRepo: ComicPageRepository, pageStore: ComicPageStore) => {
        const registry: ComicAdapterRegistry = Object.fromEntries(
          createVeneraComicSearchAdapters(discoverRepo)
            .filter((adapter) => adapter.loadChapterImages)
            .map((adapter) => [adapter.source, adapter])
        );
        return new ComicService(registry, pageRepo, pageStore);
      }
    }
  ]
})
export class ComicModule {}
