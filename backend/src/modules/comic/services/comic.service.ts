import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { ChapterImagePage, DiscoverSourceAdapter } from "@/modules/discover/adapters/discover-adapter.types";

export type ComicChapterImagesAdapter = Pick<DiscoverSourceAdapter, "source"> &
  Required<Pick<DiscoverSourceAdapter, "loadChapterImages">>;

export type ComicAdapterRegistry = Record<string, Pick<DiscoverSourceAdapter, "source" | "loadChapterImages">>;

export interface LocalPageRepo {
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
  source: string;
  sourceItemId: string;
  chapterId: string;
};

export type ChapterImageInput = ChapterManifestInput & {
  page: number;
};

export type ChapterManifestPage = {
  index: number;
  imageUrl: string;
};

export type ChapterManifest = {
  pages: ChapterManifestPage[];
};

function buildImageUrl(input: ChapterManifestInput, page: number): string {
  const params = new URLSearchParams({
    source: input.source,
    sourceItemId: input.sourceItemId,
    chapterId: input.chapterId,
    page: String(page)
  });
  return `/api/v1/comic/image?${params.toString()}`;
}

@Injectable()
export class ComicService {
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

  private async loadPages(ownerUserId: string, input: ChapterManifestInput): Promise<ChapterImagePage[]> {
    const adapter = this.resolveAdapter(input.source);
    const result = await adapter.loadChapterImages({
      ownerUserId,
      module: "comic" as ModuleType,
      sourceItemId: input.sourceItemId,
      chapterId: input.chapterId
    });
    return [...result.pages].sort((a, b) => a.index - b.index);
  }

  async getChapterManifest(ownerUserId: string, input: ChapterManifestInput): Promise<ChapterManifest> {
    const pages = await this.loadPages(ownerUserId, input);
    return {
      pages: pages.map((page) => ({
        index: page.index,
        imageUrl: buildImageUrl(input, page.index)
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
