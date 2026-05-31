import { SettingsLayout } from "@/components/settings/SettingsLayout";
import {
  exportSettingsBackupJson,
  getSettingsPageVm,
  getDiscoverSourceSettingsVm
} from "@/modules/settings/services/settings-service";

export default async function SettingsPage() {
  const pageVm = await getSettingsPageVm();
  const vm = pageVm.vm;
  const sourceSettings = await getDiscoverSourceSettingsVm();
  const backupJson = exportSettingsBackupJson();

  return (
    <SettingsLayout
      vm={vm}
      sourceSettings={sourceSettings}
      backupJson={backupJson}
      health={pageVm.health}
      metrics={pageVm.metrics}
    />
  );
}
