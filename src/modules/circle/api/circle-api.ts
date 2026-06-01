import type { CirclePostVm } from "@/modules/circle/services/circle-service";
import { apiRequest } from "@/lib/api/client";

type CirclePostApi = {
  id: string;
  contentText: string;
  mood?: CirclePostVm["mood"] | null;
  tags?: string[] | null;
  media?: Array<{
    mode?: "upload" | "album_ref";
    assetId?: string | null;
    url?: string | null;
    thumbnailUrl?: string | null;
    caption?: string | null;
    width?: number | null;
    height?: number | null;
  }> | null;
  boundItem?: {
    module: string;
    itemId: string;
    title: string;
  } | null;
  createdAt: string;
};

export async function fetchCirclePosts(): Promise<CirclePostApi[]> {
  return apiRequest<CirclePostApi[]>("/api/v1/circle/posts");
}

export async function createCirclePost(payload: {
  contentText?: string;
  mood?: "happy" | "calm" | "sad" | "excited" | "tired";
  tags?: string[];
  media?: Array<{
    mode: "upload" | "album_ref";
    assetId?: string;
    tempUploadKey?: string;
    hash?: string;
    mimeType?: string;
    sizeBytes?: number;
  }>;
  boundItem?: { module: "anime" | "comic" | "novel" | "game" | "goods" | "circle"; itemId: string; title: string };
}): Promise<{ id: string; syncStatus?: "pending" }> {
  return apiRequest<{ id: string; syncStatus?: "pending" }>("/api/v1/circle/posts", {
    method: "POST",
    body: payload
  });
}

export async function deleteCirclePost(id: string): Promise<{ id: string; deleted: boolean }> {
  return apiRequest<{ id: string; deleted: boolean }>(`/api/v1/circle/posts/${id}`, {
    method: "DELETE"
  });
}

export async function patchCirclePost(id: string, payload: { contentText?: string }): Promise<{ id: string; contentText?: string | null }> {
  return apiRequest<{ id: string; contentText?: string | null }>(`/api/v1/circle/posts/${id}`, {
    method: "PATCH",
    body: payload
  });
}

export async function createCircleShare(id: string, expiresInDays = 7): Promise<{ postId: string; shareId: string; shareUrl: string; expiresAt: string }> {
  return apiRequest<{ postId: string; shareId: string; shareUrl: string; expiresAt: string }>(`/api/v1/circle/posts/${id}/share`, {
    method: "POST",
    body: {
      expiresInDays
    }
  });
}

export async function revokeCircleShare(postId: string): Promise<{ postId: string; revoked: boolean }> {
  return apiRequest<{ postId: string; revoked: boolean }>(`/api/v1/share/circle/post/${postId}/revoke`, {
    method: "POST"
  });
}
