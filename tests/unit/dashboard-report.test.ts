import { describe, expect, it } from "vitest";

import { buildMonthlyAcgnReport } from "@/modules/dashboard/services/dashboard-report";

describe("dashboard monthly ACGN report", () => {
  it("builds a non-AI shareable monthly report from real summary counts", () => {
    const report = buildMonthlyAcgnReport({
      stats: {
        monthlyWatchDuration: 185,
        monthlyEpisodes: 8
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
});
