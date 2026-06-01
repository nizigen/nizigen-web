import { describe, expect, it } from "vitest";

import { buildNextWatchCandidates } from "@/modules/dashboard/services/dashboard-next-watch";
import { buildAnnualAcgnReport, buildMonthlyAcgnReport } from "@/modules/dashboard/services/dashboard-report";

describe("dashboard monthly ACGN report", () => {
  it("builds a non-AI shareable monthly report from real summary counts", () => {
    const report = buildMonthlyAcgnReport({
      stats: {
        monthlyWatchDuration: 185,
        monthlyEpisodes: 8,
        totalWatchDuration: 1260
      },
      recordSummary: {
        monthlyProgressRecords: 8,
        monthlyMoments: 3,
        monthlyUpdates: 6,
        highestRating: {
          title: "地狱乐 第二季",
          score: 9.2
        }
      }
    });

    expect(report).toMatchObject({
      title: "本月 ACGN 报告",
      badge: "非 AI",
      monthlyRecords: 17,
      watchTimeText: "3 小时 5 分钟",
      episodeText: "8 集",
      momentText: "3 条感想",
      updateText: "6 次更新",
      highlight: "地狱乐 第二季 · 9.2"
    });
    expect(report.shareLine).toBe("本月记录 17 次 ACGN 动作，观看 3 小时 5 分钟，推进 8 集。");
  });

  it("builds an annual preview from accumulated real records without AI prose", () => {
    const report = buildAnnualAcgnReport({
      stats: {
        monthlyWatchDuration: 185,
        monthlyEpisodes: 8,
        totalWatchDuration: 1260
      },
      recordSummary: {
        monthlyProgressRecords: 8,
        monthlyMoments: 3,
        monthlyUpdates: 6,
        highestRating: {
          title: "地狱乐 第二季",
          score: 9.2
        }
      }
    });

    expect(report).toMatchObject({
      title: "年度 ACGN 回顾预览",
      badge: "真实记录",
      archiveWatchTimeText: "21 小时",
      monthlyMomentumText: "17 次记录 / 8 集",
      momentText: "3 条感想",
      highlight: "地狱乐 第二季 · 9.2",
      readiness: "已有可生成年度回顾的真实记录素材"
    });
    expect(report.shareLine).toBe("年度回顾素材：累计观看 21 小时，本月新增 17 次记录，当前高光 地狱乐 第二季 · 9.2。");
  });
});

describe("dashboard next watch candidates", () => {
  it("prioritizes titles that are both today updates and recent watching records", () => {
    const candidates = buildNextWatchCandidates({
      recentAnime: [
        {
          id: "anime-1",
          title: "地狱乐 第二季",
          progress: "6/12 episode",
          coverUrl: "https://example.test/cover.jpg"
        },
        {
          id: "anime-2",
          title: "鬼人幻灯抄",
          progress: "2/12 episode"
        }
      ],
      todayTimeline: [
        {
          time: "18:00",
          title: "地狱乐 第二季",
          episode: "EP 7"
        },
        {
          time: "22:00",
          title: "随兴旅",
          episode: "EP 10"
        }
      ]
    });

    expect(candidates).toEqual([
      {
        title: "地狱乐 第二季",
        href: "/detail/anime/anime-1",
        reason: "18:00 更新 EP 7",
        evidence: "今日更新 + 最近在看",
        actionLabel: "继续记录",
        coverUrl: "https://example.test/cover.jpg"
      },
      {
        title: "鬼人幻灯抄",
        href: "/detail/anime/anime-2",
        reason: "当前进度 2/12 episode",
        evidence: "最近在看",
        actionLabel: "打开详情",
        coverUrl: undefined
      },
      {
        title: "随兴旅",
        href: "/calendar",
        reason: "22:00 更新 EP 10",
        evidence: "今日更新",
        actionLabel: "去追更中心"
      }
    ]);
  });
});
