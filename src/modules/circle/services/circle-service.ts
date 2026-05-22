import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { createCirclePost, createCircleShare, deleteCirclePost, fetchCirclePosts, revokeCircleShare } from "@/modules/circle/api/circle-api";

export type CirclePostVm = {
  id: string;
  contentText: string;
  mood?: "happy" | "calm" | "sad" | "excited" | "tired";
  tags: string[];
  media: Array<{
    mode: "upload" | "album_ref";
    assetId?: string;
    url: string;
    thumbnailUrl?: string | null;
    width?: number | null;
    height?: number | null;
  }>;
  boundItem?: { module: string; itemId: string; title: string };
  createdAt: string;
};

const posts: CirclePostVm[] = [
  {
    id: "11111111-1111-4111-8111-111111111112",
    contentText: "今天把地狱乐补到 EP7，节奏很稳。",
    mood: "excited",
    tags: ["追番", "周末"],
    media: [{ mode: "upload", url: "https://placehold.co/320x200" }],
    boundItem: { module: "anime", itemId: "11111111-1111-4111-8111-111111111111", title: "地狱乐 第二季" },
    createdAt: "2026-05-09"
  }
];

export function getCirclePosts(): CirclePostVm[] {
  return posts;
}

export async function getCirclePostsForPage(): Promise<CirclePostVm[]> {
  if (!shouldUseBackendMainPath()) {
    return getCirclePosts();
  }

  try {
    const remote = await fetchCirclePosts();
    if (remote.length === 0) {
      return getCirclePosts();
    }
    return remote.map((post) => ({
      id: post.id,
      contentText: post.contentText,
      mood: post.mood ?? undefined,
      tags: post.tags ?? [],
      media: (post.media ?? []).map((item) => ({
        mode: item.mode ?? "upload",
        assetId: item.assetId ?? undefined,
        url: item.url ?? "",
        thumbnailUrl: item.thumbnailUrl ?? null,
        width: item.width ?? null,
        height: item.height ?? null
      })),
      boundItem: post.boundItem ?? undefined,
      createdAt: post.createdAt
    }));
  } catch {
    return getCirclePosts();
  }
}

function formatCircleWriteError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return `操作失败: ${error.code ?? error.message}`;
  }
  return "操作失败: UNKNOWN_ERROR";
}

export async function runCircleWriteAction(action?: string, id?: string): Promise<string | null> {
  if (!action) {
    return null;
  }

  if (!shouldUseBackendMainPath()) {
    return "当前离线，这条动态操作还没有真正写进去。";
  }

  try {
    if (action === "create-demo-post") {
      const result = await createCirclePost({
        contentText: `自动发布于 ${new Date().toLocaleString("zh-CN", { hour12: false })}`,
        mood: "calm",
        tags: ["自动化", "phase3"],
        media: [
          {
            mode: "upload",
            tempUploadKey: "https://placehold.co/320x200",
            mimeType: "image/jpeg"
          }
        ],
        boundItem: { module: "anime", itemId: "11111111-1111-4111-8111-111111111111", title: "地狱乐 第二季" }
      });
      return `已创建帖子: ${result.id}`;
    }

    if (action === "delete-post" && id) {
      await deleteCirclePost(id);
      return `已删除帖子: ${id}`;
    }

    if (action === "share-post" && id) {
      const result = await createCircleShare(id, 7);
      return `公开分享链接已生成：${result.shareUrl}`;
    }

    if (action === "revoke-post-share" && id) {
      await revokeCircleShare(id);
      return "已撤销公开分享，旧链接现在打不开了。";
    }
  } catch (error) {
    return formatCircleWriteError(error);
  }

  return null;
}
