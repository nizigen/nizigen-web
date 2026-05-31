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

const tabs: Array<{ key: SettingsTab; label: string; summary: string }> = [
  { key: "general", label: "通用", summary: "语言与日常使用习惯" },
  { key: "appearance", label: "外观", summary: "主题与显示方式" },
  { key: "notifications", label: "通知", summary: "站内提醒与打扰控制" },
  { key: "dataBackup", label: "备份与导入", summary: "导出、导入和缓存清理" },
  { key: "discoverSources", label: "发现来源", summary: "发现页数据从哪里来" },
  { key: "accountSecurity", label: "账号与安全", summary: "会话与设备安全" },
  { key: "cloudStorage", label: "云存储", summary: "绑定存储账号与上传去向" }
];

export function SettingsLayout({
  vm,
  sourceSettings,
  backupJson,
  health,
  metrics
}: {
  vm: SettingsVm;
  sourceSettings: DiscoverSourceSettings;
  backupJson: string;
  health: SettingsHealthVm | null;
  metrics: SettingsMetricsVm | null;
}) {
  const [active, setActive] = useState<SettingsTab>("general");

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
      <nav className="-mx-1 overflow-x-auto border-b border-white/8 pb-1">
        <ul className="flex min-w-max gap-1 px-1">
          {tabs.map((tab) => (
            <li key={tab.key}>
              <button
                onClick={() => setActive(tab.key)}
                className={`min-h-11 rounded-xl px-4 py-2 text-left text-sm transition ${
                  active === tab.key
                    ? "bg-white/[0.075] text-white"
                    : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                }`}
              >
                <span className="block font-medium">{tab.label}</span>
                <span className="hidden text-xs text-slate-500 lg:block">{tab.summary}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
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
