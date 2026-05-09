import { Injectable } from "@nestjs/common";
import { DashboardRepository } from "@/modules/dashboard/repositories/dashboard.repository";
import { DashboardResponseDto } from "@/modules/dashboard/dto/dashboard-response.dto";

@Injectable()
export class DashboardService {
  constructor(private readonly repo: DashboardRepository) {}

  async getDashboard(ownerUserId: string): Promise<DashboardResponseDto> {
    const [items, progress] = await Promise.all([
      this.repo.getRecentItems(ownerUserId),
      this.repo.getProgressRecords(ownerUserId)
    ]);

    const progressMap = new Map(
      progress.map((row: { itemId: string; current: number; total: number | null; unit: string }) => [row.itemId, `${row.current}${row.total ? `/${row.total}` : ""} ${row.unit}`])
    );

    const anime = items.filter((item: { module: string }) => item.module === "anime");

    return {
      hero: anime.slice(0, 3).map((item) => ({ id: item.id, title: item.title, coverUrl: item.coverUrl })),
      stats: {
        weeklyWatchDuration: 0,
        monthlyWatchDuration: 0,
        weeklyEpisodes: progress.length,
        monthlyEpisodes: progress.length
      },
      snapshots: {
        anime: items.filter((item: { module: string }) => item.module === "anime").slice(0, 3).map((item: { id: string; title: string }) => ({ id: item.id, title: item.title })),
        comic: items.filter((item: { module: string }) => item.module === "comic").slice(0, 3).map((item: { id: string; title: string }) => ({ id: item.id, title: item.title })),
        novel: items.filter((item: { module: string }) => item.module === "novel").slice(0, 3).map((item: { id: string; title: string }) => ({ id: item.id, title: item.title })),
        game: items.filter((item: { module: string }) => item.module === "game").slice(0, 3).map((item: { id: string; title: string }) => ({ id: item.id, title: item.title })),
        goods: items.filter((item: { module: string }) => item.module === "goods").slice(0, 3).map((item: { id: string; title: string }) => ({ id: item.id, title: item.title }))
      },
      recentAnime: anime.slice(0, 6).map((item: { id: string; title: string; coverUrl: string | null }) => ({
        id: item.id,
        title: item.title,
        progress: progressMap.get(item.id) ?? "未开始",
        coverUrl: item.coverUrl
      })),
      todayTimeline: []
    };
  }
}
