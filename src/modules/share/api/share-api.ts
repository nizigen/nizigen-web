import { apiRequest } from "@/lib/api/client";

type SharePayloadPost = {
  contentText?: string;
  mood?: string | null;
  tags?: string[] | null;
  createdAt?: string;
  boundItem?: {
    module?: string;
    title?: string;
  } | null;
  media?: Array<{ url: string; thumbnailUrl?: string | null; caption?: string | null }>;
};

export type PublicCircleShareApi = {
  shareId: string;
  generatedAt: string;
  expiresAt?: string;
  payload?: {
    post?: SharePayloadPost;
  } | null;
};

export async function fetchPublicCircleShare(shareId: string): Promise<PublicCircleShareApi> {
  return apiRequest<PublicCircleShareApi>(`/api/v1/share/circle/${shareId}`, {
    headers: {}
  });
}
