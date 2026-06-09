import { NotFoundException } from "@nestjs/common";

export type ComicImageFavoriteRow = {
  id: string;
  itemId: string;
  chapterId: string;
  chapterNumber: number | null;
  pageIndex: number;
  imageUrl: string;
  source: string | null;
  sourceItemId: string | null;
  createdAt: string;
};

export type UpsertComicImageFavoriteInput = {
  ownerUserId: string;
  itemId: string;
  chapterId: string;
  chapterNumber?: number | null;
  pageIndex: number;
  imageUrl: string;
  source?: string | null;
  sourceItemId?: string | null;
};

export interface ComicImageFavoriteRepo {
  itemBelongsToOwner(ownerUserId: string, itemId: string): Promise<boolean>;
  upsert(input: UpsertComicImageFavoriteInput): Promise<ComicImageFavoriteRow>;
  list(ownerUserId: string, input: { itemId: string; chapterId?: string }): Promise<ComicImageFavoriteRow[]>;
  softDelete(ownerUserId: string, id: string): Promise<boolean>;
}

export class ComicImageFavoriteService {
  constructor(private readonly repo: ComicImageFavoriteRepo) {}

  async add(ownerUserId: string, input: Omit<UpsertComicImageFavoriteInput, "ownerUserId">): Promise<ComicImageFavoriteRow> {
    await this.requireOwnedItem(ownerUserId, input.itemId);
    return this.repo.upsert({
      ownerUserId,
      ...input,
      chapterNumber: input.chapterNumber ?? null,
      source: input.source ?? null,
      sourceItemId: input.sourceItemId ?? null
    });
  }

  async list(ownerUserId: string, input: { itemId: string; chapterId?: string }): Promise<ComicImageFavoriteRow[]> {
    await this.requireOwnedItem(ownerUserId, input.itemId);
    return this.repo.list(ownerUserId, input);
  }

  async remove(ownerUserId: string, id: string): Promise<void> {
    const deleted = await this.repo.softDelete(ownerUserId, id);
    if (!deleted) {
      throw new NotFoundException("COMIC_IMAGE_FAVORITE_NOT_FOUND");
    }
  }

  private async requireOwnedItem(ownerUserId: string, itemId: string): Promise<void> {
    if (!(await this.repo.itemBelongsToOwner(ownerUserId, itemId))) {
      throw new NotFoundException("COMIC_ITEM_NOT_FOUND");
    }
  }
}
