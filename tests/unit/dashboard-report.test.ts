import { describe, expect, it } from "vitest";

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
