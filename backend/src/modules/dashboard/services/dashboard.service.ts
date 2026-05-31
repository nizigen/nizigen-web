import { Injectable } from "@nestjs/common";
import { DashboardResponseDto } from "@/modules/dashboard/dto/dashboard-response.dto";
import { DashboardRepository } from "@/modules/dashboard/repositories/dashboard.repository";
import { estimateWatchDurationMinutes } from "@/modules/dashboard/services/watch-duration";

@Injectable()
export class DashboardService {
  constructor(private readonly repo: DashboardRepository) {}

  async getDashboard(ownerUserId: string): Promise<DashboardResponseDto> {
    const now = Date.now();
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
    const monthAgo = now - 30 * 24 * 60 * 60 * 1000;
    const weekAgoDate = new Date(weekAgo);
    const monthAgoDate = new Date(monthAgo);
    const [items, durationItems, progress, weeklyMoments, monthlyMoments, weeklyUpdates, monthlyUpdates, highestRating] = await Promise.all([
      this.repo.getRecentItems(ownerUserId),
      this.repo.getItemsForDuration(ownerUserId),
      this.repo.getProgressRecords(ownerUserId),
      this.repo.countMomentsSince(ownerUserId, weekAgoDate),
      this.repo.countMomentsSince(ownerUserId, monthAgoDate),
      this.repo.countCalendarUpdatesSince(ownerUserId, weekAgoDate),
      this.repo.countCalendarUpdatesSince(ownerUserId, monthAgoDate),
      this.repo.getHighestRatingSince(ownerUserId, monthAgoDate)
    ]);

    const progressMap = new Map(
      progress.map((row: { itemId: string; current: number; total: number | null; unit: string }) => [
        row.itemId,
        `${row.current}${row.total ? `/${row.total}` : ""} ${row.unit}`
      ])
    );

    const anime = items.filter((item: { module: string }) => item.module === "anime");
    const durationRows = durationItems.map((item) => {
      const progressRow = item.progressRecords?.[0] ?? null;
      return {
        minutes: estimateWatchDurationMinutes({
          module: item.module,
          metadata: item.metadata,
          progress: progressRow
        }),
        updatedAt: progressRow?.updatedAt instanceof Date ? progressRow.updatedAt.getTime() : 0
      };
    });
    const weeklyWatchDuration = durationRows.reduce(
      (total, row) => row.updatedAt >= weekAgo ? total + row.minutes : total,
      0
    );
    const monthlyWatchDuration = durationRows.reduce(
      (total, row) => row.updatedAt >= monthAgo ? total + row.minutes : total,
      0
    );
    const totalWatchDuration = durationRows.reduce((total, row) => total + row.minutes, 0);
    const weeklyEpisodes = progress.filter((row: { updatedAt: Date }) => row.updatedAt.getTime() >= weekAgo).length;
    const monthlyEpisodes = progress.filter((row: { updatedAt: Date }) => row.updatedAt.getTime() >= monthAgo).length;

    return {
      hero: anime.slice(0, 3).map((item) => ({ id: item.id, title: item.title, coverUrl: item.coverUrl })),
      stats: {
        weeklyWatchDuration,
        monthlyWatchDuration,
        totalWatchDuration,
        weeklyEpisodes,
        monthlyEpisodes
      },
      recordSummary: {
        weeklyProgressRecords: weeklyEpisodes,
        weeklyMoments,
        weeklyUpdates,
        monthlyProgressRecords: monthlyEpisodes,
        monthlyMoments,
        monthlyUpdates,
        highestRating: highestRating
          ? {
              score: Number(highestRating.score),
              title: highestRating.item.title
            }
          : null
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
