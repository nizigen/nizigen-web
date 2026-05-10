import Link from "next/link";
import { notFound } from "next/navigation";
import { DiscoverResultCard } from "@/components/discover/DiscoverResultCard";
import { ModuleType } from "@/domain/entities/common";
import { getDiscoverVm, runDiscoverImportAction } from "@/modules/discover/services/discover-service";

const modules: ModuleType[] = ["anime", "comic", "novel", "game", "goods"];

type SearchParams = Promise<{ source?: string; q?: string; action?: string; sourceItemId?: string }>;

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
  const actionMessage =
    query.action === "import"
      ? await runDiscoverImportAction(module as ModuleType, query.sourceItemId, query.source, query.q)
      : null;
  const vm = await getDiscoverVm(module as ModuleType, query.source, query.q);
  const keyword = query.q?.trim() ?? "";
  const isSearching = keyword.length > 0;

  return (
    <div className="space-y-5 pb-4">
      <h1 className="text-sm font-medium tracking-wide text-slate-300">{`发现 / ${module}`}</h1>
      {actionMessage ? <p className="surface-base rounded-card border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{actionMessage}</p> : null}

      <section className="rounded-3xl bg-[#1f2638]/70 p-4 backdrop-blur-md">
        <div className="flex flex-nowrap gap-6 overflow-x-auto pb-1 text-[18px]">
          {modules.map((entry) => (
            <Link
              key={entry}
              href={`/discover/${entry}`}
              className={`focus-ring relative whitespace-nowrap pb-1 transition ${
                entry === module ? "text-white" : "text-slate-400"
              }`}
            >
              {entry === "anime" ? "日漫" : entry === "comic" ? "国漫" : entry === "novel" ? "剧场" : entry === "game" ? "美漫" : "特摄"}
              {entry === module ? <span className="absolute -bottom-0.5 left-0 h-1 w-8 rounded-full bg-rose-500" /> : null}
            </Link>
          ))}
        </div>

        <form className="mt-4 flex items-center gap-3" action={`/discover/${module}`} method="get">
          <input type="hidden" name="source" value={vm.source} />
          <div className="flex h-12 flex-1 items-center rounded-full border border-white/10 bg-gradient-to-b from-[#2b2f39] to-[#1d2129] px-4 text-slate-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_10px_30px_rgba(0,0,0,0.35)]">
            <input
              name="q"
              defaultValue={query.q ?? ""}
              placeholder="有问题，尽管问"
              className="h-full w-full bg-transparent text-[16px] leading-none text-slate-100 outline-none placeholder:text-slate-400"
            />
          </div>
          <button
            type="submit"
            className="flex h-12 min-w-20 items-center justify-center rounded-full border border-white/15 bg-white/10 px-4 text-sm font-semibold text-slate-100 outline-none transition hover:bg-white/15 focus-visible:border-white/40"
            aria-label="搜索"
          >
            搜索
          </button>
          {isSearching ? (
            <Link
              href={`/discover/${module}?source=${vm.source}`}
              className="flex h-12 min-w-20 items-center justify-center rounded-full border border-white/15 bg-white/10 px-3 text-xs font-medium text-slate-100 outline-none transition hover:bg-white/15 focus-visible:border-white/40"
            >
              返回推荐
            </Link>
          ) : null}
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {vm.availableSources.map((source) => (
            <Link
              key={source}
              href={`/discover/${module}?source=${source}${query.q ? `&q=${encodeURIComponent(query.q)}` : ""}`}
              className={`focus-ring rounded-full px-3 py-1 text-[11px] transition ${
                source === vm.source ? "bg-white/18 text-white" : "bg-white/6 text-slate-300"
              }`}
            >
              {source}
            </Link>
          ))}
        </div>
      </section>

      {!isSearching && vm.items.length > 0 ? (
        <section className="overflow-hidden rounded-2xl bg-[#1f2638]/45">
          <div className="aspect-[16/8] bg-slate-900/50">
            {vm.items[0]?.coverUrl ? (
              <img src={vm.items[0].coverUrl} alt={vm.items[0].title} className="h-full w-full object-cover" />
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="flex items-end justify-between">
        <h2 className="text-3xl font-semibold tracking-tight text-white">
          {isSearching ? `关键词结果：${keyword}` : "热门推荐"}
        </h2>
        <span className="text-lg text-slate-400">{isSearching ? `共 ${vm.items.length} 条` : "查看更多"}</span>
      </section>

      {vm.state === "empty" ? (
        <section className="rounded-2xl bg-white/5 p-4 text-sm text-slate-300">暂无结果，请调整关键词或切换来源。</section>
      ) : (
        <section className="grid grid-cols-3 gap-3">
          {vm.items.map((item) => (
            <DiscoverResultCard
              key={item.sourceItemId}
              item={item}
              importHref={`/discover/${module}?source=${vm.source}${query.q ? `&q=${encodeURIComponent(query.q)}` : ""}&action=import&sourceItemId=${encodeURIComponent(item.sourceItemId)}`}
            />
          ))}
        </section>
      )}
    </div>
  );
}
