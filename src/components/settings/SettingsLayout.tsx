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
    <div className="flex gap-0 min-h-[calc(100vh-8rem)]">
      <nav className="w-64 shrink-0 border-r border-white/10 pr-4">
        <h2 className="text-lg font-semibold text-white px-2 py-3">设置</h2>
        <ul className="space-y-1">
          {tabs.map((tab) => (
            <li key={tab.key}>
              <button
                onClick={() => setActive(tab.key)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition ${
                  active === tab.key
                    ? "bg-white/[0.08] text-white font-medium"
                    : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                }`}
              >
                <span className="block">{tab.label}</span>
                <span className="block text-xs text-slate-500 mt-0.5">{tab.summary}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <main className="flex-1 pl-8 pt-3">
        <SettingsSectionPanel
          activeTab={active}
          vm={vm}
          sourceSettings={sourceSettings}
          backupJson={backupJson}
          health={health}
          metrics={metrics}
        />
      </main>
    </div>
  );
}
