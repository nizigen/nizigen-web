import type { ComicImageFavoriteApi } from "@/modules/comic/api/comic-api";

export type ComicImageFavoriteGroup = {
  chapterId: string;
  chapterNumber: number | null;
  favorites: ComicImageFavoriteApi[];
};

export function groupImageFavoritesByChapter(favorites: ComicImageFavoriteApi[]): ComicImageFavoriteGroup[] {
  const groups = new Map<string, ComicImageFavoriteApi[]>();
  for (const favorite of favorites) {
    groups.set(favorite.chapterId, [...(groups.get(favorite.chapterId) ?? []), favorite]);
  }
  return [...groups.entries()]
    .map(([chapterId, rows]) => {
      const ordered = [...rows].sort((left, right) => left.pageIndex - right.pageIndex);
      return {
        chapterId,
        chapterNumber: ordered.find((row) => row.chapterNumber != null)?.chapterNumber ?? null,
        favorites: ordered
      };
    })
    .sort((left, right) => {
      if (left.chapterNumber != null && right.chapterNumber != null) {
        return left.chapterNumber - right.chapterNumber;
      }
      return left.chapterId.localeCompare(right.chapterId);
    });
}
