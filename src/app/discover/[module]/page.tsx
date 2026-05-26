import Link from "next/link";
import { notFound } from "next/navigation";
import { DiscoverResultCard } from "@/components/discover/DiscoverResultCard";
import { ScrollableFilterRail } from "@/components/discover/ScrollableFilterRail";
import { ModuleType } from "@/domain/entities/common";
import { getComicSourceCatalogEntry } from "@/modules/discover/core/comic-source-catalog";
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
  sort?: string;
  page?: string;
  pageSize?: string;
}>;

type FilterOption = {
  value: string;
  label: string;
};

type FilterGroup = {
  key: "tag" | "form" | "year" | "sort";
  label: string;
  defaultLabel: string;
  defaultValue?: string;
  options: FilterOption[];
};

const copyMangaSearchTypeOptions: FilterOption[] = [
  { value: "", label: "全部" },
  { value: "name", label: "名称" },
  { value: "author", label: "作者" },
  { value: "local", label: "汉化组" }
];

const copyMangaThemeOptions: FilterOption[] = [
  { value: "ranking", label: "排行" },
  { value: "aiqing", label: "爱情" },
  { value: "huanlexiang", label: "欢乐向" },
  { value: "maoxian", label: "冒险" },
  { value: "qihuan", label: "奇幻" },
  { value: "baihe", label: "百合" },
  { value: "xiaoyuan", label: "校园" },
  { value: "kehuan", label: "科幻" },
  { value: "danmei", label: "耽美" },
  { value: "shenghuo", label: "生活" },
  { value: "gedou", label: "格斗" },
  { value: "xuanyi", label: "悬疑" },
  { value: "zhichang", label: "职场" },
  { value: "changtiao", label: "长条" },
  { value: "sige", label: "四格" },
  { value: "jingji", label: "竞技" },
  { value: "gaoxiao", label: "搞笑" },
  { value: "rexue", label: "热血" },
  { value: "hougong", label: "后宫" },
  { value: "meishi", label: "美食" },
  { value: "mohuan", label: "魔幻" },
  { value: "lishi", label: "历史" },
  { value: "dushi", label: "都市" },
  { value: "chuanyue", label: "穿越" },
  { value: "wuxia", label: "武侠" },
  { value: "xianxia", label: "仙侠" }
];

const copyMangaTopOptions: FilterOption[] = [
  { value: "", label: "全部" },
  { value: "japan", label: "日漫" },
  { value: "korea", label: "韩漫" },
  { value: "west", label: "美漫" },
  { value: "finish", label: "已完结" }
];

const copyMangaCategorySortOptions: FilterOption[] = [
  { value: "-datetime_updated", label: "更新时间倒序" },
  { value: "datetime_updated", label: "更新时间正序" },
  { value: "-popular", label: "热度倒序" },
  { value: "popular", label: "热度正序" }
];

const copyMangaAudienceOptions: FilterOption[] = [
  { value: "male", label: "男频" },
  { value: "female", label: "女频" }
];

const copyMangaRankingDateOptions: FilterOption[] = [
  { value: "day", label: "上升最快" },
  { value: "week", label: "最近 7 天" },
  { value: "month", label: "最近 30 天" },
  { value: "total", label: "总榜" }
];

function getCopyMangaFilterGroups(filters: DiscoverFilters, isSearching: boolean): FilterGroup[] {
  if (isSearching) {
    return [{ key: "sort", label: "搜索范围", defaultLabel: "全部", options: copyMangaSearchTypeOptions }];
  }
  const isRanking = filters.tag === "ranking";
  return [
    { key: "tag", label: "主题", defaultLabel: "全部", options: copyMangaThemeOptions },
    { key: "form", label: isRanking ? "频道" : "类型", defaultLabel: isRanking ? "男频" : "全部", defaultValue: isRanking ? "male" : undefined, options: isRanking ? copyMangaAudienceOptions : copyMangaTopOptions },
    { key: "sort", label: isRanking ? "榜单" : "排序", defaultLabel: isRanking ? "上升最快" : "更新时间倒序", defaultValue: isRanking ? "day" : "-datetime_updated", options: isRanking ? copyMangaRankingDateOptions : copyMangaCategorySortOptions }
  ];
}

function readFilterValue(filters: DiscoverFilters, key: FilterGroup["key"]): string | undefined {
  return filters[key];
}

function writeFilterValue(filters: DiscoverFilters, key: FilterGroup["key"], value?: string): DiscoverFilters {
  const next: DiscoverFilters = { ...filters, page: 1 };
  if (value) {
    next[key] = value;
  } else {
    delete next[key];
  }
  if (key === "tag") {
    delete next.form;
    delete next.sort;
  }
  return next;
}

function labelForCopyMangaFilter(key: FilterGroup["key"], value: string): string {
  const options =
    key === "tag"
      ? copyMangaThemeOptions
      : key === "form"
        ? [...copyMangaTopOptions, ...copyMangaAudienceOptions]
        : key === "sort"
          ? [...copyMangaSearchTypeOptions, ...copyMangaCategorySortOptions, ...copyMangaRankingDateOptions]
          : [];
  return options.find((option) => option.value === value)?.label ?? value;
}

function filtersForTargetSource(source: string, currentSource: string, filters: DiscoverFilters, pageSize: number): DiscoverFilters {
  const shouldKeepSourceFilters = source === currentSource && (source === "bangumi" || source === "copy-manga");
  return { ...(shouldKeepSourceFilters ? filters : {}), page: 1, pageSize };
}

function parsePositiveInt(value: string | undefined, fallback: number, max: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  if (Number.isNaN(parsed) || parsed < 1) {
    return fallback;
  }
  return Math.min(parsed, max);
}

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
    sort: query.sort,
    page: parsePositiveInt(query.page, 1, 999),
    pageSize: parsePositiveInt(query.pageSize, 24, 50)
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
  const sourceFilterGroups = vm.source === "copy-manga" ? getCopyMangaFilterGroups(filters, isSearching) : [];
  const currentTagOptions = bangumiTagOptions[activeModule] ?? [];
  const currentFormOptions = bangumiFormOptions[activeModule] ?? [];
  const sortLabelOptions = [...bangumiSortOptions, ...copyMangaSearchTypeOptions, ...copyMangaCategorySortOptions, ...copyMangaRankingDateOptions];
  const activeFilterLabels = [
    filters.tag ? `分类 ${vm.source === "copy-manga" ? labelForCopyMangaFilter("tag", filters.tag) : filters.tag}` : null,
    filters.form ? `形式 ${vm.source === "copy-manga" ? labelForCopyMangaFilter("form", filters.form) : filters.form}` : null,
    filters.year ? `年份 ${filters.year}` : null,
    filters.sort ? `排序 ${sortLabelOptions.find((option) => option.value === filters.sort)?.label ?? filters.sort}` : null
  ].filter((entry): entry is string => Boolean(entry));
  const currentPage = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 24;
  const perSourcePageSize = vm.source === "all" ? Math.max(1, Math.min(12, pageSize)) : pageSize;
  const canGoNext = vm.items.length >= perSourcePageSize;
  const activeComicSource = activeModule === "comic" ? getComicSourceCatalogEntry(vm.source) : undefined;
  const emptyTitle =
    activeModule === "comic" && activeComicSource?.capability === "metadata-search"
      ? "这个来源暂时没有搜到结果"
      : "这个筛选下暂时没有结果";
  const emptyDescription =
    activeModule === "comic" && activeComicSource?.requiresLogin
      ? "这个来源已经接入真实搜索；如果一直没有结果，先在设置页完成登录，或者检查当前网络是否能访问上游。"
      : "换一个关键词、筛选，或者切个来源再看一轮。";

  return (
    <div className="space-y-6 pb-4">
      {actionMessage ? <p className="rounded-2xl border border-emerald-300/20 bg-emerald-500/10 p-3 text-xs text-emerald-100">{actionMessage}</p> : null}

      <section className="overflow-hidden rounded-[34px] bg-[#09101d]/96 shadow-[0_24px_90px_-48px_rgba(15,23,42,0.95)]">
        <div className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs text-sky-300">下一部看什么</p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">{moduleLabels[activeModule]}发现</h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">先挑一部感兴趣的，再决定是收藏起来还是直接收进内容库。</p>
            </div>
            <div className="rounded-2xl bg-sky-400 px-4 py-3 text-slate-950">
              <p className="text-xs font-semibold">当前可见</p>
              <p className="text-2xl font-bold">{vm.items.length}</p>
            </div>
          </div>

          <ScrollableFilterRail ariaLabel="模块筛选">
            {modules.map((entry) => (
              <Link
                key={entry}
                href={`/discover/${entry}`}
                data-active={entry === module}
                className={`focus-ring rounded-full px-3 py-1.5 text-sm transition ${
                  entry === module ? "bg-sky-400 text-slate-950" : "bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]"
                }`}
              >
                {moduleLabels[entry]}
              </Link>
            ))}
          </ScrollableFilterRail>

          <form className="flex items-center gap-3" action={`/discover/${module}`} method="get">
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

          <div className="flex min-w-0 items-center gap-3 border-t border-white/8 pt-4">
            <span className="shrink-0 text-xs text-slate-500">来源</span>
            <ScrollableFilterRail className="flex-1" ariaLabel="来源筛选">
              {vm.availableSources.map((source) => (
                <Link
                  key={source}
                  href={buildDiscoverListHref(activeModule, source, query.q, filtersForTargetSource(source, vm.source, filters, pageSize))}
                  data-active={source === vm.source}
                  className={`focus-ring shrink-0 rounded-full px-3 py-1 text-xs transition ${
                    source === vm.source ? "bg-white text-slate-950" : "bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]"
                  }`}
                >
                  {activeModule === "comic" ? (getComicSourceCatalogEntry(source)?.label ?? source) : source}
                </Link>
              ))}
            </ScrollableFilterRail>
          </div>

          {activeComicSource?.capability === "configured" ? (
            <div className="rounded-2xl border border-amber-300/20 bg-amber-300/8 p-4 text-sm text-amber-100">
              这个源已经进入目录，账号和源配置可以在设置页维护；搜索适配器还没接线，所以不会伪造结果。
            </div>
          ) : null}

          {isFilteredView && activeFilterLabels.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium uppercase tracking-[0.22em] text-slate-500">当前筛选</span>
              {activeFilterLabels.map((label) => (
                <span key={label} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200">
                  {label}
                </span>
              ))}
            </div>
          ) : null}

          {showBangumiFilters ? (
            <div className="space-y-4 rounded-[28px] bg-[#0b1120]/72 p-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="w-10 shrink-0 text-sm font-semibold text-slate-200">分类</span>
                <ScrollableFilterRail className="flex-1" ariaLabel="分类筛选">
                <Link
                  href={buildDiscoverListHref(activeModule, vm.source, query.q, { ...filters, tag: undefined })}
                  data-active={!filters.tag}
                  className={`shrink-0 rounded-xl px-3 py-2 text-sm transition ${
                    !filters.tag ? "bg-sky-400 text-slate-950" : "bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]"
                  }`}
                >
                  全部
                </Link>
                {currentTagOptions.map((tag) => (
                  <Link
                    key={tag}
                    href={buildDiscoverListHref(activeModule, vm.source, query.q, { ...filters, tag })}
                    data-active={filters.tag === tag}
                    className={`shrink-0 rounded-xl px-3 py-2 text-sm transition ${
                      filters.tag === tag ? "bg-sky-400 text-slate-950" : "bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]"
                    }`}
                  >
                    {tag}
                  </Link>
                ))}
                </ScrollableFilterRail>
              </div>
              <div className="flex min-w-0 items-center gap-3">
                <span className="w-10 shrink-0 text-sm font-semibold text-slate-200">形式</span>
                <ScrollableFilterRail className="flex-1" ariaLabel="形式筛选">
                <Link
                  href={buildDiscoverListHref(activeModule, vm.source, query.q, { ...filters, form: undefined })}
                  data-active={!filters.form}
                  className={`shrink-0 rounded-xl px-3 py-2 text-sm transition ${
                    !filters.form ? "bg-sky-400 text-slate-950" : "bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]"
                  }`}
                >
                  全部
                </Link>
                {currentFormOptions.map((form) => (
                  <Link
                    key={form}
                    href={buildDiscoverListHref(activeModule, vm.source, query.q, { ...filters, form })}
                    data-active={filters.form === form}
                    className={`shrink-0 rounded-xl px-3 py-2 text-sm transition ${
                      filters.form === form ? "bg-sky-400 text-slate-950" : "bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]"
                    }`}
                  >
                    {form}
                  </Link>
                ))}
                </ScrollableFilterRail>
              </div>
              <div className="flex min-w-0 items-center gap-3">
                <span className="w-10 shrink-0 text-sm font-semibold text-slate-200">年份</span>
                <ScrollableFilterRail className="flex-1" ariaLabel="年份筛选">
                <Link
                  href={buildDiscoverListHref(activeModule, vm.source, query.q, { ...filters, year: undefined })}
                  data-active={!filters.year}
                  className={`shrink-0 rounded-xl px-3 py-2 text-sm transition ${
                    !filters.year ? "bg-sky-400 text-slate-950" : "bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]"
                  }`}
                >
                  全部
                </Link>
                {bangumiYearOptions.map((year) => (
                  <Link
                    key={year}
                    href={buildDiscoverListHref(activeModule, vm.source, query.q, { ...filters, year })}
                    data-active={filters.year === year}
                    className={`shrink-0 rounded-xl px-3 py-2 text-sm transition ${
                      filters.year === year ? "bg-sky-400 text-slate-950" : "bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]"
                    }`}
                  >
                    {year}
                  </Link>
                ))}
                </ScrollableFilterRail>
              </div>
              <div className="flex min-w-0 items-center gap-3">
                <span className="w-10 shrink-0 text-sm font-semibold text-slate-200">排序</span>
                <ScrollableFilterRail className="flex-1" ariaLabel="排序筛选">
                {bangumiSortOptions.map((option) => (
                  <Link
                    key={option.value}
                    href={buildDiscoverListHref(activeModule, vm.source, query.q, { ...filters, sort: option.value })}
                    data-active={(filters.sort ?? "rank") === option.value}
                    className={`shrink-0 rounded-xl px-3 py-2 text-sm transition ${
                      (filters.sort ?? "rank") === option.value ? "bg-white text-slate-950" : "bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]"
                    }`}
                  >
                    {option.label}
                  </Link>
                ))}
                </ScrollableFilterRail>
              </div>
            </div>
          ) : null}

          {sourceFilterGroups.length > 0 ? (
            <div className="space-y-4 rounded-[28px] bg-[#0b1120]/72 p-4">
              {sourceFilterGroups.map((group) => {
                const activeValue = readFilterValue(filters, group.key);
                const defaultActive = !activeValue || activeValue === group.defaultValue;
                return (
                  <div key={group.key} className="flex min-w-0 items-center gap-3">
                    <span className="w-10 shrink-0 text-sm font-semibold text-slate-200">{group.label}</span>
                    <ScrollableFilterRail className="flex-1" ariaLabel={`${group.label}筛选`}>
                    <Link
                      href={buildDiscoverListHref(activeModule, vm.source, query.q, writeFilterValue(filters, group.key, undefined))}
                      data-active={defaultActive}
                      className={`shrink-0 rounded-xl px-3 py-2 text-sm transition ${
                        defaultActive ? "bg-sky-400 text-slate-950" : "bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]"
                      }`}
                    >
                      {group.defaultLabel}
                    </Link>
                    {group.options
                      .filter((option) => option.value && option.value !== group.defaultValue)
                      .map((option) => (
                        <Link
                          key={option.value}
                          href={buildDiscoverListHref(activeModule, vm.source, query.q, writeFilterValue(filters, group.key, option.value))}
                          data-active={activeValue === option.value}
                          className={`shrink-0 rounded-xl px-3 py-2 text-sm transition ${
                            activeValue === option.value ? "bg-sky-400 text-slate-950" : "bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]"
                          }`}
                        >
                          {option.label}
                        </Link>
                      ))}
                    </ScrollableFilterRail>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      </section>

      {!isFilteredView && vm.items.length > 0 ? (
        <section className="overflow-hidden rounded-[30px] bg-[#0b1120]/72">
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
        <section className="rounded-[30px] bg-[#0b1120]/92 p-8 text-center">
          <h2 className="text-lg font-semibold text-white">{emptyTitle}</h2>
          <p className="mt-2 text-sm text-slate-400">{emptyDescription}</p>
        </section>
      ) : (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6">
          {vm.items.map((item) => (
            <DiscoverResultCard
              key={item.sourceItemId}
              item={item}
              href={buildDiscoverPreviewHref(activeModule, vm.source, item.sourceItemId, query.q, filters)}
            />
          ))}
        </section>
      )}

      {vm.state !== "empty" ? (
        <nav className="flex items-center justify-center gap-3">
          {currentPage > 1 ? (
            <Link
              href={buildDiscoverListHref(activeModule, vm.source, query.q, { ...filters, page: currentPage - 1 })}
              className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-slate-200 hover:bg-white/[0.08]"
            >
              上一页
            </Link>
          ) : null}
          <span className="rounded-full bg-white/[0.04] px-4 py-2 text-sm text-slate-400">{`第 ${currentPage} 页`}</span>
          {canGoNext ? (
            <Link
              href={buildDiscoverListHref(activeModule, vm.source, query.q, { ...filters, page: currentPage + 1 })}
              className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-slate-200 hover:bg-white/[0.08]"
            >
              下一页
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
