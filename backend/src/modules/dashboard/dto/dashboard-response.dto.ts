export class DashboardResponseDto {
  hero!: Array<{ id: string; title: string; coverUrl?: string | null }>;
  stats!: {
    weeklyWatchDuration: number;
    monthlyWatchDuration: number;
    totalWatchDuration: number;
    weeklyEpisodes: number;
    monthlyEpisodes: number;
  };
  snapshots!: Record<string, Array<{ id: string; title: string }>>;
  recentAnime!: Array<{ id: string; title: string; progress: string; coverUrl?: string | null }>;
  todayTimeline!: Array<{ time: string; title: string; episode: string }>;
}
