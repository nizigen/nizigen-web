import { apiRequest } from "@/lib/api/client";

export type ComicChapterPage = {
  index: number;
  imageUrl: string;
};

export type ComicChapterManifest = {
  pages: ComicChapterPage[];
};

export async function fetchComicChapter(source: string, sourceItemId: string, chapterId: string): Promise<ComicChapterManifest> {
  return apiRequest<ComicChapterManifest>(`/api/v1/comic/chapter`, {
    query: { source, sourceItemId, chapterId }
  });
}
