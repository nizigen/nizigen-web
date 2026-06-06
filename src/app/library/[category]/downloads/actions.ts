"use server";

import { revalidatePath } from "next/cache";
import { ApiClientError } from "@/lib/api/client";
import {
  actOnComicDownload,
  deleteLocalComic,
  enqueueComicDownload,
  reorderComicDownload,
  type ComicDownloadAction
} from "@/modules/comic/api/comic-api";

export type DownloadActionState = { ok: boolean; message?: string };

const DOWNLOADS_PATH = "/library/comic/downloads";

function formatDownloadError(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.status === 404) {
      return "下载任务不存在或已删除";
    }
    if (error.status === 409) {
      return "当前状态无法执行该操作";
    }
    if (error.status === 400) {
      return "请求无效，请刷新后重试";
    }
  }
  return "操作失败，请稍后重试";
}

function revalidateDownloads(): void {
  revalidatePath(DOWNLOADS_PATH);
}

export async function enqueueDownloadAction(itemId: string, chapterIds: string[]): Promise<DownloadActionState> {
  if (!itemId || chapterIds.length === 0) {
    return { ok: false, message: "请先选择要下载的章节" };
  }
  try {
    const created = await enqueueComicDownload({ itemId, chapterIds });
    revalidateDownloads();
    revalidatePath(`/detail/comic/${itemId}`);
    return { ok: true, message: created.length > 0 ? `已加入下载队列（${created.length} 章）` : "这些章节已在队列中" };
  } catch (error) {
    return { ok: false, message: `下载失败：${formatDownloadError(error)}` };
  }
}

async function runAction(id: string, action: ComicDownloadAction): Promise<DownloadActionState> {
  if (!id) {
    return { ok: false, message: "缺少任务标识" };
  }
  try {
    await actOnComicDownload(id, action);
    revalidateDownloads();
    return { ok: true };
  } catch (error) {
    return { ok: false, message: formatDownloadError(error) };
  }
}

export async function pauseDownloadAction(id: string): Promise<DownloadActionState> {
  return runAction(id, "pause");
}

export async function resumeDownloadAction(id: string): Promise<DownloadActionState> {
  return runAction(id, "resume");
}

export async function cancelDownloadAction(id: string): Promise<DownloadActionState> {
  return runAction(id, "cancel");
}

export async function retryDownloadAction(id: string): Promise<DownloadActionState> {
  return runAction(id, "retry");
}

export async function moveDownloadToFrontAction(id: string): Promise<DownloadActionState> {
  if (!id) {
    return { ok: false, message: "缺少任务标识" };
  }
  try {
    await reorderComicDownload(id, { moveToFront: true });
    revalidateDownloads();
    return { ok: true };
  } catch (error) {
    return { ok: false, message: formatDownloadError(error) };
  }
}

export async function enqueueWholeComicAction(itemId: string): Promise<DownloadActionState> {
  if (!itemId) {
    return { ok: false, message: "缺少作品标识" };
  }
  try {
    const created = await enqueueComicDownload({ itemId, whole: true });
    revalidateDownloads();
    revalidatePath(`/detail/comic/${itemId}`);
    return {
      ok: true,
      message: created.length > 0 ? `已加入下载队列（${created.length} 章）` : "这些章节已在队列中"
    };
  } catch (error) {
    return { ok: false, message: `下载失败：${formatDownloadError(error)}` };
  }
}

export async function deleteLocalComicAction(itemId: string, cascade: boolean): Promise<DownloadActionState> {
  if (!itemId) {
    return { ok: false, message: "缺少作品标识" };
  }
  try {
    await deleteLocalComic(itemId, cascade);
    revalidateDownloads();
    revalidatePath("/library/comic");
    if (cascade) {
      revalidatePath(`/detail/comic/${itemId}`);
    }
    return { ok: true, message: cascade ? "已删除本地下载，并移除收藏与阅读历史" : "已删除本地下载" };
  } catch (error) {
    return { ok: false, message: formatDownloadError(error) };
  }
}
