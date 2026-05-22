import { apiRequest } from "@/lib/api/client";

export type MineProfileApi = {
  profile: {
    displayName?: string;
    avatarUrl?: string | null;
    headline?: string;
    bio?: string;
    identityTags?: string[];
  } | null;
  sharePolicy?: {
    enabled?: boolean;
    publicSections?: string[];
    shareId?: string | null;
  } | null;
  favorites?: {
    characters?: string[];
    ips?: string[];
    genres?: string[];
  } | null;
  scope?: {
    radarScores?: Record<"anime" | "comic" | "novel" | "game" | "goods", number>;
    scopeTags?: string[];
  } | null;
  showcase?: Record<
    string,
    Array<{
      assetId?: string;
      thumbnailUrl?: string;
      title?: string;
    }>
  > | null;
};

export type MineSharePreviewApi = {
  enabled: boolean;
  sections: string[];
  payload: {
    profile?: {
      displayName?: string;
      avatarUrl?: string | null;
      headline?: string;
      bio?: string;
      identityTags?: string[];
    };
    favorites?: {
      characters?: string[];
      ips?: string[];
      genres?: string[];
    };
    scope?: {
      radarScores?: Record<"anime" | "comic" | "novel" | "game" | "goods", number>;
      scopeTags?: string[];
    };
  };
};

export async function fetchMineProfile(): Promise<MineProfileApi> {
  return apiRequest<MineProfileApi>("/api/v1/mine/profile");
}

export async function fetchMineSharePreview(): Promise<MineSharePreviewApi> {
  return apiRequest<MineSharePreviewApi>("/api/v1/mine/share");
}

export async function patchMineProfile(payload: {
  displayName?: string;
  avatarUrl?: string;
  headline?: string;
  bio?: string;
  identityTags?: string[];
}): Promise<Record<string, unknown>> {
  return apiRequest<Record<string, unknown>>("/api/v1/mine/profile", {
    method: "PATCH",
    body: payload
  });
}

export async function patchMineSharePolicy(payload: {
  enabled?: boolean;
  publicSections?: string[];
  shareId?: string;
}): Promise<Record<string, unknown>> {
  return apiRequest<Record<string, unknown>>("/api/v1/mine/share-policy", {
    method: "PATCH",
    body: payload
  });
}

export async function patchMineFavorites(payload: {
  favorites?: Record<string, unknown>;
}): Promise<Record<string, unknown>> {
  return apiRequest<Record<string, unknown>>("/api/v1/mine/favorites", {
    method: "PATCH",
    body: payload
  });
}

export async function patchMineScope(payload: {
  scope?: Record<string, unknown>;
}): Promise<Record<string, unknown>> {
  return apiRequest<Record<string, unknown>>("/api/v1/mine/scope", {
    method: "PATCH",
    body: payload
  });
}

export async function patchMineShowcase(payload: {
  showcase?: Record<string, unknown>;
}): Promise<Record<string, unknown>> {
  return apiRequest<Record<string, unknown>>("/api/v1/mine/showcase", {
    method: "PATCH",
    body: payload
  });
}
