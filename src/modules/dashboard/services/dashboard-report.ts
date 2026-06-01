type MonthlyReportInput = {
  stats: {
    monthlyWatchDuration: number;
    monthlyEpisodes: number;
    totalWatchDuration: number;
  };
  recordSummary: {
    monthlyProgressRecords: number;
    monthlyMoments: number;
    monthlyUpdates: number;
    highestRating: { score: number; title: string } | null;
  };
};

type AnnualReportInput = MonthlyReportInput;

function formatHours(minutes: number): string {
  const safeMinutes = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safeMinutes / 60);
  const rest = safeMinutes % 60;
  if (hours <= 0) {
    return `${rest} 分钟`;
  }
  if (rest === 0) {
    return `${hours} 小时`;
  }
  return `${hours} 小时 ${rest} 分钟`;
}

export function buildMonthlyAcgnReport(input: MonthlyReportInput) {
  const monthlyRecords =
    input.recordSummary.monthlyProgressRecords +
    input.recordSummary.monthlyMoments +
    input.recordSummary.monthlyUpdates;
  const highlight = input.recordSummary.highestRating
    ? `${input.recordSummary.highestRating.title} · ${input.recordSummary.highestRating.score}`
    : "本月还没有评分高光";
  const shareLine = `本月记录 ${monthlyRecords} 次 ACGN 动作，观看 ${formatHours(input.stats.monthlyWatchDuration)}，推进 ${input.stats.monthlyEpisodes} 集。`;

  return {
    title: "本月 ACGN 报告",
    badge: "非 AI",
    monthlyRecords,
    watchTimeText: formatHours(input.stats.monthlyWatchDuration),
    episodeText: `${Math.max(0, input.stats.monthlyEpisodes)} 集`,
    momentText: `${Math.max(0, input.recordSummary.monthlyMoments)} 条感想`,
    updateText: `${Math.max(0, input.recordSummary.monthlyUpdates)} 次更新`,
    highlight,
    shareLine
  };
}

export function buildAnnualAcgnReport(input: AnnualReportInput) {
  const monthlyRecords =
    input.recordSummary.monthlyProgressRecords +
    input.recordSummary.monthlyMoments +
    input.recordSummary.monthlyUpdates;
  const highlight = input.recordSummary.highestRating
    ? `${input.recordSummary.highestRating.title} · ${input.recordSummary.highestRating.score}`
    : "还没有年度高光素材";
  const archiveWatchTimeText = formatHours(input.stats.totalWatchDuration);
  const shareLine = `年度回顾素材：累计观看 ${archiveWatchTimeText}，本月新增 ${monthlyRecords} 次记录，当前高光 ${highlight}。`;

  return {
    title: "年度 ACGN 回顾预览",
    badge: "真实记录",
    archiveWatchTimeText,
    monthlyMomentumText: `${monthlyRecords} 次记录 / ${Math.max(0, input.stats.monthlyEpisodes)} 集`,
    momentText: `${Math.max(0, input.recordSummary.monthlyMoments)} 条感想`,
    highlight,
    readiness:
      input.stats.totalWatchDuration > 0 || monthlyRecords > 0
        ? "已有可生成年度回顾的真实记录素材"
        : "先记录进度、感想和评分，年度回顾会从真实数据开始积累",
    shareLine
  };
}
