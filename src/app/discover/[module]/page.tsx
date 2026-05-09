import Link from "next/link";
import { notFound } from "next/navigation";
import { DiscoverResultCard } from "@/components/discover/DiscoverResultCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { ModuleType } from "@/domain/entities/common";
import { getDiscoverVm } from "@/modules/discover/services/discover-service";

const modules: ModuleType[] = ["anime", "comic", "novel", "game", "goods"];

type SearchParams = Promise<{ source?: string; q?: string }>;

export default async function DiscoverModulePage({
  params,
  searchParams
}: {
  params: Promise<{ module: string }>;
  searchParams: SearchParams;
}) {
  const { module } = await params;
  if (!modules.includes(module as ModuleType)) {
    notFound();
  }

  const query = await searchParams;
  const vm = await getDiscoverVm(module as ModuleType, query.source, query.q);

  return (
    <div className="space-y-5">
      <PageHeader title={`发现 / ${module}`} subtitle="来源切换、搜索、预览、导入（模块隔离）" />

      <section className="surface-base rounded-card p-3">
        <p className="mb-2 text-[11px] uppercase tracking-[0.16em] text-slate-500">Modules</p>
        <div className="flex flex-wrap gap-2">
          {modules.map((entry) => (
            <Link
              key={entry}
              href={`/discover/${entry}`}
              className={`focus-ring px-3 py-1 text-xs transition ${
                entry === module ? "chip-active" : "chip"
              }`}
            >
              {entry}
            </Link>
          ))}
        </div>
      </section>

      <section className="surface-base rounded-card p-4">
        <p className="mb-2 text-[11px] uppercase tracking-[0.16em] text-slate-500">Sources</p>
        <div className="flex flex-wrap items-center gap-2">
          {vm.availableSources.map((source) => (
            <Link
              key={source}
              href={`/discover/${module}?source=${source}${query.q ? `&q=${encodeURIComponent(query.q)}` : ""}`}
              className={`focus-ring px-3 py-1 text-xs transition ${
                source === vm.source ? "chip-active" : "chip"
              }`}
            >
              {source}
            </Link>
          ))}
        </div>

        <form className="mt-3 flex gap-2" action={`/discover/${module}`} method="get">
          <input type="hidden" name="source" value={vm.source} />
          <input
            name="q"
            defaultValue={query.q ?? ""}
            placeholder="搜索标题"
            className="focus-ring h-10 flex-1 rounded-full border border-white/20 bg-white/8 px-4 text-sm text-slate-100 placeholder:text-slate-400"
          />
          <button
            type="submit"
            className="focus-ring btn-primary h-10 px-4 text-sm"
          >
            搜索
          </button>
        </form>
      </section>

      {vm.state === "empty" ? (
        <section className="surface-base rounded-card p-4 text-sm text-slate-600">暂无结果，请调整关键词或切换来源。</section>
      ) : (
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {vm.items.map((item) => (
            <DiscoverResultCard key={item.sourceItemId} item={item} />
          ))}
        </section>
      )}
    </div>
  );
}
