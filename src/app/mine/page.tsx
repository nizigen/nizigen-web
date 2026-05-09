import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { getMineVm } from "@/modules/mine/services/mine-service";

export default function MinePage() {
  const vm = getMineVm();

  return (
    <div className="space-y-5">
      <PageHeader title="我的" subtitle="私有模式：身份、偏好、范围、分享控制" />

      <section className="rounded-card border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {vm.avatarUrl ? <img src={vm.avatarUrl} alt={vm.displayName} className="h-16 w-16 rounded-full object-cover" /> : null}
            <div>
              <h2 className="text-lg font-semibold">{vm.displayName}</h2>
              <p className="text-sm text-slate-600">{vm.headline}</p>
            </div>
          </div>
          <Link href="/mine/share" className="focus-ring rounded-lg border border-slate-300 px-3 py-2 text-xs hover:bg-slate-100">
            预览公开视图
          </Link>
        </div>
        <p className="mt-3 text-sm text-slate-600">{vm.bio}</p>
      </section>

      <section className="rounded-card border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-semibold">Persona Highlights（Top 3）</h3>
        <ul className="mt-2 space-y-2 text-sm text-slate-600">
          {vm.personaHighlights.map((entry) => (
            <li key={entry.title}>
              <span className="font-medium">{entry.title}</span> · {entry.summary}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-card border border-slate-200 bg-white p-4 text-sm text-slate-600">
        <h3 className="font-semibold">Share Policy</h3>
        <p className="mt-2">启用状态: {vm.share.enabled ? "enabled" : "disabled"}</p>
        <p>公开分区: {vm.share.publicSections.join(", ")}</p>
        <p>shareId: {vm.share.shareId}</p>
      </section>
    </div>
  );
}
