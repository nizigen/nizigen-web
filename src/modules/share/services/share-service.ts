import { getCirclePosts } from "@/modules/circle/services/circle-service";

export type PublicCircleShareVm = {
  shareId: string;
  generatedAt: string;
  contentText: string;
  media: Array<{ url: string }>;
  mood?: string;
  tags: string[];
  boundItem?: { module?: string; itemTitleSnapshot?: string };
  createdAt: string;
};

export function getPublicShareProjection(shareId: string): PublicCircleShareVm | null {
  const post = getCirclePosts()[0];
  if (!post || shareId !== "demo-token") {
    return null;
  }

  return {
    shareId,
    generatedAt: "2026-05-09",
    contentText: post.contentText,
    media: post.mediaUrls.map((url) => ({ url })),
    mood: post.mood,
    tags: post.tags,
    boundItem: post.boundItem
      ? {
          module: post.boundItem.module,
          itemTitleSnapshot: post.boundItem.title
        }
      : undefined,
    createdAt: post.createdAt
  };
}
