import { mockItems, mockProgress } from "@/data/mock-content";
import { ModuleType } from "@/domain/entities/common";
import { shouldUseBackendMainPath } from "@/lib/api/client";
import { buildImageProxyUrl } from "@/lib/image/proxy";
import { fetchDashboardVm } from "@/modules/dashboard/api/dashboard-api";
import { fetchMineProfile } from "@/modules/mine/api/mine-api";

export type DashboardVm = {
  hero: Array<{ id: string; title: string; coverUrl?: string }>;
  heroShowcase: Record<
    string,
    Array<{
      assetId?: string;
      thumbnailUrl?: string;
      title?: string;
    }>
  >;
  stats: {
    weeklyWatchDuration: number;
    monthlyWatchDuration: number;
    totalWatchDuration: number;
    weeklyEpisodes: number;
    monthlyEpisodes: number;
  };
  recordSummary: {
    weeklyProgressRecords: number;
    weeklyMoments: number;
    weeklyUpdates: number;
    monthlyProgressRecords: number;
    monthlyMoments: number;
    monthlyUpdates: number;
    highestRating: { score: number; title: string } | null;
  };
  snapshots: Record<ModuleType, Array<{ id: string; title: string }>>;
  recentAnime: Array<{ id: string; title: string; progress: string; coverUrl?: string }>;
  todayTimeline: Array<{ time: string; title: string; episode: string }>;
};

export const dashboardModules: Array<{ key: ModuleType; label: string; shortLabel: string }> = [
  { key: "anime", label: "动画", shortLabel: "番" },
  { key: "comic", label: "漫画", shortLabel: "漫" },
  { key: "novel", label: "小说", shortLabel: "文" },
  { key: "game", label: "游戏", shortLabel: "游" },
  { key: "goods", label: "周边", shortLabel: "物" }
];

const heroFallbackPool = [
  {
    id: "fallback-anime-1",
    title: "系统推荐：新番追更",
    coverUrl: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1200&q=80"
  },
  {
    id: "fallback-anime-2",
    title: "系统推荐：周末补番清单",
    coverUrl: "https://images.unsplash.com/photo-1512149177596-f817c7ef5d4c?auto=format&fit=crop&w=1200&q=80"
  },
  {
    id: "fallback-game-1",
    title: "系统推荐：本周游戏热点",
    coverUrl: "https://images.unsplash.com/photo-1552820728-8b83bb6b773f?auto=format&fit=crop&w=1200&q=80"
  }
];

function ensureHeroItems(items: DashboardVm["hero"]): DashboardVm["hero"] {
  const completedHero = [...items];
  for (const entry of heroFallbackPool) {
    if (completedHero.length >= 3) {
      break;
    }
    completedHero.push(entry);
  }
  return completedHero;
}

function getDashboardVmFromMock(ownerUserId: string): DashboardVm {
  const items = mockItems.filter((item) => item.ownerUserId === ownerUserId);
  const progress = mockProgress.filter((p) => p.ownerUserId === ownerUserId);

  const animeItems = items.filter((item) => item.module === "anime");

  const hero = ensureHeroItems(animeItems.slice(0, 3).map((item) => ({
    id: item.id,
    title: item.title,
    coverUrl: buildImageProxyUrl(item.coverUrl) ?? item.coverUrl
  })));

  const snapshots: DashboardVm["snapshots"] = {
    anime: items.filter((item) => item.module === "anime").slice(0, 3).map((item) => ({ id: item.id, title: item.title })),
    comic: items.filter((item) => item.module === "comic").slice(0, 3).map((item) => ({ id: item.id, title: item.title })),
    novel: items.filter((item) => item.module === "novel").slice(0, 3).map((item) => ({ id: item.id, title: item.title })),
    game: items.filter((item) => item.module === "game").slice(0, 3).map((item) => ({ id: item.id, title: item.title })),
    goods: items.filter((item) => item.module === "goods").slice(0, 3).map((item) => ({ id: item.id, title: item.title })),
    circle: items.filter((item) => item.module === "circle").slice(0, 3).map((item) => ({ id: item.id, title: item.title }))
  };

  const progressByItem = new Map(
    progress.map((p) => [p.itemId, `${p.current}${p.total ? `/${p.total}` : ""} ${p.unit}`])
  );

  const recentAnime = animeItems.slice(0, 6).map((item) => ({
    id: item.id,
    title: item.title,
    progress: progressByItem.get(item.id) ?? "未开始",
    coverUrl: buildImageProxyUrl(item.coverUrl) ?? item.coverUrl
  }));

  return {
    hero,
    heroShowcase: {},
    stats: {
      weeklyWatchDuration: 340,
      monthlyWatchDuration: 1260,
      totalWatchDuration: 4820,
      weeklyEpisodes: 12,
      monthlyEpisodes: 43
    },
    recordSummary: {
      weeklyProgressRecords: 12,
      weeklyMoments: 3,
      weeklyUpdates: 5,
      monthlyProgressRecords: 43,
      monthlyMoments: 9,
      monthlyUpdates: 18,
      highestRating: {
        score: 9.2,
        title: "地狱乐 第二季"
      }
    },
    snapshots,
    recentAnime,
    todayTimeline: [
      { time: "18:00", title: "地狱乐 第二季", episode: "EP 7" },
      { time: "19:30", title: "鬼人幻灯抄", episode: "EP 3" },
      { time: "22:00", title: "随兴旅", episode: "EP 10" }
    ]
  };
}

export async function getDashboardVm(ownerUserId: string): Promise<DashboardVm> {
  if (!shouldUseBackendMainPath()) {
    return getDashboardVmFromMock(ownerUserId);
  }

  try {
    const [remote, mine] = await Promise.all([fetchDashboardVm(), fetchMineProfile().catch(() => null)]);
    return {
      ...remote,
      stats: {
        ...remote.stats,
        totalWatchDuration: remote.stats.totalWatchDuration ?? remote.stats.monthlyWatchDuration ?? 0
      },
      recordSummary: remote.recordSummary ?? {
        weeklyProgressRecords: remote.stats.weeklyEpisodes ?? 0,
        weeklyMoments: 0,
        weeklyUpdates: 0,
        monthlyProgressRecords: remote.stats.monthlyEpisodes ?? 0,
        monthlyMoments: 0,
        monthlyUpdates: 0,
        highestRating: null
      },
      hero: ensureHeroItems((remote.hero ?? []).map((item) => ({
        ...item,
        coverUrl: buildImageProxyUrl(item.coverUrl) ?? item.coverUrl
      }))),
      heroShowcase: mine?.showcase ?? {},
      todayTimeline: remote.todayTimeline ?? []
    };
  } catch {
    return getDashboardVmFromMock(ownerUserId);
  }
}
