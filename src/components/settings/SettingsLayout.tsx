"use client";

import { useState, useEffect } from "react";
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
  { key: "general", label: "General", summary: "通用偏好与基础行为" },
  { key: "appearance", label: "Appearance", summary: "外观与布局密度" },
  { key: "notifications", label: "Notifications", summary: "站内通知与免打扰" },
  { key: "dataBackup", label: "Data & Backup", summary: "导入导出与缓存清理" },
  { key: "discoverSources", label: "Discover Sources", summary: "来源优先级与可用性" },
  { key: "accountSecurity", label: "Account & Security", summary: "会话与设备管理" },
  { key: "cloudStorage", label: "Cloud Storage", summary: "普通/NSFW 存储车道" }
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

  useEffect(() => {
    import("@/modules/settings/services/settings-service").then(
      ({ migrateLocalToRemote }) => migrateLocalToRemote()
    ).catch(() => {});
  }, []);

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
