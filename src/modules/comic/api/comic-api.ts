import { apiRequest } from "@/lib/api/client";

export type ComicChapterPage = {
  index: number;
  imageUrl: string;
};

export type ComicChapterManifest = {
  pages: ComicChapterPage[];
};

export type ComicImageFavoriteApi = {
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

export async function fetchComicChapter(
  source: string,
  sourceItemId: string,
  chapterId: string,
  itemId?: string
): Promise<ComicChapterManifest> {
  return apiRequest<ComicChapterManifest>(`/api/v1/comic/chapter`, {
    query: { source, sourceItemId, chapterId, itemId }
  });
}

export async function fetchLocalComicChapter(itemId: string, chapterId: string): Promise<ComicChapterManifest> {
  return apiRequest<ComicChapterManifest>(`/api/v1/comic/chapter`, {
    query: { itemId, chapterId }
  });
}

export async function fetchComicImageFavorites(input: { itemId: string; chapterId?: string }): Promise<ComicImageFavoriteApi[]> {
  return apiRequest<ComicImageFavoriteApi[]>(`/api/v1/comic/image-favorites`, {
    query: { itemId: input.itemId, chapterId: input.chapterId }
  });
}

export type ComicDownloadStatus = "queued" | "running" | "paused" | "completed" | "failed" | "canceled";

// --- Comic download queue + local comics (W4) ---

export type ComicDownloadTaskApi = {
  id: string;
  itemId: string;
  chapterId: string;
  chapterTitle: string | null;
  status: ComicDownloadStatus;
  pagesTotal: number;
  pagesDone: number;
  queueOrder: number;
  error: string | null;
};

export type ComicLocalComicApi = {
  itemId: string;
  title: string | null;
  coverUrl: string | null;
  chapterCount: number;
  chapterIds: string[];
};

export async function enqueueComicDownload(input: {
  itemId: string;
  chapterIds?: string[];
  whole?: boolean;
}): Promise<ComicDownloadTaskApi[]> {
  return apiRequest<ComicDownloadTaskApi[]>(`/api/v1/comic/downloads`, { method: "POST", body: input });
}

export async function fetchComicDownloads(): Promise<ComicDownloadTaskApi[]> {
  return apiRequest<ComicDownloadTaskApi[]>(`/api/v1/comic/downloads`);
}

export type ComicDownloadAction = "pause" | "resume" | "cancel" | "retry";

export async function actOnComicDownload(id: string, action: ComicDownloadAction): Promise<ComicDownloadTaskApi> {
  return apiRequest<ComicDownloadTaskApi>(`/api/v1/comic/downloads/${id}/${action}`, { method: "POST" });
}

export async function reorderComicDownload(
  id: string,
  input: { moveToFront?: boolean; order?: number }
): Promise<ComicDownloadTaskApi> {
  return apiRequest<ComicDownloadTaskApi>(`/api/v1/comic/downloads/${id}/reorder`, { method: "POST", body: input });
}

export async function fetchLocalComics(): Promise<ComicLocalComicApi[]> {
  return apiRequest<ComicLocalComicApi[]>(`/api/v1/comic/local`);
}

export async function fetchDownloadedChapters(itemId: string): Promise<ComicDownloadTaskApi[]> {
  return apiRequest<ComicDownloadTaskApi[]>(`/api/v1/comic/local/${itemId}`);
}

export async function deleteLocalComic(itemId: string, cascade: boolean): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/v1/comic/local/${itemId}`, { method: "DELETE", query: { cascade } });
}
