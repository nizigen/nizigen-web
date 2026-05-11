import { SettingsLayout } from "@/components/settings/SettingsLayout";
import { SettingsSectionPanel } from "@/components/settings/SettingsSectionPanel";
import {
  exportSettingsBackupJson,
  getSettingsPageVm,
  getDiscoverSourceSettings
} from "@/modules/settings/services/settings-service";

export default async function SettingsPage() {
  const pageVm = await getSettingsPageVm();
  const vm = pageVm.vm;
  const sourceSettings = getDiscoverSourceSettings();
  const backupJson = exportSettingsBackupJson();

  return (
    <SettingsLayout>
      {(activeTab) => (
        <SettingsSectionPanel
          activeTab={activeTab}
          vm={vm}
          sourceSettings={sourceSettings}
          backupJson={backupJson}
          health={pageVm.health}
          metrics={pageVm.metrics}
        />
      )}
    </SettingsLayout>
  );
}
