"use client";

import { useState } from "react";
import { SettingsSectionPanel } from "@/components/settings/SettingsSectionPanel";
import type { SettingsVm, DiscoverSourceSettings, SettingsHealthVm, SettingsMetricsVm } from "@/modules/settings/services/settings-service";

export type SettingsTab =
  | "general"
  | "appearance"
  | "notifications"
  | "dataBackup"
  | "discoverSources"
  | "accountSecurity"
  | "cloudStorage";

function isSettingsTab(value: unknown): value is SettingsTab {
  return (
    value === "general" ||
    value === "appearance" ||
    value === "notifications" ||
    value === "dataBackup" ||
    value === "discoverSources" ||
    value === "accountSecurity" ||
    value === "cloudStorage"
  );
}

const tabGroups: Array<{
  title: string;
  summary: string;
  tabs: Array<{ key: SettingsTab; label: string; summary: string }>;
}> = [
  {
    title: "日常设置",
    summary: "先处理每天会碰到的偏好。",
    tabs: [
      { key: "general", label: "通用", summary: "语言与日常使用习惯" },
      { key: "appearance", label: "外观", summary: "主题与显示方式" },
      { key: "notifications", label: "通知", summary: "站内提醒与打扰控制" },
      { key: "dataBackup", label: "备份与导入", summary: "导出、导入和缓存清理" }
    ]
  },
  {
    title: "高级能力",
    summary: "来源、账号和云端连接集中放在这里。",
    tabs: [
      { key: "discoverSources", label: "发现来源", summary: "发现页数据从哪里来" },
      { key: "accountSecurity", label: "账号与安全", summary: "会话与设备安全" },
      { key: "cloudStorage", label: "云存储", summary: "绑定存储账号与上传去向" }
    ]
  }
];

const proCapabilities = [
  { label: "高级同步", state: "规划中", detail: "多端自动同步和更细的云端策略还没有开放。" },
  { label: "AI 整理", state: "任务内辅助", detail: "只进入导入、标签、OCR、摘要等具体任务，不做独立 AI 页面。" },
  { label: "高级统计", state: "素材阶段", detail: "月报和年报应按周期生成推送，不常驻首页展示。" },
  { label: "更多模板", state: "预设阶段", detail: "当前只有分享卡预设，不伪装成模板市场。" }
] as const;

export function SettingsLayout({
  initialTab,
  vm,
  sourceSettings,
  backupJson,
  health,
  metrics
}: {
  initialTab?: string;
  vm: SettingsVm;
  sourceSettings: DiscoverSourceSettings;
  backupJson: string;
  health: SettingsHealthVm | null;
  metrics: SettingsMetricsVm | null;
}) {
  const [active, setActive] = useState<SettingsTab>(isSettingsTab(initialTab) ? initialTab : "general");

  // Migration is handled server-side on first write via server actions.
  // Client-side direct API calls cause CORS; all writes go through "use server" actions.

  return (
    <section className="settings-page-surface min-h-[calc(100vh-8rem)] space-y-6 overflow-hidden rounded-[34px] p-5 shadow-[0_24px_90px_-48px_rgba(15,23,42,0.95)] sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-white">设置</h2>
          <p className="mt-1 text-sm text-slate-500">偏好、来源、备份和同步集中在这里，不把页面挤成表单窄列。</p>
        </div>
        {health ? <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">{health.status}</span> : null}
      </header>
      <nav className="grid gap-3 border-b border-white/8 pb-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)]">
        {tabGroups.map((group) => (
          <section key={group.title} className="min-w-0 space-y-2" aria-label={group.title}>
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 px-1">
              <h3 className="text-xs font-medium text-slate-300">{group.title}</h3>
              <p className="min-w-0 text-[11px] text-slate-500">{group.summary}</p>
            </div>
            <ul className="flex min-w-0 flex-wrap gap-1">
              {group.tabs.map((tab) => (
                <li key={tab.key} className="min-w-0">
                  <button
                    onClick={() => setActive(tab.key)}
                    className={`min-h-11 max-w-full rounded-xl px-4 py-2 text-left text-sm transition ${
                      active === tab.key
                        ? "bg-white/[0.075] text-white"
                        : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                    }`}
                  >
                    <span className="block truncate font-medium">{tab.label}</span>
                    <span className="hidden text-xs text-slate-500 xl:block">{tab.summary}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
      <section className="rounded-2xl border border-amber-200/15 bg-amber-200/[0.045] p-4" aria-label="Pro 能力边界">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-amber-100">Pro 能力边界</h3>
            <p className="mt-1 text-xs leading-5 text-slate-400">先把当前可用能力讲清楚；未开放能力只展示规划状态，不拦截现有流程。</p>
          </div>
          <span className="rounded-full border border-amber-200/20 bg-amber-200/10 px-3 py-1 text-xs text-amber-100">不伪装可用</span>
        </div>
        <div className="mt-3 grid gap-2 md:grid-cols-4">
          {proCapabilities.map((item) => (
            <div key={item.label} className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-100">{item.label}</p>
                <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-slate-400">{item.state}</span>
              </div>
              <p className="mt-1 text-[11px] leading-5 text-slate-500">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>
      <main className="w-full">
        <SettingsSectionPanel
          activeTab={active}
          vm={vm}
          sourceSettings={sourceSettings}
          backupJson={backupJson}
          health={health}
          metrics={metrics}
        />
      </main>
    </section>
  );
}
