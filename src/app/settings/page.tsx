import { SettingsLayout } from "@/components/settings/SettingsLayout";
import {
  exportSettingsBackupJson,
  getSettingsPageVm,
  getDiscoverSourceSettingsVm
} from "@/modules/settings/services/settings-service";

type SettingsPageProps = {
  searchParams?: Promise<{ tab?: string }>;
};

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const query = await searchParams;
  const pageVm = await getSettingsPageVm();
  const vm = pageVm.vm;
  const sourceSettings = await getDiscoverSourceSettingsVm();
  const backupJson = exportSettingsBackupJson();

  return (
    <SettingsLayout
      initialTab={query?.tab}
      vm={vm}
      sourceSettings={sourceSettings}
      backupJson={backupJson}
      health={pageVm.health}
      metrics={pageVm.metrics}
    />
  );
}
