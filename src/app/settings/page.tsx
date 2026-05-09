import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { getSettingsVm } from "@/modules/settings/services/settings-service";

export default function SettingsPage() {
  const vm = getSettingsVm();

  return (
    <div className="space-y-5">
      <PageHeader title="设置" subtitle="系统配置中心（7 分类）" />

      <section className="grid gap-3 md:grid-cols-2">
        {vm.categories.map((category) => (
          <article key={category.key} className="rounded-card border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-semibold">{category.label}</h2>
            <p className="mt-1 text-sm text-slate-600">{category.summary}</p>
          </article>
        ))}
      </section>

      <section className="rounded-card border border-slate-200 bg-white p-4 text-sm text-slate-600">
        <h3 className="font-semibold">Discover Sources Priority</h3>
        <ul className="mt-2 space-y-1">
          {Object.entries(vm.discoverSourcePriority).map(([module, sources]) => (
            <li key={module}>
              {module}: {sources.join(" > ")}
            </li>
          ))}
        </ul>
        <Link href="/discover/anime" className="focus-ring mt-3 inline-block rounded-lg border border-slate-300 px-3 py-2 text-xs hover:bg-slate-100">
          前往 Discover 验证来源切换
        </Link>
      </section>

      <section className="rounded-card border border-slate-200 bg-white p-4 text-sm text-slate-600">
        <h3 className="font-semibold">Cloud Storage Lanes</h3>
        <p className="mt-2">normal: {vm.cloudStorage.normalProviders.join(", ")}</p>
        <p>nsfw: {vm.cloudStorage.nsfwProvider ?? "未绑定"}</p>
        <p>policy: {vm.cloudStorage.classificationPolicy}</p>
      </section>
    </div>
  );
}
