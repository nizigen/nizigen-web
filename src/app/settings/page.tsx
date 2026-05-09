import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  clearSettingsCache,
  exportSettingsBackupJson,
  getDiscoverSourceSettings,
  getSettingsVm,
  importSettingsBackupJson,
  setCloudNsfwProvider,
  setDiscoverSourceEnabled,
  updateDiscoverSourcePriority
} from "@/modules/settings/services/settings-service";

type DiscoverModule = "anime" | "comic" | "novel" | "game" | "goods";
type SearchParams = Promise<{
  action?: "disable-source" | "enable-source" | "prefer-source" | "backup-import-demo" | "backup-clear-cache" | "set-nsfw-provider";
  module?: DiscoverModule;
  source?: string;
  provider?: string;
}>;

const modules: DiscoverModule[] = ["anime", "comic", "novel", "game", "goods"];

function isDiscoverModule(value?: string): value is DiscoverModule {
  return Boolean(value && modules.includes(value as DiscoverModule));
}

function runQueryAction(action?: string, module?: string, source?: string, provider?: string): string | null {
  if (action === "disable-source" && isDiscoverModule(module) && source) {
    setDiscoverSourceEnabled(module, source, false);
    return `已禁用来源: ${module}/${source}`;
  }
  if (action === "enable-source" && isDiscoverModule(module) && source) {
    setDiscoverSourceEnabled(module, source, true);
    return `已启用来源: ${module}/${source}`;
  }
  if (action === "prefer-source" && isDiscoverModule(module) && source) {
    const current = getDiscoverSourceSettings()[module].priority;
    updateDiscoverSourcePriority(module, [source, ...current.filter((entry) => entry !== source)]);
    return `已调整优先级: ${module}/${source} 置顶`;
  }
  if (action === "backup-clear-cache") {
    clearSettingsCache();
    return "已清理 settings 本地缓存";
  }
  if (action === "backup-import-demo") {
    const exported = exportSettingsBackupJson();
    const summary = importSettingsBackupJson(exported);
    return `导入完成：created=${summary.created} updated=${summary.updated} skipped=${summary.skipped}`;
  }
  if (action === "set-nsfw-provider") {
    setCloudNsfwProvider(provider);
    return provider ? `已绑定 NSFW provider: ${provider}` : "已解绑 NSFW provider";
  }
  return null;
}

export default async function SettingsPage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const actionMessage = runQueryAction(query.action, query.module, query.source, query.provider);
  const vm = getSettingsVm();
  const sourceSettings = getDiscoverSourceSettings();
  const backupJson = exportSettingsBackupJson();

  return (
    <div className="space-y-5">
      <PageHeader title="设置" subtitle="系统配置中心（7 分类）" />
      {actionMessage ? <p className="surface-base rounded-card border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{actionMessage}</p> : null}

      <section className="grid gap-3 md:grid-cols-2">
        {vm.categories.map((category) => (
          <article key={category.key} className="surface-base rounded-card p-4">
            <h2 className="text-sm font-semibold tracking-tight">{category.label}</h2>
            <p className="mt-1 text-sm text-slate-600">{category.summary}</p>
          </article>
        ))}
      </section>

      <section className="surface-base rounded-card p-4 text-sm text-slate-600">
        <h3 className="font-semibold">Discover Sources Priority</h3>
        <ul className="mt-2 space-y-1">
          {Object.entries(vm.discoverSourcePriority).map(([module, sources]) => (
            <li key={module}>
              {module}: {sources.join(" > ")}
            </li>
          ))}
        </ul>
        <div className="mt-3 space-y-2">
          {modules.map((module) => (
            <div key={module} className="surface-soft rounded-2xl p-2">
              <p className="text-xs font-semibold tracking-wide">{module}</p>
              <div className="mt-1 flex flex-wrap gap-2">
                {sourceSettings[module].priority.map((source) => (
                  <div key={`${module}-${source}`} className="flex items-center gap-1">
                    <Link
                      href={`/settings?action=prefer-source&module=${module}&source=${source}`}
                      className="focus-ring btn-secondary px-2 py-1 text-xs"
                    >
                      置顶 {source}
                    </Link>
                    {sourceSettings[module].enabled[source] ? (
                      <Link
                        href={`/settings?action=disable-source&module=${module}&source=${source}`}
                        className="focus-ring rounded-full border border-amber-300 bg-amber-50/80 px-2 py-1 text-xs text-amber-700 hover:bg-amber-100"
                      >
                        禁用
                      </Link>
                    ) : (
                      <Link
                        href={`/settings?action=enable-source&module=${module}&source=${source}`}
                        className="focus-ring rounded-full border border-emerald-300 bg-emerald-50/80 px-2 py-1 text-xs text-emerald-700 hover:bg-emerald-100"
                      >
                        启用
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <Link
          href="/discover/anime"
          className="focus-ring btn-primary mt-3 inline-block px-4 py-2 text-xs"
        >
          前往 Discover 验证来源切换
        </Link>
      </section>

      <section className="surface-base rounded-card p-4 text-sm text-slate-600">
        <h3 className="font-semibold">Data & Backup</h3>
        <p className="mt-2">支持 JSON 导出/导入以及缓存清理（导入校验 schemaVersion）。</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link href="/settings?action=backup-import-demo" className="focus-ring btn-secondary px-3 py-1 text-xs">
            导入演示备份
          </Link>
          <Link
            href="/settings?action=backup-clear-cache"
            className="focus-ring rounded-full border border-rose-300 bg-rose-50/70 px-3 py-1 text-xs text-rose-700 hover:bg-rose-100"
          >
            清理缓存
          </Link>
        </div>
        <pre className="mt-3 max-h-56 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">{backupJson}</pre>
      </section>

      <section className="surface-base rounded-card p-4 text-sm text-slate-600">
        <h3 className="font-semibold">Cloud Storage Lanes</h3>
        <p className="mt-2">normal: {vm.cloudStorage.normalProviders.join(", ")}</p>
        <p>nsfw: {vm.cloudStorage.nsfwProvider ?? "未绑定"}</p>
        <p>default normal: {vm.cloudStorage.defaultNormalTarget ?? "-"}</p>
        <p>default nsfw: {vm.cloudStorage.defaultNsfwTarget ?? "-"}</p>
        <p>policy: {vm.cloudStorage.classificationPolicy}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link
            href="/settings?action=set-nsfw-provider&provider=nsfw-dedicated"
            className="focus-ring btn-secondary px-3 py-1 text-xs"
          >
            绑定 NSFW
          </Link>
          <Link
            href="/settings?action=set-nsfw-provider"
            className="focus-ring rounded-full border border-rose-300 bg-rose-50/70 px-3 py-1 text-xs text-rose-700 hover:bg-rose-100"
          >
            解绑 NSFW
          </Link>
        </div>
      </section>
    </div>
  );
}
