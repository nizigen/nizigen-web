export class DashboardResponseDto {
  hero!: Array<{ id: string; title: string; coverUrl?: string | null }>;
  stats!: {
    weeklyWatchDuration: number;
    monthlyWatchDuration: number;
    totalWatchDuration: number;
    weeklyEpisodes: number;
    monthlyEpisodes: number;
  };
  recordSummary!: {
    weeklyProgressRecords: number;
    weeklyMoments: number;
    weeklyUpdates: number;
    monthlyProgressRecords: number;
    monthlyMoments: number;
    monthlyUpdates: number;
    highestRating: { score: number; title: string } | null;
  };
  snapshots!: Record<string, Array<{ id: string; title: string }>>;
  recentAnime!: Array<{ id: string; title: string; progress: string; coverUrl?: string | null }>;
  todayTimeline!: Array<{ time: string; title: string; episode: string }>;
}
