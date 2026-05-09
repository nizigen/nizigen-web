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

      <section className="flex flex-wrap gap-2">
        {modules.map((entry) => (
          <Link
            key={entry}
            href={`/discover/${entry}`}
            className={`focus-ring rounded-full px-3 py-1 text-xs ${entry === module ? "bg-primary text-white" : "border border-slate-300 hover:bg-slate-100"}`}
          >
            {entry}
          </Link>
        ))}
      </section>

      <section className="rounded-card border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          {vm.availableSources.map((source) => (
            <Link
              key={source}
              href={`/discover/${module}?source=${source}${query.q ? `&q=${encodeURIComponent(query.q)}` : ""}`}
              className={`focus-ring rounded-full px-3 py-1 text-xs ${source === vm.source ? "bg-primary text-white" : "border border-slate-300 hover:bg-slate-100"}`}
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
            className="focus-ring h-10 flex-1 rounded-lg border border-slate-300 px-3 text-sm"
          />
          <button type="submit" className="focus-ring h-10 rounded-lg bg-primary px-3 text-sm text-white hover:opacity-90">
            搜索
          </button>
        </form>
      </section>

      {vm.state === "empty" ? (
        <section className="rounded-card border border-slate-200 bg-white p-4 text-sm text-slate-600">暂无结果，请调整关键词或切换来源。</section>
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
