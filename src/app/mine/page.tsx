import Link from "next/link";
import { MineWriteForms } from "@/app/mine/MineWriteForms";
import { PageHeader } from "@/components/ui/PageHeader";
import { getMineVmForPage, runMineWriteAction } from "@/modules/mine/services/mine-service";

type SearchParams = Promise<{ action?: string }>;

export default async function MinePage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const actionMessage = await runMineWriteAction(query.action);
  const vm = await getMineVmForPage();

  return (
    <div className="space-y-5">
      <PageHeader title="我的" subtitle="私有模式：身份、偏好、范围、分享控制" />
      {actionMessage ? <p className="surface-base rounded-card border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{actionMessage}</p> : null}

      <section className="surface-base rounded-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {vm.avatarUrl ? <img src={vm.avatarUrl} alt={vm.displayName} className="h-16 w-16 rounded-full object-cover" /> : null}
            <div>
              <h2 className="text-lg font-semibold">{vm.displayName}</h2>
              <p className="text-sm text-slate-600">{vm.headline}</p>
            </div>
          </div>
          <Link href="/mine/share" className="focus-ring btn-secondary px-3 py-2 text-xs">
            预览公开视图
          </Link>
        </div>
        <p className="mt-3 text-sm text-slate-600">{vm.bio}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/mine?action=patch-profile" className="focus-ring btn-secondary px-3 py-1 text-xs">
            写入 profile
          </Link>
          <Link href="/mine?action=patch-share-policy" className="focus-ring btn-secondary px-3 py-1 text-xs">
            写入 share policy
          </Link>
          <Link href="/mine?action=patch-favorites" className="focus-ring btn-secondary px-3 py-1 text-xs">
            写入 favorites
          </Link>
          <Link href="/mine?action=patch-scope" className="focus-ring btn-secondary px-3 py-1 text-xs">
            写入 scope
          </Link>
        </div>
      </section>

      <section className="surface-base rounded-card p-4">
        <h3 className="text-sm font-semibold">Persona Highlights（Top 3）</h3>
        <ul className="mt-2 space-y-2 text-sm text-slate-600">
          {vm.personaHighlights.map((entry) => (
            <li key={entry.title}>
              <span className="font-medium">{entry.title}</span> · {entry.summary}
            </li>
          ))}
        </ul>
      </section>

      <section className="surface-base rounded-card p-4 text-sm text-slate-600">
        <h3 className="font-semibold">Share Policy</h3>
        <p className="mt-2">启用状态: {vm.share.enabled ? "enabled" : "disabled"}</p>
        <p>公开分区: {vm.share.publicSections.join(", ")}</p>
        <p>shareId: {vm.share.shareId}</p>
      </section>

      <MineWriteForms
        headline={vm.headline}
        publicSections={vm.share.publicSections}
        favorites={vm.favorites}
        scopeTags={vm.scope.scopeTags}
      />
    </div>
  );
}
