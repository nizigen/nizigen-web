import Link from "next/link";
import { notFound } from "next/navigation";
import { LibraryFolderCreateForm } from "@/components/library/LibraryFolderCreateForm";
import { SelectableCloudFavoriteGrid, SelectableLibraryGrid, type LibraryFolderOption } from "@/components/library/LibrarySelectionControls";
import { FaIcon } from "@/components/ui/FaIcon";
import { ModuleType } from "@/domain/entities/common";
import { fetchDiscoverSourceFavorites } from "@/modules/discover/api/discover-api";
import { ANIME_SOURCE_CATALOG } from "@/modules/discover/core/anime-source-catalog";
import { COMIC_SOURCE_CATALOG } from "@/modules/discover/core/comic-source-catalog";
import { DiscoverItem } from "@/modules/discover/core/types";
import { getCategoryCards, getRanking, LibraryCollectionState, LibrarySort } from "@/modules/library/services/library-service";
import { fetchLibraryFolders } from "@/modules/library/api/library-api";
import { getDiscoverSourceSettingsVm, type DiscoverSourceSettings } from "@/modules/settings/services/settings-service";
import { getSourceIconPath } from "@/modules/settings/source-icon-assets";

type LibraryTab = "local" | "cloud";
type SearchParams = Promise<{
  sort?: string;
  state?: string;
  status?: string;
  tag?: string;
  minScore?: string;
  maxScore?: string;
  tab?: string;
  source?: string;
  page?: string;
}>;

const modules: ModuleType[] = ["anime", "comic", "novel", "game", "goods"];
const CLOUD_PAGE_SIZE = 30;

const moduleLabels: Record<ModuleType, string> = {
  anime: "动画",
  comic: "漫画",
  novel: "小说",
  game: "游戏",
  goods: "周边",
  circle: "朋友圈"
};

const moduleHints: Record<ModuleType, string> = {
  anime: "本地追番和云端来源入口放在同一个书架里切换。",
  comic: "本地内容库和云端账号收藏分开看，云端条目可以直接保存到本地。",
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

type CloudFavoriteSource = {
  source: string;
  label: string;
  capability: string;
  iconSrc?: string;
  requiresLogin: boolean;
  loggedIn: boolean;
  displayName?: string;
  supportsFavorites: boolean;
};

type CloudFavoritesState = {
  items: DiscoverItem[];
  error?: string;
};

function parseSort(sort?: string): LibrarySort {
  return sort === "title" || sort === "rating_desc" ? sort : "recent_updated";
}

function parseCollectionState(module: ModuleType, state?: string): LibraryCollectionState {
  if (module === "anime") {
    return state === "completed" ? "completed" : "active";
  }
  const allowed = new Set(["all", "continue", "completed", "paused", "dropped", "planned"]);
  return allowed.has(state ?? "") ? (state as LibraryCollectionState) : "all";
}

function parseLibraryTab(module: ModuleType, tab?: string): LibraryTab {
  if ((module === "anime" || module === "comic") && (tab === "cloud" || tab === "account")) {
    return "cloud";
  }
  return "local";
}

function parsePage(page?: string): number {
  const value = Number(page);
  return Number.isInteger(value) && value > 0 ? value : 1;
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
  page?: number;
}): string {
  const params = new URLSearchParams();
  if (input.tab === "cloud") params.set("tab", "cloud");
  if (input.source) params.set("source", input.source);
  if (input.page && input.page > 1) params.set("page", String(input.page));
  if (input.sort !== "recent_updated") params.set("sort", input.sort);
  const defaultState = input.module === "anime" ? "active" : "all";
  if (input.state && input.state !== defaultState) params.set("state", input.state);
  if (input.tag) params.set("tag", input.tag);
  if (input.minScore) params.set("minScore", input.minScore);
  if (input.maxScore) params.set("maxScore", input.maxScore);
  const query = params.toString();
  return query ? `?${query}` : "?";
}

function supportsCloudFavorites(features: unknown): boolean {
  if (!features || typeof features !== "object") {
    return false;
  }
  const flags = features as { favorites?: boolean; favoriteList?: boolean };
  return Boolean(flags.favorites || flags.favoriteList);
}

function getCloudFavoriteSources(module: ModuleType, sourceSettings: DiscoverSourceSettings): CloudFavoriteSource[] {
  if (module !== "anime" && module !== "comic") {
    return [];
  }

  const moduleSettings = sourceSettings[module];
  const entries =
    module === "anime"
      ? ANIME_SOURCE_CATALOG.filter((entry) => entry.source === "all" || entry.requiresLogin || entry.accountModes?.length)
      : COMIC_SOURCE_CATALOG.filter((entry) => supportsCloudFavorites(entry.features));

  return entries.map((entry) => {
    const account = moduleSettings.accounts?.[entry.source];
    const loggedIn = account?.status === "logged-in";
    return {
      source: entry.source,
      label: entry.label,
      capability: entry.capability,
      iconSrc: getSourceIconPath(entry.source),
      requiresLogin: Boolean(entry.requiresLogin || entry.accountModes?.length),
      loggedIn,
      displayName: account?.displayName ?? account?.username,
      supportsFavorites: module === "comic" && supportsCloudFavorites(entry.features)
    };
  });
}

function TabLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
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

function IconLink({ href, children, icon }: { href: string; children: React.ReactNode; icon: "chevron-left" | "chevron-right" | "file-import" | "folder" }) {
  return (
    <Link
      href={href}
      className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-xs text-slate-200 transition hover:bg-white/[0.09]"
    >
      <FaIcon name={icon} className="h-3.5 w-3.5" />
      {children}
    </Link>
  );
}

function CloudFavoriteGrid({ module, source, favorites, folders }: { module: ModuleType; source?: CloudFavoriteSource; favorites: CloudFavoritesState; folders: LibraryFolderOption[] }) {
  if (!source) {
    return null;
  }

  if (favorites.error) {
    return (
      <div className="mt-4 rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] p-4 text-sm text-amber-100">
        {source.label} 云端收藏暂时拉不到：{favorites.error}
      </div>
    );
  }

  if (favorites.items.length === 0) {
    return (
      <div className="mt-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-sm text-slate-400">
        {source.loggedIn ? `${source.label} 云端收藏为空。` : "这个来源需要先登录账号。"}
      </div>
    );
  }

  return (
    <div className="mt-4">
      <SelectableCloudFavoriteGrid module={module} items={favorites.items} folders={folders} />
    </div>
  );
}

function CloudFavoritesPanel({
  module,
  sources,
  selectedSource,
  favorites,
  page,
  sort,
  folders
}: {
  module: ModuleType;
  sources: CloudFavoriteSource[];
  selectedSource?: string;
  favorites: CloudFavoritesState;
  page: number;
  sort: LibrarySort;
  folders: LibraryFolderOption[];
}) {
  const activeSource = sources.find((source) => source.source === selectedSource) ?? sources[0];
  const hasPreviousPage = page > 1;
  const hasNextPage = favorites.items.length >= CLOUD_PAGE_SIZE;

  return (
    <section className="rounded-[28px] bg-[#0b1120]/92 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Cloud</p>
            <h2 className="mt-2 text-lg font-semibold text-white">云端</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              这里读取来源账号里的收藏。和 Venera 一样，云端条目可以转换/保存成本地内容库条目。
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
                href={buildLibraryHref({ module, sort: "recent_updated", tab: "cloud", source: source.source })}
                className={`group flex items-center justify-between gap-3 rounded-2xl border p-3 transition ${
                  activeSource?.source === source.source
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
            当前这个内容库还没有可映射到云端收藏的来源。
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
                  ? "这个来源支持云端收藏列表"
                  : "这个来源是聚合入口"}
            </span>
            {!activeSource.loggedIn && activeSource.requiresLogin ? (
              <Link href="/settings" className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs text-slate-200 hover:bg-white/[0.09]">
                <FaIcon name="file-import" className="h-3.5 w-3.5" />
                去登录
              </Link>
            ) : null}
          </div>
        ) : null}

        <CloudFavoriteGrid module={module} source={activeSource} favorites={favorites} folders={folders} />

        {activeSource && !favorites.error && favorites.items.length > 0 ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
            <p className="text-sm text-slate-400">第 {page} 页，每页 {CLOUD_PAGE_SIZE} 条</p>
            <div className="flex items-center gap-2">
              {hasPreviousPage ? (
                <Link
                  href={buildLibraryHref({ module, sort, tab: "cloud", source: activeSource.source, page: page - 1 })}
                  className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-xs text-slate-200 hover:bg-white/[0.09]"
                >
                  <FaIcon name="chevron-left" className="h-3.5 w-3.5" />
                  上一页
                </Link>
              ) : null}
              {hasNextPage ? (
                <Link
                  href={buildLibraryHref({ module, sort, tab: "cloud", source: activeSource.source, page: page + 1 })}
                  className="focus-ring inline-flex items-center gap-2 rounded-full border border-sky-300/20 bg-sky-300/10 px-4 py-2 text-xs text-sky-100 hover:bg-sky-300/15"
                >
                  下一页
                  <FaIcon name="chevron-right" className="h-3.5 w-3.5" />
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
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
  const cloudPage = parsePage(query.page);
  const categoryLabel = moduleLabels[module] ?? category;
  const stateOptions = module === "anime" ? animeStateOptions : genericStateOptions;
  const sourceSettings = await getDiscoverSourceSettingsVm();
  const cloudSources = getCloudFavoriteSources(module, sourceSettings);
  const libraryFolders = await fetchLibraryFolders(module).catch(() => []);
  const activeCloudSource = cloudSources.find((source) => source.source === query.source) ?? cloudSources[0];
  const favorites: CloudFavoritesState =
    activeTab === "cloud" && module === "comic" && activeCloudSource?.source === "copy-manga" && activeCloudSource.loggedIn
      ? await fetchDiscoverSourceFavorites({
          module,
          source: activeCloudSource.source,
          sort: query.sort,
          page: cloudPage,
          pageSize: CLOUD_PAGE_SIZE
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
  const hasCloudTab = module === "anime" || module === "comic";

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
                <p className="text-2xl font-bold">{activeTab === "cloud" ? cloudSources.length : cards.length}</p>
              </div>
            </div>

            {hasCloudTab ? (
              <div className="flex flex-wrap gap-2 border-t border-white/8 pt-4">
                <TabLink href={buildLibraryHref({ module, sort, state })} active={activeTab === "local"}>
                  本地
                </TabLink>
                <TabLink
                  href={buildLibraryHref({ module, sort: "recent_updated", tab: "cloud", source: query.source })}
                  active={activeTab === "cloud"}
                >
                  云端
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

      {activeTab === "cloud" ? (
        <CloudFavoritesPanel module={module} sources={cloudSources} selectedSource={query.source} favorites={favorites} page={cloudPage} sort={sort} folders={libraryFolders} />
      ) : (
        <section className="space-y-4">
          <div className="rounded-[28px] bg-[#0b1120]/70 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-white">整理中心</h2>
                  <span className="rounded-full bg-white/[0.05] px-2.5 py-1 text-[11px] text-slate-300">
                    当前筛选 {cards.length} / 总计 {allCards.length}
                  </span>
                  <span className="rounded-full bg-sky-300/10 px-2.5 py-1 text-[11px] text-sky-100">
                    {libraryFolders.length} 个目录
                  </span>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  用目录收纳长期收藏，进入选择态后可以把当前列表批量移动到目录。
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {libraryFolders.length > 0 ? (
                    libraryFolders.map((folder) => (
                      <Link
                        key={folder.id}
                        href={`/library/${module}/folder/${folder.id}`}
                        className="inline-flex min-h-9 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-300 hover:bg-white/[0.08]"
                      >
                        <FaIcon name="folder" className="h-3.5 w-3.5 text-sky-300" />
                        {folder.name} · {folder.itemCount}
                      </Link>
                    ))
                  ) : (
                    <span className="inline-flex min-h-9 items-center rounded-full border border-dashed border-white/12 px-3 py-1 text-xs text-slate-500">
                      还没有目录
                    </span>
                  )}
                </div>
              </div>
              <LibraryFolderCreateForm module={module} />
            </div>
          </div>
          {cards.length > 0 ? (
            <SelectableLibraryGrid module={module} cards={cards} folders={libraryFolders} />
          ) : (
            <section className="rounded-[30px] bg-[#0b1120]/92 p-8 text-center">
              <h2 className="text-lg font-semibold text-white">这个筛选下暂时没有内容</h2>
              <p className="mt-2 text-sm text-slate-400">换一个状态，或者先去发现页收几部作品回来。</p>
            </section>
          )}
        </section>
      )}

      {activeTab === "local" ? (
        ranking.enoughRatedData ? (
          <section className="grid gap-4 lg:grid-cols-2">
            <article className="rounded-[28px] bg-[#0b1120]/92 p-4">
              <h2 className="text-sm font-semibold text-white">高分回看</h2>
              <p className="mt-1 text-xs text-slate-500">基于 {ranking.scoredCount} 条已评分记录。</p>
              <ol className="mt-3 space-y-2 text-sm text-slate-200">
                {ranking.top10.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.03] px-3 py-2">
                    <span className="truncate">{item.title}</span>
                    <span className="text-amber-300">{item.score?.toFixed(1)}</span>
                  </li>
                ))}
              </ol>
            </article>

            <article className="rounded-[28px] bg-[#0b1120]/92 p-4">
              <h2 className="text-sm font-semibold text-white">低分待整理</h2>
              <p className="mt-1 text-xs text-slate-500">只在评分样本足够时展示，避免一两条记录误导整理判断。</p>
              <ol className="mt-3 space-y-2 text-sm text-slate-200">
                {ranking.bottom10.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.03] px-3 py-2">
                    <span className="truncate">{item.title}</span>
                    <span className="text-slate-400">{item.score?.toFixed(1)}</span>
                  </li>
                ))}
              </ol>
            </article>
          </section>
        ) : (
          <section className="rounded-[28px] bg-[#0b1120]/70 p-4" aria-label="评分排行">
            <h2 className="text-sm font-semibold text-white">评分排行</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              已评分 {ranking.scoredCount} 条，满 {ranking.minimumRatedCount} 条后再展示高分回看和低分待整理，避免样本太少时误导整理判断。
            </p>
          </section>
        )
      ) : null}
    </div>
  );
}
