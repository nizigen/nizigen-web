import { shouldUseBackendMainPath } from "@/lib/api/client";
import { buildImageProxyUrl } from "@/lib/image/proxy";
import { fetchMineProfile, fetchMineSharePreview } from "@/modules/mine/api/mine-api";

export type MineSection = "hero" | "persona" | "external" | "favorites" | "scope" | "share";

export type MineShowcaseCard = {
  id: string;
  kind: "preference_grid" | "persona_test" | "challenge_score";
  title: string;
  subtitle: string;
  href: string;
  imageUrl: string;
  badge: string;
  note: string;
  tags: string[];
  uploadedResults: Array<{
    assetId: string;
    thumbnailUrl: string;
    title: string;
  }>;
};

export type MineFavoriteItem = {
  id: string;
  name: string;
  subtitle?: string;
  imageUrl?: string | null;
};

export type MineVm = {
  displayName: string;
  avatarUrl?: string;
  headline: string;
  bio: string;
  identityTags: string[];
  showcase: Record<
    string,
    Array<{
      assetId: string;
      thumbnailUrl: string;
      title: string;
    }>
  >;
  showcaseCards: MineShowcaseCard[];
  favorites: {
    characters: MineFavoriteItem[];
    ips: MineFavoriteItem[];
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

export type MinePublicReadinessCheck = {
  label: string;
  ok: boolean;
  detail: string;
};

export type MinePublicReadiness = {
  title: string;
  summary: string;
  completedCount: number;
  totalCount: number;
  checks: MinePublicReadinessCheck[];
};

export type MinePublicTasteSummary = {
  title: string;
  summary: string;
  evidence: string[];
};

const MINE_SECTIONS: MineSection[] = ["hero", "persona", "external", "favorites", "scope", "share"];

const MINE_SECTION_LABELS: Record<MineSection, string> = {
  hero: "身份资料",
  persona: "身份标签",
  external: "测试结果橱窗",
  favorites: "偏好信息",
  scope: "内容范围",
  share: "分享设置"
};

export function getMinePublicSectionLabels(sections: MineSection[]): string[] {
  return sections.map((section) => MINE_SECTION_LABELS[section]).filter(Boolean);
}

function createReadinessCheck(label: string, ok: boolean, detail: string): MinePublicReadinessCheck {
  return { label, ok, detail };
}

export function buildMinePublicReadiness(vm: MineVm): MinePublicReadiness {
  const sections = new Set(vm.share.publicSections);
  const checks = [
    createReadinessCheck("公开页状态", vm.share.enabled, vm.share.enabled ? "公开身份页已启用" : "公开身份页未启用"),
    sections.has("hero")
      ? createReadinessCheck(
          "身份资料",
          Boolean(vm.displayName && vm.headline && vm.bio),
          vm.avatarUrl ? "昵称、头像和简介会展示在公开页" : "昵称和简介会展示，头像仍可补充"
        )
      : null,
    sections.has("persona")
      ? createReadinessCheck(
          "身份标签",
          vm.identityTags.length > 0,
          vm.identityTags.length > 0 ? `已公开 ${vm.identityTags.length} 个身份标签` : "还没有公开身份标签"
        )
      : null,
    sections.has("external")
      ? createReadinessCheck(
          "测试结果橱窗",
          vm.showcaseCards.length > 0,
          vm.showcaseCards.length > 0 ? `已配置 ${vm.showcaseCards.length} 张结果卡` : "还没有公开测试结果"
        )
      : null,
    sections.has("favorites")
      ? createReadinessCheck(
          "偏好信息",
          vm.favorites.characters.length + vm.favorites.ips.length > 0,
          `角色 ${vm.favorites.characters.length} 个，作品 ${vm.favorites.ips.length} 个`
        )
      : null,
    sections.has("scope")
      ? createReadinessCheck(
          "内容范围",
          vm.scope.scopeTags.length > 0,
          vm.scope.scopeTags.length > 0 ? `已公开 ${vm.scope.scopeTags.length} 个范围标签` : "还没有公开范围标签"
        )
      : null
  ].filter((check): check is MinePublicReadinessCheck => Boolean(check));
  const completedCount = checks.filter((check) => check.ok).length;

  return {
    title: "公开资料完整度",
    summary: `已通过 ${completedCount}/${checks.length} 项分享前检查`,
    completedCount,
    totalCount: checks.length,
    checks
  };
}

const MINE_SCOPE_LABELS: Record<keyof MineVm["scope"]["radarScores"], string> = {
  anime: "动画",
  comic: "漫画",
  novel: "小说",
  game: "游戏",
  goods: "周边"
};

function getStrongestScopeLabel(scores: MineVm["scope"]["radarScores"]): string {
  const [key] = Object.entries(scores).sort((a, b) => b[1] - a[1])[0] ?? ["anime"];
  return MINE_SCOPE_LABELS[key as keyof MineVm["scope"]["radarScores"]] ?? "ACGN";
}

export function buildMinePublicTasteSummary(vm: MineVm): MinePublicTasteSummary {
  const sections = new Set(vm.share.publicSections);
  const identityTags = sections.has("persona") ? vm.identityTags.slice(0, 3) : [];
  const scopeTags = sections.has("scope") ? vm.scope.scopeTags.slice(0, 3) : [];
  const favoriteCharacters = sections.has("favorites") ? vm.favorites.characters.slice(0, 2).map((item) => item.name) : [];
  const favoriteIps = sections.has("favorites") ? vm.favorites.ips.slice(0, 2).map((item) => item.name) : [];
  const strongestScope = sections.has("scope") ? getStrongestScopeLabel(vm.scope.radarScores) : "ACGN";
  const evidence = [
    identityTags.length > 0 ? `身份标签：${identityTags.join(" / ")}` : null,
    scopeTags.length > 0 ? `范围标签：${scopeTags.join(" / ")}` : null,
    favoriteCharacters.length > 0 ? `角色：${favoriteCharacters.join(" / ")}` : null,
    favoriteIps.length > 0 ? `作品：${favoriteIps.join(" / ")}` : null
  ].filter((item): item is string => Boolean(item));

  return {
    title: "公开口味摘要素材",
    summary:
      evidence.length > 0
        ? `${vm.displayName} 的公开资料偏向${strongestScope}与角色/作品偏好，适合从这些已公开字段继续整理身份页文案。`
        : "公开资料还不足以形成口味摘要素材。",
    evidence
  };
}

export function getMineVm(): MineVm {
  return {
    displayName: "云野琉璃",
    avatarUrl: "/icon.svg",
    headline: "把测试结果、口味和二次元人格挂成一页的人",
    bio: "比起填资料，我更想把真正能代表自己的测试结果、偏好截图和挑战成绩留在这里，慢慢长成一张公开身份主页。",
    identityTags: ["结果党", "截图控", "角色厨"],
    showcase: {},
    showcaseCards: [
      {
        id: "oshigrid",
        kind: "preference_grid",
        title: "OshiGrid",
        subtitle: "角色喜好表",
        href: "https://oshigrid.me/",
        imageUrl: "/mine-share-card-bg.png",
        badge: "偏好结果",
        note: "把我推、角色审美和偏好密度直接变成一张能保存的图。",
        tags: ["我推", "角色偏好", "结果图"],
        uploadedResults: []
      },
      {
        id: "acgti",
        kind: "persona_test",
        title: "ACGTI",
        subtitle: "二次元角色原型测试",
        href: "https://acgti.tianxingleo.top/",
        imageUrl: "/mine-share-card-bg.png",
        badge: "人格测试",
        note: "更像一张原型卡，适合放“我是什么类型的二次元人”。",
        tags: ["人格", "原型", "海报感"],
        uploadedResults: []
      },
      {
        id: "bangumi-master",
        kind: "challenge_score",
        title: "Bangumi Master",
        subtitle: "番剧认知挑战",
        href: "https://bangumi-master.logicry.cc/",
        imageUrl: "/mine-share-card-bg.png",
        badge: "挑战成绩",
        note: "不是审美，而是成就感，适合展示分数、连击和懂番程度。",
        tags: ["挑战", "成绩", "番剧记忆"],
        uploadedResults: []
      }
    ],
    favorites: {
      characters: [
        { id: "seed-character-1", name: "空银子", subtitle: "龙王的工作！", imageUrl: null },
        { id: "seed-character-2", name: "雷姆", subtitle: "Re:从零开始的异世界生活", imageUrl: null }
      ],
      ips: [
        { id: "seed-work-1", name: "Fate", subtitle: "作品 IP", imageUrl: null },
        { id: "seed-work-2", name: "鬼灭之刃", subtitle: "作品 IP", imageUrl: null }
      ],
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

function isFavoriteItem(value: unknown): value is MineFavoriteItem {
  return Boolean(
    value &&
      typeof value === "object" &&
      typeof (value as MineFavoriteItem).id === "string" &&
      typeof (value as MineFavoriteItem).name === "string"
  );
}

function isFavoriteItemArray(value: unknown): value is MineFavoriteItem[] {
  return Array.isArray(value) && value.every(isFavoriteItem);
}

function toFavoriteItems(value: unknown, fallback: MineFavoriteItem[]): MineFavoriteItem[] {
  if (isFavoriteItemArray(value)) {
    return value;
  }
  if (isStringArray(value)) {
    return value.map((name, index) => ({
      id: `legacy-${index}-${name}`,
      name,
      subtitle: "已保存条目",
      imageUrl: null
    }));
  }
  return fallback;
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

function toShowcaseUploads(value: unknown): MineShowcaseCard["uploadedResults"] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((entry) => {
      if (!entry || typeof entry !== "object") {
        return null;
      }
      const row = entry as { assetId?: unknown; thumbnailUrl?: unknown; title?: unknown };
      if (typeof row.assetId !== "string" || typeof row.thumbnailUrl !== "string" || typeof row.title !== "string") {
        return null;
      }
      return {
        assetId: row.assetId,
        thumbnailUrl: row.thumbnailUrl,
        title: row.title
      };
    })
    .filter((entry): entry is MineShowcaseCard["uploadedResults"][number] => Boolean(entry));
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
      avatarUrl: buildImageProxyUrl(payload.profile?.avatarUrl ?? seed.avatarUrl) ?? payload.profile?.avatarUrl ?? seed.avatarUrl,
      headline: payload.profile?.headline ?? seed.headline,
      bio: payload.profile?.bio ?? seed.bio,
      identityTags: isStringArray(payload.profile?.identityTags) ? payload.profile.identityTags : seed.identityTags,
      favorites: {
        characters: toFavoriteItems(payload.favorites?.characters, seed.favorites.characters),
        ips: toFavoriteItems(payload.favorites?.ips, seed.favorites.ips),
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
      },
      showcase: Object.fromEntries(
        Object.entries(payload.showcase ?? {}).map(([key, value]) => [key, toShowcaseUploads(value)])
      ),
      showcaseCards: seed.showcaseCards.map((card) => ({
        ...card,
        uploadedResults: toShowcaseUploads(payload.showcase?.[card.id])
      }))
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
