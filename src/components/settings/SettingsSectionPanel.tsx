"use client";

import type { SettingsTab } from "@/components/settings/SettingsLayout";
import type { SettingsVm, DiscoverSourceSettings, SettingsHealthVm, SettingsMetricsVm } from "@/modules/settings/services/settings-service";
import {
  GeneralControls,
  AppearanceControls,
  NotificationsControls,
  DataBackupControls,
  DiscoverSourcesControls,
  AccountSecurityControls,
  CloudStorageControls
} from "./SectionControls";

export function SettingsSectionPanel({
  activeTab,
  vm,
  sourceSettings,
  backupJson,
  health,
  metrics
}: {
  activeTab: SettingsTab;
  vm: SettingsVm;
  sourceSettings: DiscoverSourceSettings;
  backupJson: string;
  health: SettingsHealthVm | null;
  metrics: SettingsMetricsVm | null;
}) {
  switch (activeTab) {
    case "general":
      return <GeneralControls vm={vm} />;
    case "appearance":
      return <AppearanceControls vm={vm} />;
    case "notifications":
      return <NotificationsControls vm={vm} />;
    case "dataBackup":
      return <DataBackupControls vm={vm} backupJson={backupJson} />;
    case "discoverSources":
      return <DiscoverSourcesControls vm={vm} sourceSettings={sourceSettings} />;
    case "accountSecurity":
      return <AccountSecurityControls />;
    case "cloudStorage":
      return <CloudStorageControls vm={vm} />;
    default:
      return <p className="text-slate-400">从左边先选一个你想调整的分区。</p>;
  }
}
