import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { ChapterImagePage, DiscoverSourceAdapter } from "@/modules/discover/adapters/discover-adapter.types";

export type ComicChapterImagesAdapter = Pick<DiscoverSourceAdapter, "source"> &
  Required<Pick<DiscoverSourceAdapter, "loadChapterImages">>;

export type ComicAdapterRegistry = Record<string, Pick<DiscoverSourceAdapter, "source" | "loadChapterImages">>;

export interface LocalPageRepo {
  listLocalPages?(input: {
    ownerUserId: string;
    itemId: string;
    chapterId: string;
  }): Promise<Array<{ pageIndex: number }>>;
  getLocalPage(input: {
    ownerUserId: string;
    itemId: string;
    chapterId: string;
    pageIndex: number;
  }): Promise<{ storageKey: string; mimeType: string } | null>;
}

export interface LocalPageBytesReader {
  readPage(storageKey: string): Promise<Buffer | null>;
}

export type LocalPage = { bytes: Buffer; mimeType: string };

export type LocalPageInput = { itemId: string; chapterId: string; page: number };

export type ChapterManifestInput = {
  source?: string;
  sourceItemId?: string;
  itemId?: string;
  chapterId: string;
};

export type SourceChapterManifestInput = {
  source: string;
  sourceItemId: string;
  chapterId: string;
};

export type ChapterImageInput = SourceChapterManifestInput & {
  page: number;
};

export type ChapterManifestPage = {
  index: number;
  imageUrl: string;
};

export type ChapterManifest = {
  pages: ChapterManifestPage[];
};

type CachedChapterPages = {
  expiresAt: number;
  pages: ChapterImagePage[];
};

const STABLE_CHAPTER_IMAGE_ERRORS = new Set([
  "COPY_MANGA_DEVICE_RESTRICTED",
  "SOURCE_CHAPTER_IMAGES_UNAVAILABLE",
  "SOURCE_CHAPTER_IMAGES_NOT_SUPPORTED",
  "SOURCE_CHAPTER_REQUIRED"
]);

const SOURCE_PAGE_CACHE_TTL_MS = 2 * 60 * 1000;

function buildOnlineImageUrl(input: SourceChapterManifestInput, page: number): string {
  const params = new URLSearchParams({
    source: input.source,
    sourceItemId: input.sourceItemId,
    chapterId: input.chapterId,
    page: String(page)
  });
  return `/api/v1/comic/image?${params.toString()}`;
}

function buildLocalImageUrl(input: { itemId: string; chapterId: string }, page: number): string {
  const params = new URLSearchParams({
    itemId: input.itemId,
    chapterId: input.chapterId,
    page: String(page)
  });
  return `/api/v1/comic/image?${params.toString()}`;
}

function cloneChapterPages(pages: ChapterImagePage[]): ChapterImagePage[] {
  return pages.map((page) => ({
    ...page,
    ...(page.headers ? { headers: { ...page.headers } } : {})
  }));
}

function buildChapterPageCacheKey(ownerUserId: string, input: SourceChapterManifestInput): string {
  return JSON.stringify([ownerUserId, input.source, input.sourceItemId, input.chapterId]);
}

@Injectable()
export class ComicService {
  private readonly sourcePageCache = new Map<string, CachedChapterPages>();

  constructor(
    private readonly adapters: ComicAdapterRegistry,
    private readonly localPageRepo?: LocalPageRepo,
    private readonly localPageBytes?: LocalPageBytesReader
  ) {}

  private resolveAdapter(source: string): ComicChapterImagesAdapter {
    const adapter = this.adapters[source];
    if (!adapter || typeof adapter.loadChapterImages !== "function") {
      throw new BadRequestException("SOURCE_CHAPTER_IMAGES_NOT_SUPPORTED");
    }
    return adapter as ComicChapterImagesAdapter;
  }

  private async loadPages(ownerUserId: string, input: SourceChapterManifestInput): Promise<ChapterImagePage[]> {
    const cacheKey = buildChapterPageCacheKey(ownerUserId, input);
    const now = Date.now();
    const cached = this.sourcePageCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return cloneChapterPages(cached.pages);
    }
    if (cached) {
      this.sourcePageCache.delete(cacheKey);
    }

    const adapter = this.resolveAdapter(input.source);
    let result: Awaited<ReturnType<ComicChapterImagesAdapter["loadChapterImages"]>>;
    try {
      result = await adapter.loadChapterImages({
        ownerUserId,
        module: "comic" as ModuleType,
        sourceItemId: input.sourceItemId,
        chapterId: input.chapterId
      });
    } catch (error) {
      if (error instanceof Error && STABLE_CHAPTER_IMAGE_ERRORS.has(error.message)) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
    const pages = [...result.pages].sort((a, b) => a.index - b.index);
    this.sourcePageCache.set(cacheKey, {
      expiresAt: now + SOURCE_PAGE_CACHE_TTL_MS,
      pages: cloneChapterPages(pages)
    });
    return pages;
  }

  private async getLocalChapterManifest(
    ownerUserId: string,
    input: { itemId: string; chapterId: string }
  ): Promise<ChapterManifest | null> {
    if (!this.localPageRepo?.listLocalPages) {
      return null;
    }
    const pages = await this.localPageRepo.listLocalPages({
      ownerUserId,
      itemId: input.itemId,
      chapterId: input.chapterId
    });
    if (pages.length === 0) {
      return null;
    }
    const indexes = [...new Set(pages.map((page) => page.pageIndex))].sort((a, b) => a - b);
    return {
      pages: indexes.map((pageIndex) => ({
        index: pageIndex,
        imageUrl: buildLocalImageUrl(input, pageIndex)
      }))
    };
  }

  async getChapterManifest(ownerUserId: string, input: ChapterManifestInput): Promise<ChapterManifest> {
    if (input.itemId) {
      const local = await this.getLocalChapterManifest(ownerUserId, {
        itemId: input.itemId,
        chapterId: input.chapterId
      });
      if (local) {
        return local;
      }
      if (!input.source || !input.sourceItemId) {
        throw new NotFoundException("COMIC_CHAPTER_NOT_DOWNLOADED");
      }
    }
    if (!input.source || !input.sourceItemId) {
      throw new BadRequestException("COMIC_CHAPTER_SOURCE_REQUIRED");
    }
    const sourceInput = {
      source: input.source,
      sourceItemId: input.sourceItemId,
      chapterId: input.chapterId
    };
    const pages = await this.loadPages(ownerUserId, sourceInput);
    return {
      pages: pages.map((page) => ({
        index: page.index,
        imageUrl: buildOnlineImageUrl(sourceInput, page.index)
      }))
    };
  }

  async resolveSourcePage(ownerUserId: string, input: ChapterImageInput): Promise<ChapterImagePage> {
    const pages = await this.loadPages(ownerUserId, input);
    const page = pages.find((candidate) => candidate.index === input.page);
    if (!page) {
      throw new NotFoundException("COMIC_PAGE_NOT_FOUND");
    }
    return page;
  }

  /**
   * Resolves a locally downloaded page for serving. Returns null when the page
   * has not been downloaded (no asset row, or the local file is missing) or when
   * the service was constructed without local-page dependencies (online-only).
   */
  async resolveLocalPage(ownerUserId: string, input: LocalPageInput): Promise<LocalPage | null> {
    if (!this.localPageRepo || !this.localPageBytes) {
      return null;
    }
    const asset = await this.localPageRepo.getLocalPage({
      ownerUserId,
      itemId: input.itemId,
      chapterId: input.chapterId,
      pageIndex: input.page
    });
    if (!asset) {
      return null;
    }
    const bytes = await this.localPageBytes.readPage(asset.storageKey);
    if (!bytes) {
      return null;
    }
    return { bytes, mimeType: asset.mimeType };
  }
}
