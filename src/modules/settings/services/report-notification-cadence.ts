export type ReportNotificationCadence = {
  key: "monthly" | "annual";
  label: string;
  trigger: string;
  delivery: string;
  boundary: string;
};

export function getReportNotificationCadence(): ReportNotificationCadence[] {
  return [
    {
      key: "monthly",
      label: "月度记录",
      trigger: "每月 1 日",
      delivery: "生成并推送上月 ACGN 记录",
      boundary: "不在 Dashboard 常驻展示月报正文"
    },
    {
      key: "annual",
      label: "年度记录",
      trigger: "每年 1 月 1 日",
      delivery: "生成并推送上一年 ACGN 回顾",
      boundary: "不在 Dashboard 常驻展示年报正文"
    }
  ];
}
