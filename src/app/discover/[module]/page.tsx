import Link from "next/link";
import { notFound } from "next/navigation";
import { DiscoverResultCard } from "@/components/discover/DiscoverResultCard";
import { ModuleType } from "@/domain/entities/common";
import { DiscoverBangumiSort, DiscoverFilters } from "@/modules/discover/core/types";
import { buildDiscoverListHref, buildDiscoverPreviewHref, getDiscoverVm, runDiscoverImportAction } from "@/modules/discover/services/discover-service";

type DiscoverModule = Extract<ModuleType, "anime" | "comic" | "novel" | "game" | "goods">;

const modules: DiscoverModule[] = ["anime", "comic", "novel", "game", "goods"];
const moduleLabels: Record<DiscoverModule, string> = {
  anime: "动画",
  comic: "漫画",
  novel: "小说",
  game: "游戏",
  goods: "周边"
};
const bangumiSortOptions: Array<{ value: DiscoverBangumiSort; label: string }> = [
  { value: "rank", label: "按排名" },
  { value: "heat", label: "按热度" },
  { value: "score", label: "按评分" }
];
const bangumiFormOptions: Partial<Record<DiscoverModule, string[]>> = {
  anime: ["TV", "OVA", "剧场版"]
};
const bangumiTagOptions: Partial<Record<DiscoverModule, string[]>> = {
  anime: ["搞笑", "原创", "轻小说改", "恋爱", "百合", "漫改", "校园", "战斗", "治愈", "奇幻", "日常", "青春", "悬疑", "科幻", "冒险", "热血", "异世界", "游戏改"],
  comic: ["搞笑", "原创", "恋爱", "百合", "漫改", "校园", "战斗", "治愈", "奇幻", "悬疑", "科幻", "冒险"]
};
const bangumiYearOptions = Array.from({ length: 20 }, (_, index) => String(2026 - index));

type SearchParams = Promise<{
  source?: string;
  q?: string;
  action?: string;
  sourceItemId?: string;
  tag?: string;
  year?: string;
  form?: string;
  sort?: DiscoverBangumiSort;
}>;

export default async function DiscoverModulePage({
  params,
  searchParams
}: {
  params: Promise<{ module: string }>;
  searchParams: SearchParams;
}) {
  const { module } = await params;
  if (!modules.includes(module as DiscoverModule)) {
    notFound();
  }
  const activeModule = module as DiscoverModule;

  const query = await searchParams;
  const filters: DiscoverFilters = {
    tag: query.tag?.trim() || undefined,
    year: query.year?.trim() || undefined,
    form: query.form?.trim() || undefined,
    sort: query.sort
  };
  const actionMessage =
    query.action === "import"
      ? await runDiscoverImportAction(activeModule, query.sourceItemId, query.source, query.q, filters)
      : null;
  const vm = await getDiscoverVm(activeModule, query.source, query.q, filters);
  const keyword = query.q?.trim() ?? "";
  const isSearching = keyword.length > 0;
  const hasActiveFilters = Boolean(filters.tag || filters.year || filters.form || filters.sort);
  const isFilteredView = isSearching || hasActiveFilters;
  const showBangumiFilters = vm.source === "bangumi" && (module === "anime" || module === "comic");
  const currentTagOptions = bangumiTagOptions[activeModule] ?? [];
  const currentFormOptions = bangumiFormOptions[activeModule] ?? [];
  const activeFilterLabels = [
    filters.tag ? `分类 ${filters.tag}` : null,
    filters.form ? `形式 ${filters.form}` : null,
    filters.year ? `年份 ${filters.year}` : null,
    filters.sort ? `排序 ${bangumiSortOptions.find((option) => option.value === filters.sort)?.label ?? filters.sort}` : null
  ].filter((entry): entry is string => Boolean(entry));

  return (
    <div className="space-y-5 pb-4">
      <div className="space-y-1">
        <p className="text-[11px] uppercase tracking-[0.22em] text-slate-400">下一部看什么</p>
        <h1 className="text-2xl font-semibold tracking-tight text-white">{moduleLabels[activeModule]}发现</h1>
        <p className="text-sm text-slate-300">先挑一部感兴趣的，再决定是收藏起来还是直接收进内容库。</p>
      </div>
      {actionMessage ? <p className="rounded-2xl border border-emerald-300/20 bg-emerald-500/10 p-3 text-xs text-emerald-100">{actionMessage}</p> : null}

      <section
        className={`rounded-3xl backdrop-blur-md ${
          isFilteredView
            ? "border border-white/8 bg-slate-950/45 px-5 py-4"
            : "bg-[#1f2638]/70 p-4"
        }`}
      >
        <div className="flex flex-nowrap gap-6 overflow-x-auto pb-1 text-[18px]">
          {modules.map((entry) => (
            <Link
              key={entry}
              href={`/discover/${entry}`}
              className={`focus-ring relative whitespace-nowrap pb-1 transition ${
                entry === module ? "text-white" : "text-slate-400"
              }`}
            >
              {moduleLabels[entry]}
              {entry === module ? <span className="absolute -bottom-0.5 left-0 h-1 w-8 rounded-full bg-rose-500" /> : null}
            </Link>
          ))}
        </div>

        <form className={`flex items-center gap-3 ${isFilteredView ? "mt-3" : "mt-4"}`} action={`/discover/${module}`} method="get">
          <input type="hidden" name="source" value={vm.source} />
          {filters.tag ? <input type="hidden" name="tag" value={filters.tag} /> : null}
          {filters.year ? <input type="hidden" name="year" value={filters.year} /> : null}
          {filters.form ? <input type="hidden" name="form" value={filters.form} /> : null}
          {filters.sort ? <input type="hidden" name="sort" value={filters.sort} /> : null}
          <div className="flex h-12 flex-1 items-center rounded-full border border-white/10 bg-gradient-to-b from-[#2b2f39] to-[#1d2129] px-4 text-slate-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_10px_30px_rgba(0,0,0,0.35)]">
            <input
              name="q"
              defaultValue={query.q ?? ""}
              placeholder={`搜一部想看的${moduleLabels[activeModule]}`}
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
              href={buildDiscoverListHref(activeModule, vm.source, undefined, filters)}
              className="flex h-12 min-w-20 items-center justify-center rounded-full border border-white/15 bg-white/10 px-3 text-xs font-medium text-slate-100 outline-none transition hover:bg-white/15 focus-visible:border-white/40"
            >
              返回推荐
            </Link>
          ) : null}
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] uppercase tracking-[0.2em] text-slate-500">来源</span>
          {vm.availableSources.map((source) => (
            <Link
              key={source}
              href={buildDiscoverListHref(activeModule, source, query.q, source === "bangumi" ? filters : undefined)}
              className={`focus-ring rounded-full px-3 py-1 text-[11px] transition ${
                source === vm.source ? "bg-white/18 text-white" : "bg-white/6 text-slate-300"
              }`}
            >
              {source}
            </Link>
          ))}
        </div>

        {isFilteredView && activeFilterLabels.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/8 pt-3">
            <span className="text-xs font-medium uppercase tracking-[0.22em] text-slate-500">当前筛选</span>
            {activeFilterLabels.map((label) => (
              <span key={label} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200">
                {label}
              </span>
            ))}
          </div>
        ) : null}

        {showBangumiFilters ? (
          <div className={`space-y-4 rounded-2xl border border-white/8 p-4 ${isFilteredView ? "mt-4 bg-white/[0.03]" : "mt-5 bg-black/10"}`}>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-slate-200">分类</span>
              <Link
                href={buildDiscoverListHref(activeModule, vm.source, query.q, { ...filters, tag: undefined })}
                className={`rounded-xl px-3 py-2 text-sm transition ${
                  !filters.tag ? "bg-rose-500 text-white" : "bg-white/6 text-slate-300 hover:bg-white/10"
                }`}
              >
                全部
              </Link>
              {currentTagOptions.map((tag) => (
                <Link
                  key={tag}
                  href={buildDiscoverListHref(activeModule, vm.source, query.q, { ...filters, tag })}
                  className={`rounded-xl px-3 py-2 text-sm transition ${
                    filters.tag === tag ? "bg-rose-500 text-white" : "bg-white/6 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {tag}
                </Link>
              ))}
            </div>
            {currentFormOptions.length > 0 ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-semibold text-slate-200">形式</span>
                <Link
                  href={buildDiscoverListHref(activeModule, vm.source, query.q, { ...filters, form: undefined })}
                  className={`rounded-xl px-3 py-2 text-sm transition ${
                    !filters.form ? "bg-rose-500 text-white" : "bg-white/6 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  全部
                </Link>
                {currentFormOptions.map((form) => (
                  <Link
                    key={form}
                    href={buildDiscoverListHref(activeModule, vm.source, query.q, { ...filters, form })}
                    className={`rounded-xl px-3 py-2 text-sm transition ${
                      filters.form === form ? "bg-rose-500 text-white" : "bg-white/6 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {form}
                  </Link>
                ))}
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-slate-200">年份</span>
              <Link
                href={buildDiscoverListHref(activeModule, vm.source, query.q, { ...filters, year: undefined })}
                className={`rounded-xl px-3 py-2 text-sm transition ${
                  !filters.year ? "bg-rose-500 text-white" : "bg-white/6 text-slate-300 hover:bg-white/10"
                }`}
              >
                全部
              </Link>
              {bangumiYearOptions.map((year) => (
                <Link
                  key={year}
                  href={buildDiscoverListHref(activeModule, vm.source, query.q, { ...filters, year })}
                  className={`rounded-xl px-3 py-2 text-sm transition ${
                    filters.year === year ? "bg-rose-500 text-white" : "bg-white/6 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {year}
                </Link>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-slate-200">排序</span>
              {bangumiSortOptions.map((option) => (
                <Link
                  key={option.value}
                  href={buildDiscoverListHref(activeModule, vm.source, query.q, { ...filters, sort: option.value })}
                  className={`rounded-xl px-3 py-2 text-sm transition ${
                    (filters.sort ?? "rank") === option.value ? "bg-rose-500 text-white" : "bg-white/6 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {option.label}
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {!isFilteredView && vm.items.length > 0 ? (
        <section className="overflow-hidden rounded-2xl bg-[#1f2638]/45">
          <div className="aspect-[16/8] bg-slate-900/50">
            {vm.items[0]?.coverUrl ? (
              <img src={vm.items[0].coverUrl} alt={vm.items[0].title} className="h-full w-full object-cover" />
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="flex items-end justify-between">
        <h2 className={`font-semibold tracking-tight text-white ${isFilteredView ? "text-2xl" : "text-3xl"}`}>
          {isSearching
            ? `关键词结果：${keyword}`
            : hasActiveFilters
              ? "筛选结果"
              : "先从这些开始看"}
        </h2>
        <span className="text-sm text-slate-400">{`共 ${vm.items.length} 条`}</span>
      </section>

      {vm.state === "empty" ? (
        <section className="rounded-2xl bg-white/5 p-4 text-sm text-slate-300">暂无结果，请调整关键词或切换来源。</section>
      ) : (
        <section
          className={`grid gap-x-3 gap-y-5 ${
            isFilteredView
              ? "grid-cols-2 md:grid-cols-4 xl:grid-cols-6"
              : "grid-cols-2 md:grid-cols-4 xl:grid-cols-6"
          }`}
        >
          {vm.items.map((item) => (
            <DiscoverResultCard
              key={item.sourceItemId}
              item={item}
              href={buildDiscoverPreviewHref(activeModule, vm.source, item.sourceItemId, query.q, filters)}
            />
          ))}
        </section>
      )}
    </div>
  );
}
