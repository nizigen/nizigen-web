import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/infra/prisma/prisma.service";
import {
  ComicImageFavoriteRepo,
  ComicImageFavoriteRow,
  UpsertComicImageFavoriteInput
} from "@/modules/comic/services/comic-image-favorite.service";

type FavoriteRecord = {
  id: string;
  itemId: string;
  chapterId: string;
  chapterNumber: number | null;
  pageIndex: number;
  imageUrl: string;
  source: string | null;
  sourceItemId: string | null;
  createdAt: Date;
};

function toRow(row: FavoriteRecord): ComicImageFavoriteRow {
  return {
    id: row.id,
    itemId: row.itemId,
    chapterId: row.chapterId,
    chapterNumber: row.chapterNumber,
    pageIndex: row.pageIndex,
    imageUrl: row.imageUrl,
    source: row.source,
    sourceItemId: row.sourceItemId,
    createdAt: row.createdAt.toISOString()
  };
}

@Injectable()
export class ComicImageFavoriteRepository implements ComicImageFavoriteRepo {
  constructor(private readonly prisma: PrismaService) {}

  async itemBelongsToOwner(ownerUserId: string, itemId: string): Promise<boolean> {
    const item = await this.prisma.contentItem.findFirst({
      where: { id: itemId, ownerUserId, module: "comic", deletedAt: null },
      select: { id: true }
    });
    return Boolean(item);
  }

  async upsert(input: UpsertComicImageFavoriteInput): Promise<ComicImageFavoriteRow> {
    const row = await this.prisma.comicImageFavorite.upsert({
      where: {
        ownerUserId_itemId_chapterId_pageIndex: {
          ownerUserId: input.ownerUserId,
          itemId: input.itemId,
          chapterId: input.chapterId,
          pageIndex: input.pageIndex
        }
      },
      create: {
        ownerUserId: input.ownerUserId,
        itemId: input.itemId,
        chapterId: input.chapterId,
        chapterNumber: input.chapterNumber ?? null,
        pageIndex: input.pageIndex,
        imageUrl: input.imageUrl,
        source: input.source ?? null,
        sourceItemId: input.sourceItemId ?? null
      },
      update: {
        chapterNumber: input.chapterNumber ?? null,
        imageUrl: input.imageUrl,
        source: input.source ?? null,
        sourceItemId: input.sourceItemId ?? null,
        deletedAt: null
      }
    });
    return toRow(row);
  }

  async list(ownerUserId: string, input: { itemId: string; chapterId?: string }): Promise<ComicImageFavoriteRow[]> {
    const rows = await this.prisma.comicImageFavorite.findMany({
      where: {
        ownerUserId,
        itemId: input.itemId,
        ...(input.chapterId ? { chapterId: input.chapterId } : {}),
        deletedAt: null
      },
      orderBy: input.chapterId ? [{ pageIndex: "asc" }] : [{ createdAt: "desc" }]
    });
    return rows.map(toRow);
  }

  async softDelete(ownerUserId: string, id: string): Promise<boolean> {
    const row = await this.prisma.comicImageFavorite.findFirst({ where: { id, ownerUserId, deletedAt: null }, select: { id: true } });
    if (!row) {
      return false;
    }
    await this.prisma.comicImageFavorite.update({ where: { id }, data: { deletedAt: new Date() } });
    return true;
  }
}
