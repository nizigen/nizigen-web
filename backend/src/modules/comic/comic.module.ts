import { Module } from "@nestjs/common";
import { join } from "node:path";
import { createVeneraComicSearchAdapters } from "@/modules/discover/adapters/venera-comic-search-adapter";
import { fetchWithProxyFallback } from "@/modules/discover/adapters/proxy-fetch";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";
import { ComicController } from "@/modules/comic/controllers/comic.controller";
import { ComicDownloadController } from "@/modules/comic/controllers/comic-download.controller";
import { ComicAdapterRegistry, ComicService } from "@/modules/comic/services/comic.service";
import { ComicPageRepository } from "@/modules/comic/repositories/comic-page.repository";
import { ComicDownloadRepository } from "@/modules/comic/repositories/comic-download.repository";
import { ComicPageStore } from "@/modules/comic/services/comic-page-store";
import { ComicDownloadService, DownloadPageFetcher } from "@/modules/comic/services/comic-download.service";

function comicPageStorageRoot(): string {
  return process.env.COMIC_PAGE_STORAGE_ROOT ?? join(process.cwd(), "data", "comic-pages");
}

function buildChapterImageRegistry(discoverRepo: DiscoverRepository): ComicAdapterRegistry {
  return Object.fromEntries(
    createVeneraComicSearchAdapters(discoverRepo)
      .filter((adapter) => adapter.loadChapterImages)
      .map((adapter) => [adapter.source, adapter])
  );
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
    ComicPageRepository,
    ComicDownloadRepository,
    {
      provide: ComicPageStore,
      inject: [ComicPageRepository],
      useFactory: (pageRepo: ComicPageRepository) => new ComicPageStore(pageRepo, comicPageStorageRoot())
    },
    {
      provide: ComicService,
      inject: [DiscoverRepository, ComicPageRepository, ComicPageStore],
      useFactory: (discoverRepo: DiscoverRepository, pageRepo: ComicPageRepository, pageStore: ComicPageStore) =>
        new ComicService(buildChapterImageRegistry(discoverRepo), pageRepo, pageStore)
    },
    {
      provide: ComicDownloadService,
      inject: [DiscoverRepository, ComicDownloadRepository, ComicPageStore],
      useFactory: (discoverRepo: DiscoverRepository, downloadRepo: ComicDownloadRepository, pageStore: ComicPageStore) => {
        const service = new ComicDownloadService({
          repo: downloadRepo,
          adapters: buildChapterImageRegistry(discoverRepo),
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
