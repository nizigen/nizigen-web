import { describe, expect, it } from "vitest";
import type { ComicImageFavoriteApi } from "@/modules/comic/api/comic-api";
import { groupImageFavoritesByChapter } from "@/modules/comic/reader/image-favorites";

function favorite(overrides: Partial<ComicImageFavoriteApi>): ComicImageFavoriteApi {
  return {
    id: overrides.id ?? "fav",
    itemId: "item-1",
    chapterId: overrides.chapterId ?? "ep-1",
    chapterNumber: overrides.chapterNumber ?? 1,
    pageIndex: overrides.pageIndex ?? 0,
    imageUrl: overrides.imageUrl ?? "/api/v1/comic/image?page=0",
    source: null,
    sourceItemId: null,
    createdAt: "2026-06-09T00:00:00.000Z"
  };
}

describe("groupImageFavoritesByChapter", () => {
  it("groups favorites by chapter and keeps pages in page order", () => {
    const groups = groupImageFavoritesByChapter([
      favorite({ id: "c2p1", chapterId: "ep-2", chapterNumber: 2, pageIndex: 1 }),
      favorite({ id: "c1p3", chapterId: "ep-1", chapterNumber: 1, pageIndex: 3 }),
      favorite({ id: "c1p0", chapterId: "ep-1", chapterNumber: 1, pageIndex: 0 })
    ]);

    expect(groups.map((group) => group.chapterId)).toEqual(["ep-1", "ep-2"]);
    expect(groups[0].favorites.map((row) => row.id)).toEqual(["c1p0", "c1p3"]);
  });

  it("does not mutate the source favorites", () => {
    const rows = [favorite({ id: "p2", pageIndex: 2 }), favorite({ id: "p0", pageIndex: 0 })];

    groupImageFavoritesByChapter(rows);

    expect(rows.map((row) => row.id)).toEqual(["p2", "p0"]);
  });
});
