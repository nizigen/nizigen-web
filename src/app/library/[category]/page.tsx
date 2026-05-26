import Link from "next/link";
import { notFound } from "next/navigation";
import { LibraryCard } from "@/components/library/LibraryCard";
import { ModuleType } from "@/domain/entities/common";
import { fetchDiscoverSourceFavorites } from "@/modules/discover/api/discover-api";
import { DiscoverItem } from "@/modules/discover/core/types";
import { ANIME_SOURCE_CATALOG } from "@/modules/discover/core/anime-source-catalog";
import { COMIC_SOURCE_CATALOG } from "@/modules/discover/core/comic-source-catalog";
import { getCategoryCards, getRanking, LibraryCollectionState, LibrarySort } from "@/modules/library/services/library-service";
import { getDiscoverSourceSettingsVm, type DiscoverSourceSettings } from "@/modules/settings/services/settings-service";
import { getSourceIconPath } from "@/modules/settings/source-icon-assets";

type LibraryTab = "local" | "account";
type SearchParams = Promise<{
  sort?: string;
  state?: string;
  status?: string;
  tag?: string;
  minScore?: string;
  maxScore?: string;
  tab?: string;
  source?: string;
}>;

const modules: ModuleType[] = ["anime", "comic", "novel", "game", "goods"];

const moduleLabels: Record<ModuleType, string> = {
  anime: "动画",
  comic: "漫画",
  novel: "小说",
  game: "游戏",
  goods: "周边",
  circle: "朋友圈"
};

const moduleHints: Record<ModuleType, string> = {
  anime: "追更、补番、回刷和账号来源收藏都放在这里。",
  comic: "本地书架和登录后的来源收藏分开看，结构跟 Venera 的收藏页一致。",
  novel: "轻小说、长篇和阅读记录都在这层。",
  game: "在玩、想玩和通关进度一起整理。",
  goods: "买过的、想入的、还没下手的周边。",
  circle: "这里不是内容库分类。"
};

const sortOptions: Array<{ value: LibrarySort; label: string }> = [
  { value: "recent_updated", label: "最近更新" },
  { value: "rating_desc", label: "高分优先" },
  { value: "title", label: "标题" }
];

const animeStateOptions: Array<{ value: LibraryCollectionState; label: string }> = [
  { value: "active", label: "追番中" },
  { value: "completed", label: "已看完" }
];

const genericStateOptions: Array<{ value: LibraryCollectionState; label: string }> = [
  { value: "all", label: "全部" },
  { value: "continue", label: "正在看" },
  { value: "completed", label: "已完成" },
  { value: "planned", label: "想看" },
  { value: "paused", label: "暂停" },
  { value: "dropped", label: "放弃" }
];

function parseSort(sort?: string): LibrarySort {
  if (sort === "title" || sort === "rating_desc") {
    return sort;
  }
  return "recent_updated";
}

function parseCollectionState(module: ModuleType, state?: string): LibraryCollectionState {
  if (module === "anime") {
    return state === "completed" ? "completed" : "active";
  }
  const allowed = new Set(["all", "continue", "completed", "paused", "dropped", "planned"]);
  return allowed.has(state ?? "") ? (state as LibraryCollectionState) : "all";
}

function parseLibraryTab(module: ModuleType, tab?: string): LibraryTab {
  if ((module === "anime" || module === "comic") && tab === "account") {
    return "account";
  }
  return "local";
}

function buildLibraryHref(input: {
  module: ModuleType;
  sort: LibrarySort;
  state?: LibraryCollectionState;
  tag?: string;
  minScore?: string;
  maxScore?: string;
  tab?: LibraryTab;
  source?: string;
}): string {
  const params = new URLSearchParams();
  if (input.tab === "account") params.set("tab", "account");
  if (input.source) params.set("source", input.source);
  if (input.sort !== "recent_updated") params.set("sort", input.sort);
  const defaultState = input.module === "anime" ? "active" : "all";
  if (input.state && input.state !== defaultState) params.set("state", input.state);
  if (input.tag) params.set("tag", input.tag);
  if (input.minScore) params.set("minScore", input.minScore);
  if (input.maxScore) params.set("maxScore", input.maxScore);
  const query = params.toString();
  return query ? `?${query}` : "?";
}

type AccountFavoriteSource = {
  source: string;
  label: string;
  capability: string;
  iconSrc?: string;
  requiresLogin: boolean;
  loggedIn: boolean;
  displayName?: string;
  supportsFavorites: boolean;
  actionHref: string;
  actionLabel: string;
};

type AccountFavoritesState = {
  items: DiscoverItem[];
  error?: string;
};

function supportsAccountFavorites(features: unknown): boolean {
  if (!features || typeof features !== "object") {
    return false;
  }
  const flags = features as { favorites?: boolean; favoriteList?: boolean };
  return Boolean(flags.favorites || flags.favoriteList);
}

function getAccountFavoriteSources(module: ModuleType, sourceSettings: DiscoverSourceSettings): AccountFavoriteSource[] {
  if (module !== "anime" && module !== "comic") {
    return [];
  }

  const moduleSettings = sourceSettings[module];
  const entries =
    module === "anime"
      ? ANIME_SOURCE_CATALOG.filter((entry) => entry.source === "all" || entry.requiresLogin || entry.accountModes?.length)
      : COMIC_SOURCE_CATALOG.filter((entry) => supportsAccountFavorites(entry.features));

  return entries.map((entry) => {
    const account = moduleSettings.accounts?.[entry.source];
    const loggedIn = account?.status === "logged-in";
    const requiresLogin = Boolean(entry.requiresLogin || entry.accountModes?.length);
    const supportsFavorites = module === "comic" && supportsAccountFavorites(entry.features);
    return {
      source: entry.source,
      label: entry.label,
      capability: entry.capability,
      iconSrc: getSourceIconPath(entry.source),
      requiresLogin,
      loggedIn,
      displayName: account?.displayName ?? account?.username,
      supportsFavorites,
      actionHref: requiresLogin && !loggedIn ? "/settings" : `/discover/${module}?source=${entry.source}`,
      actionLabel: requiresLogin && !loggedIn ? "去登录" : "打开来源"
    };
  });
}

function TabLink({
  href,
  active,
  children
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`focus-ring rounded-full px-3 py-1.5 text-sm transition ${
        active ? "bg-sky-400 text-slate-950" : "bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]"
      }`}
    >
      {children}
    </Link>
  );
}

function AccountFavoritesPanel({
  module,
  sources,
  localCount,
  selectedSource,
  favorites
}: {
  module: ModuleType;
  sources: AccountFavoriteSource[];
  localCount: number;
  selectedSource?: string;
  favorites: AccountFavoritesState;
}) {
  const moduleLabel = moduleLabels[module] ?? module;
  const activeSource = sources.find((source) => source.source === selectedSource) ?? sources[0];

  return (
    <section className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="rounded-[28px] bg-[#0b1120]/92 p-4">
        <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Local</p>
        <h2 className="mt-2 text-lg font-semibold text-white">本地收藏</h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          已经导入内容库的 {moduleLabel} 会留在这里，进度、评分和筛选继续走本地书架。
        </p>
        <Link
          href={`/library/${module}`}
          className="mt-4 inline-flex rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-xs text-slate-200 hover:bg-white/[0.09]"
        >
          查看本地 {localCount} 条
        </Link>
      </aside>

      <div className="rounded-[28px] bg-[#0b1120]/92 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Network</p>
            <h2 className="mt-2 text-lg font-semibold text-white">账号来源收藏</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              按来源分组，和 Venera 的网络收藏页一样：本地书架独立，登录来源的收藏单独进入。
            </p>
          </div>
          {activeSource ? (
            <span className="rounded-full border border-sky-300/20 bg-sky-300/10 px-3 py-1 text-xs text-sky-200">
              {activeSource.label}
            </span>
          ) : null}
        </div>

        {sources.length > 0 ? (
          <div className="mt-4 grid gap-2 xl:grid-cols-2">
            {sources.map((source) => (
              <Link
                key={source.source}
                href={buildLibraryHref({ module, sort: "recent_updated", tab: "account", source: source.source })}
                className={`group flex items-center justify-between gap-3 rounded-2xl border p-3 transition ${
                  selectedSource === source.source
                    ? "border-sky-300/30 bg-sky-300/[0.08]"
                    : "border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.05]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/[0.05]">
                    {source.iconSrc ? (
                      <img src={source.iconSrc} alt="" className="h-7 w-7 object-contain" />
                    ) : (
                      <span className="text-xs text-slate-300">{source.label.slice(0, 2)}</span>
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-slate-100">{source.label}</span>
                    <span className="mt-0.5 block truncate text-xs text-slate-500">
                      {source.source} · {source.capability}
                    </span>
                  </span>
                </span>
                <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] text-slate-300">
                  {source.requiresLogin ? (source.loggedIn ? "已登录" : "未登录") : source.supportsFavorites ? "可收藏" : "聚合"}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 text-sm text-slate-400">
            当前这个内容库还没有可映射到账号收藏的来源。
          </div>
        )}

        {activeSource ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3">
            <span className="text-sm text-slate-300">
              {activeSource.requiresLogin
                ? activeSource.loggedIn
                  ? `账号已连接${activeSource.displayName ? `：${activeSource.displayName}` : ""}`
                  : "这个来源需要先登录账号"
                : activeSource.supportsFavorites
                  ? "这个来源支持账号收藏列表"
                  : "这个来源是聚合入口"}
            </span>
            <Link
              href={activeSource.actionHref}
              className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs text-slate-200 hover:bg-white/[0.09]"
            >
              {activeSource.actionLabel}
            </Link>
          </div>
        ) : null}

        {activeSource?.source === "copy-manga" ? (
          favorites.error ? (
            <div className="mt-4 rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] p-4 text-sm text-amber-100">
              Copy Manga 收藏暂时拉不到：{favorites.error}
            </div>
          ) : favorites.items.length > 0 ? (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              {favorites.items.map((item) => (
                <Link
                  key={item.sourceItemId}
                  href={`/discover/comic/preview?source=copy-manga&sourceItemId=${encodeURIComponent(item.sourceItemId)}`}
                  className="group overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.025] transition hover:bg-white/[0.06]"
                >
                  <div className="aspect-[3/4] bg-white/[0.04]">
                    {item.coverUrl ? <img src={item.coverUrl} alt={item.title} className="h-full w-full object-cover" /> : null}
                  </div>
                  <div className="p-2">
                    <p className="line-clamp-2 text-xs font-medium text-slate-100">{item.title}</p>
                    {item.subtitle ? <p className="mt-1 truncate text-[11px] text-slate-500">{item.subtitle}</p> : null}
                  </div>
                </Link>
              ))}
            </div>
          ) : activeSource.loggedIn ? (
            <div className="mt-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-sm text-slate-400">
              Copy Manga 账号已连接，但当前收藏列表为空。
            </div>
          ) : null
        ) : null}
      </div>
    </section>
  );
}

export default async function LibraryCategoryPage({
  params,
  searchParams
}: {
  params: Promise<{ category: string }>;
  searchParams: SearchParams;
}) {
  const { category } = await params;
  if (!modules.includes(category as ModuleType)) {
    notFound();
  }

  const module = category as ModuleType;
  const query = await searchParams;
  const sort = parseSort(query.sort);
  const state = parseCollectionState(module, query.state ?? query.status);
  const activeTab = parseLibraryTab(module, query.tab);
  const categoryLabel = moduleLabels[module] ?? category;
  const stateOptions = module === "anime" ? animeStateOptions : genericStateOptions;
  const sourceSettings = await getDiscoverSourceSettingsVm();
  const accountSources = getAccountFavoriteSources(module, sourceSettings);
  const activeAccountSource = accountSources.find((source) => source.source === query.source) ?? accountSources[0];
  const favorites: AccountFavoritesState =
    activeTab === "account" && module === "comic" && activeAccountSource?.source === "copy-manga" && activeAccountSource.loggedIn
      ? await fetchDiscoverSourceFavorites({
          module,
          source: activeAccountSource.source,
          sort: query.sort,
          pageSize: 30
        })
          .then((items) => ({ items }))
          .catch((error) => ({
            items: [],
            error: error instanceof Error ? error.message : "UNKNOWN_ERROR"
          }))
      : { items: [] };

  const cards = await getCategoryCards("test_user_a", module, sort, {
    collectionState: state,
    tag: query.tag,
    minScore: query.minScore ? Number(query.minScore) : undefined,
    maxScore: query.maxScore ? Number(query.maxScore) : undefined
  });

  const allCards = await getCategoryCards("test_user_a", module, "recent_updated", {});
  const ranking = await getRanking("test_user_a", module);
  const defaultState = module === "anime" ? "active" : "all";
  const hasFilters = state !== defaultState || Boolean(query.tag || query.minScore || query.maxScore);
  const topCard = cards[0] ?? allCards[0];
  const hasAccountTab = module === "anime" || module === "comic";

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[34px] bg-[#09101d]/96 shadow-[0_24px_90px_-48px_rgba(15,23,42,0.95)]">
        <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="space-y-5 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <Link href="/library" className="text-xs text-sky-300 hover:text-sky-200">
                  内容库
                </Link>
                <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">{categoryLabel}书架</h1>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">{moduleHints[module]}</p>
              </div>
              <div className="rounded-2xl bg-sky-400 px-4 py-3 text-slate-950">
                <p className="text-xs font-semibold">当前可见</p>
                <p className="text-2xl font-bold">{activeTab === "account" ? accountSources.length : cards.length}</p>
              </div>
            </div>

            {hasAccountTab ? (
              <div className="flex flex-wrap gap-2 border-t border-white/8 pt-4">
                <TabLink href={buildLibraryHref({ module, sort, state })} active={activeTab === "local"}>
                  本地收藏
                </TabLink>
                <TabLink
                  href={buildLibraryHref({ module, sort: "recent_updated", tab: "account", source: query.source })}
                  active={activeTab === "account"}
                >
                  账号来源
                </TabLink>
              </div>
            ) : null}

            {activeTab === "local" ? (
              <>
                <div className="flex flex-wrap gap-2">
                  {stateOptions.map((option) => (
                    <TabLink
                      key={option.value}
                      href={buildLibraryHref({ module, sort, state: option.value, tag: query.tag, minScore: query.minScore, maxScore: query.maxScore })}
                      active={state === option.value}
                    >
                      {option.label}
                    </TabLink>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-white/8 pt-4">
                  <span className="text-xs text-slate-500">排序</span>
                  {sortOptions.map((option) => (
                    <Link
                      key={option.value}
                      href={buildLibraryHref({ module, sort: option.value, state, tag: query.tag, minScore: query.minScore, maxScore: query.maxScore })}
                      className={`focus-ring rounded-full px-3 py-1 text-xs transition ${
                        sort === option.value ? "bg-white text-slate-950" : "bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]"
                      }`}
                    >
                      {option.label}
                    </Link>
                  ))}
                  <span className="h-4 w-px bg-white/10" />
                  <Link
                    href={buildLibraryHref({ module, sort, state, minScore: query.minScore === "8" ? undefined : "8" })}
                    className={`focus-ring rounded-full px-3 py-1 text-xs transition ${
                      query.minScore === "8" ? "bg-amber-300 text-slate-950" : "bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]"
                    }`}
                  >
                    8 分以上
                  </Link>
                  {hasFilters ? (
                    <Link href={buildLibraryHref({ module, sort })} className="focus-ring rounded-full px-3 py-1 text-xs text-slate-400 hover:bg-white/[0.06]">
                      清空筛选
                    </Link>
                  ) : null}
                </div>
              </>
            ) : null}
          </div>

          <div className="relative hidden min-h-full overflow-hidden bg-[#0e1728] lg:block">
            {topCard?.coverUrl ? (
              <img src={topCard.coverUrl} alt={topCard.title} className="absolute inset-0 h-full w-full object-cover opacity-60" />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-[#09101d] via-[#09101d]/65 to-[#09101d]/20" />
            <div className="relative flex h-full flex-col justify-end p-5">
              <p className="text-xs uppercase tracking-[0.16em] text-sky-200/80">Shelf Focus</p>
              <p className="mt-2 line-clamp-2 text-lg font-semibold text-white">{topCard?.title ?? "还没有内容"}</p>
            </div>
          </div>
        </div>
      </section>

      {activeTab === "account" ? (
        <AccountFavoritesPanel module={module} sources={accountSources} localCount={allCards.length} selectedSource={query.source} favorites={favorites} />
      ) : cards.length > 0 ? (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6">
          {cards.map((card) => (
            <LibraryCard key={card.id} card={card} />
          ))}
        </section>
      ) : (
        <section className="rounded-[30px] bg-[#0b1120]/92 p-8 text-center">
          <h2 className="text-lg font-semibold text-white">这个筛选下暂时没有内容</h2>
          <p className="mt-2 text-sm text-slate-400">换一个状态，或者先去发现页收几部作品回来。</p>
        </section>
      )}

      {activeTab === "local" && (ranking.top10.length > 0 || ranking.bottom10.length > 0) ? (
        <section className="grid gap-4 lg:grid-cols-2">
          {ranking.top10.length > 0 ? (
            <article className="rounded-[28px] bg-[#0b1120]/92 p-4">
              <h2 className="text-sm font-semibold text-white">高分回看</h2>
              <ol className="mt-3 space-y-2 text-sm text-slate-200">
                {ranking.top10.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.03] px-3 py-2">
                    <span className="truncate">{item.title}</span>
                    <span className="text-amber-300">{item.score?.toFixed(1)}</span>
                  </li>
                ))}
              </ol>
            </article>
          ) : null}
          {ranking.bottom10.length > 0 ? (
            <article className="rounded-[28px] bg-[#0b1120]/92 p-4">
              <h2 className="text-sm font-semibold text-white">低分待整理</h2>
              <ol className="mt-3 space-y-2 text-sm text-slate-200">
                {ranking.bottom10.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.03] px-3 py-2">
                    <span className="truncate">{item.title}</span>
                    <span className="text-slate-400">{item.score?.toFixed(1)}</span>
                  </li>
                ))}
              </ol>
            </article>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
