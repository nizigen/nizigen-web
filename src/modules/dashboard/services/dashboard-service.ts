import { mockItems, mockProgress } from "@/data/mock-content";
import { ModuleType } from "@/domain/entities/common";

export type DashboardVm = {
  hero: Array<{ id: string; title: string; coverUrl?: string }>;
  stats: {
    weeklyWatchDuration: number;
    monthlyWatchDuration: number;
    weeklyEpisodes: number;
    monthlyEpisodes: number;
  };
  snapshots: Record<ModuleType, Array<{ id: string; title: string }>>;
  recentAnime: Array<{ id: string; title: string; progress: string; coverUrl?: string }>;
  todayTimeline: Array<{ time: string; title: string; episode: string }>;
};

export function getDashboardVm(ownerUserId: string): DashboardVm {
  const items = mockItems.filter((item) => item.ownerUserId === ownerUserId);
  const progress = mockProgress.filter((p) => p.ownerUserId === ownerUserId);

  const animeItems = items.filter((item) => item.module === "anime");

  const hero = animeItems.slice(0, 3).map((item) => ({
    id: item.id,
    title: item.title,
    coverUrl: item.coverUrl
  }));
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
  const completedHero = [...hero];
  for (const entry of heroFallbackPool) {
    if (completedHero.length >= 3) {
      break;
    }
    completedHero.push(entry);
  }

  const snapshots: DashboardVm["snapshots"] = {
    anime: items.filter((item) => item.module === "anime").slice(0, 3).map((item) => ({ id: item.id, title: item.title })),
    comic: items.filter((item) => item.module === "comic").slice(0, 3).map((item) => ({ id: item.id, title: item.title })),
    novel: items.filter((item) => item.module === "novel").slice(0, 3).map((item) => ({ id: item.id, title: item.title })),
    game: items.filter((item) => item.module === "game").slice(0, 3).map((item) => ({ id: item.id, title: item.title })),
    goods: items.filter((item) => item.module === "goods").slice(0, 3).map((item) => ({ id: item.id, title: item.title }))
  };

  const progressByItem = new Map(
    progress.map((p) => [p.itemId, `${p.current}${p.total ? `/${p.total}` : ""} ${p.unit}`])
  );

  const recentAnime = animeItems.slice(0, 6).map((item) => ({
    id: item.id,
    title: item.title,
    progress: progressByItem.get(item.id) ?? "未开始",
    coverUrl: item.coverUrl
  }));

  return {
    hero: completedHero,
    stats: {
      weeklyWatchDuration: 340,
      monthlyWatchDuration: 1260,
      weeklyEpisodes: 12,
      monthlyEpisodes: 43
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
