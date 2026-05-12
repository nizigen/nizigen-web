import { shouldUseBackendMainPath } from "@/lib/api/client";
import { fetchMineProfile, fetchMineSharePreview } from "@/modules/mine/api/mine-api";

export type MineSection = "hero" | "persona" | "external" | "favorites" | "scope" | "share";

export type MineVm = {
  displayName: string;
  avatarUrl?: string;
  headline: string;
  bio: string;
  identityTags: string[];
  personaHighlights: Array<{ title: string; summary: string }>;
  externalShowcase: { title: string; url: string; note: string };
  favorites: {
    characters: string[];
    ips: string[];
    genres: string[];
  };
  scope: {
    radarScores: Record<"anime" | "comic" | "novel" | "game" | "goods", number>;
    scopeTags: string[];
  };
  share: {
    enabled: boolean;
    publicSections: MineSection[];
    shareId: string;
  };
};

const MINE_SECTIONS: MineSection[] = ["hero", "persona", "external", "favorites", "scope", "share"];

export function getMineVm(): MineVm {
  return {
    displayName: "云野琉璃",
    avatarUrl: "https://placehold.co/160x160",
    headline: "ACGN 记录者",
    bio: "喜欢追番、收藏和创作记录，偏好剧情向与人物成长线。",
    identityTags: ["anime", "comic", "collector"],
    personaHighlights: [
      { title: "观察型记录者", summary: "偏好细节记录与回看复盘" },
      { title: "角色驱动", summary: "倾向于关注角色成长弧线" },
      { title: "节奏敏感", summary: "对分镜和节奏变化反应明显" }
    ],
    externalShowcase: {
      title: "Oshi Grid 卡片",
      url: "https://example.com/showcase",
      note: "用于展示公开偏好摘要"
    },
    favorites: {
      characters: ["空银子", "雷姆"],
      ips: ["Fate", "鬼灭之刃"],
      genres: ["悬疑", "奇幻"]
    },
    scope: {
      radarScores: {
        anime: 92,
        comic: 78,
        novel: 66,
        game: 85,
        goods: 74
      },
      scopeTags: ["剧情党", "角色党", "收藏向"]
    },
    share: {
      enabled: true,
      publicSections: ["hero", "persona", "external", "favorites", "scope"],
      shareId: "mine-demo-share"
    }
  };
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string");
}

function toMineSections(value: unknown, fallback: MineSection[]): MineSection[] {
  if (!isStringArray(value)) {
    return fallback;
  }
  const aliases: Record<string, MineSection> = {
    hero: "hero",
    profile: "hero",
    persona: "persona",
    external: "external",
    favorites: "favorites",
    scope: "scope",
    share: "share"
  };
  const allowed = value
    .map((section) => aliases[section])
    .filter((section): section is MineSection => Boolean(section) && MINE_SECTIONS.includes(section));
  return allowed.length > 0 ? allowed : fallback;
}

export async function getMineVmForPage(): Promise<MineVm> {
  const seed = getMineVm();
  if (!shouldUseBackendMainPath()) {
    return seed;
  }

  try {
    const [profileResult, sharePreviewResult] = await Promise.allSettled([fetchMineProfile(), fetchMineSharePreview()]);
    if (profileResult.status !== "fulfilled") {
      return seed;
    }

    const payload = profileResult.value;
    const next: MineVm = {
      ...seed,
      displayName: payload.profile?.displayName ?? seed.displayName,
      avatarUrl: payload.profile?.avatarUrl ?? seed.avatarUrl,
      headline: payload.profile?.headline ?? seed.headline,
      bio: payload.profile?.bio ?? seed.bio,
      identityTags: isStringArray(payload.profile?.identityTags) ? payload.profile.identityTags : seed.identityTags,
      favorites: {
        characters: isStringArray(payload.favorites?.characters) ? payload.favorites.characters : seed.favorites.characters,
        ips: isStringArray(payload.favorites?.ips) ? payload.favorites.ips : seed.favorites.ips,
        genres: isStringArray(payload.favorites?.genres) ? payload.favorites.genres : seed.favorites.genres
      },
      scope: {
        radarScores: payload.scope?.radarScores ?? seed.scope.radarScores,
        scopeTags: isStringArray(payload.scope?.scopeTags) ? payload.scope.scopeTags : seed.scope.scopeTags
      },
      share: {
        enabled: payload.sharePolicy?.enabled ?? seed.share.enabled,
        publicSections: toMineSections(payload.sharePolicy?.publicSections, seed.share.publicSections),
        shareId: payload.sharePolicy?.shareId ?? seed.share.shareId
      }
    };

    if (sharePreviewResult.status === "fulfilled" && sharePreviewResult.value.enabled) {
      next.share.enabled = true;
      next.share.publicSections = toMineSections(sharePreviewResult.value.sections, next.share.publicSections);
    }

    return next;
  } catch {
    return seed;
  }
}
