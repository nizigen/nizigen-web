type RecentEntry = {
  id: string;
  title: string;
  progress: string;
  coverUrl?: string;
};

type TimelineEntry = {
  time: string;
  title: string;
  episode: string;
};

export type NextWatchCandidate = {
  title: string;
  href: string;
  reason: string;
  evidence: string;
  actionLabel: string;
  coverUrl?: string;
};

type NextWatchInput = {
  recentAnime: RecentEntry[];
  todayTimeline: TimelineEntry[];
};

function normalizeTitle(title: string): string {
  return title.trim().toLocaleLowerCase();
}

function buildUpdateReason(entry: TimelineEntry): string {
  return `${entry.time} 更新 ${entry.episode}`;
}

export function buildNextWatchCandidates(input: NextWatchInput): NextWatchCandidate[] {
  const recentByTitle = new Map(input.recentAnime.map((entry) => [normalizeTitle(entry.title), entry]));
  const updateMatchedRecent = input.todayTimeline.flatMap((entry) => {
    const recent = recentByTitle.get(normalizeTitle(entry.title));
    if (!recent) {
      return [];
    }
    return [{
      title: recent.title,
      href: `/detail/anime/${recent.id}`,
      reason: buildUpdateReason(entry),
      evidence: "今日更新 + 最近在看",
      actionLabel: "继续记录",
      coverUrl: recent.coverUrl
    }];
  });

  const matchedTitles = new Set(updateMatchedRecent.map((entry) => normalizeTitle(entry.title)));
  const recentOnly = input.recentAnime
    .filter((entry) => !matchedTitles.has(normalizeTitle(entry.title)))
    .map((entry) => ({
      title: entry.title,
      href: `/detail/anime/${entry.id}`,
      reason: `当前进度 ${entry.progress}`,
      evidence: "最近在看",
      actionLabel: "打开详情",
      coverUrl: entry.coverUrl
    }));

  const updateOnly = input.todayTimeline
    .filter((entry) => !recentByTitle.has(normalizeTitle(entry.title)))
    .map((entry) => ({
      title: entry.title,
      href: "/calendar",
      reason: buildUpdateReason(entry),
      evidence: "今日更新",
      actionLabel: "去追更中心"
    }));

  return [...updateMatchedRecent, ...recentOnly, ...updateOnly].slice(0, 3);
}
