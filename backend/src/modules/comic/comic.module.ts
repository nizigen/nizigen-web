import { Module } from "@nestjs/common";
import { join } from "node:path";
import { createVeneraComicSearchAdapters } from "@/modules/discover/adapters/venera-comic-search-adapter";
import { MangaDexAdapter } from "@/modules/discover/adapters/mangadex-adapter";
import { fetchWithProxyFallback } from "@/modules/discover/adapters/proxy-fetch";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";
import { ComicController } from "@/modules/comic/controllers/comic.controller";
import { ComicDownloadController } from "@/modules/comic/controllers/comic-download.controller";
import { ComicAdapterRegistry, ComicService } from "@/modules/comic/services/comic.service";
import { ComicPageRepository } from "@/modules/comic/repositories/comic-page.repository";
import { ComicDownloadRepository } from "@/modules/comic/repositories/comic-download.repository";
import { ComicImageFavoriteRepository } from "@/modules/comic/repositories/comic-image-favorite.repository";
import { ComicPageStore } from "@/modules/comic/services/comic-page-store";
import { ComicDownloadService, DownloadPageFetcher } from "@/modules/comic/services/comic-download.service";
import { ComicImageFavoriteService } from "@/modules/comic/services/comic-image-favorite.service";

function comicPageStorageRoot(): string {
  return process.env.COMIC_PAGE_STORAGE_ROOT ?? join(process.cwd(), "data", "comic-pages");
}

function buildChapterImageRegistry(discoverRepo: DiscoverRepository, mangadex: MangaDexAdapter): ComicAdapterRegistry {
  return {
    [mangadex.source]: mangadex,
    ...Object.fromEntries(
      createVeneraComicSearchAdapters(discoverRepo)
        .filter((adapter) => adapter.loadChapterImages)
        .map((adapter) => [adapter.source, adapter])
    )
  };
}

const pageFetcher: DownloadPageFetcher = async (url, headers) => {
  const resp = await fetchWithProxyFallback(url, { headers });
  if (!resp.ok) {
    throw new Error(`PAGE_FETCH_FAILED_${resp.status}`);
  }
  const mimeType = resp.headers.get("content-type") ?? "image/jpeg";
  const bytes = Buffer.from(await resp.arrayBuffer());
  return { bytes, mimeType };
};

@Module({
  controllers: [ComicController, ComicDownloadController],
  providers: [
    DiscoverRepository,
    MangaDexAdapter,
    ComicPageRepository,
    ComicDownloadRepository,
    ComicImageFavoriteRepository,
    {
      provide: ComicPageStore,
      inject: [ComicPageRepository],
      useFactory: (pageRepo: ComicPageRepository) => new ComicPageStore(pageRepo, comicPageStorageRoot())
    },
    {
      provide: ComicService,
      inject: [DiscoverRepository, MangaDexAdapter, ComicPageRepository, ComicPageStore],
      useFactory: (discoverRepo: DiscoverRepository, mangadex: MangaDexAdapter, pageRepo: ComicPageRepository, pageStore: ComicPageStore) =>
        new ComicService(buildChapterImageRegistry(discoverRepo, mangadex), pageRepo, pageStore)
    },
    {
      provide: ComicImageFavoriteService,
      inject: [ComicImageFavoriteRepository],
      useFactory: (repo: ComicImageFavoriteRepository) => new ComicImageFavoriteService(repo)
    },
    {
      provide: ComicDownloadService,
      inject: [DiscoverRepository, MangaDexAdapter, ComicDownloadRepository, ComicPageStore],
      useFactory: (discoverRepo: DiscoverRepository, mangadex: MangaDexAdapter, downloadRepo: ComicDownloadRepository, pageStore: ComicPageStore) => {
        const service = new ComicDownloadService({
          repo: downloadRepo,
          adapters: buildChapterImageRegistry(discoverRepo, mangadex),
          pageStore,
          pageFetcher,
          concurrency: 2
        });
        void service
          .recoverInterrupted()
          .then(() => service.start())
          .catch(() => undefined);
        return service;
      }
    }
  ]
})
export class ComicModule {}
