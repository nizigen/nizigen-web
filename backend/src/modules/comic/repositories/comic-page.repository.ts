import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/infra/prisma/prisma.service";
import { ComicPageStoreRepo, ExistingPageAsset, SavePageAssetInput } from "@/modules/comic/services/comic-page-store";
import { LocalPageRepo } from "@/modules/comic/services/comic.service";

type PageCoords = {
  ownerUserId: string;
  itemId: string;
  chapterId: string;
  pageIndex: number;
};

function compoundKey(coords: PageCoords) {
  return {
    ownerUserId_itemId_chapterId_pageIndex: {
      ownerUserId: coords.ownerUserId,
      itemId: coords.itemId,
      chapterId: coords.chapterId,
      pageIndex: coords.pageIndex
    }
  };
}

/**
 * Prisma-backed persistence for ComicPageAsset. Serves the page store (worker
 * writes via findPageAsset/savePageAsset) and the online/local image route
 * (getLocalPage resolves a downloaded page for serving).
 */
@Injectable()
export class ComicPageRepository implements ComicPageStoreRepo, LocalPageRepo {
  constructor(private readonly prisma: PrismaService) {}

  async listLocalPages(coords: { ownerUserId: string; itemId: string; chapterId: string }): Promise<Array<{ pageIndex: number }>> {
    const rows = await this.prisma.comicPageAsset.findMany({
      where: {
        ownerUserId: coords.ownerUserId,
        itemId: coords.itemId,
        chapterId: coords.chapterId,
        deletedAt: null,
        localFileDeletedAt: null
      },
      select: { pageIndex: true },
      orderBy: { pageIndex: "asc" }
    });
    return rows;
  }

  async findPageAsset(coords: PageCoords): Promise<ExistingPageAsset | null> {
    const row = await this.prisma.comicPageAsset.findUnique({ where: compoundKey(coords) });
    if (!row || row.deletedAt) {
      return null;
    }
    return { storageKey: row.storageKey, hash: row.hash, localFileDeletedAt: row.localFileDeletedAt };
  }

  async getLocalPage(coords: PageCoords): Promise<{ storageKey: string; mimeType: string } | null> {
    const row = await this.prisma.comicPageAsset.findUnique({ where: compoundKey(coords) });
    if (!row || row.deletedAt || row.localFileDeletedAt) {
      return null;
    }
    return { storageKey: row.storageKey, mimeType: row.mimeType };
  }

  async savePageAsset(input: SavePageAssetInput): Promise<void> {
    await this.prisma.comicPageAsset.upsert({
      where: compoundKey(input),
      create: {
        ownerUserId: input.ownerUserId,
        itemId: input.itemId,
        chapterId: input.chapterId,
        pageIndex: input.pageIndex,
        hash: input.hash,
        storageKey: input.storageKey,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes
      },
      update: {
        hash: input.hash,
        storageKey: input.storageKey,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
        localFileDeletedAt: null,
        deletedAt: null
      }
    });
  }
}
