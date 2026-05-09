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
