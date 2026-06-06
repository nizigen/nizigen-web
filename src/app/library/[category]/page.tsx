import Link from "next/link";
import { notFound } from "next/navigation";
import { LibraryFilterControls } from "@/components/library/LibraryFilterControls";
import { LibraryFolderCreateForm } from "@/components/library/LibraryFolderCreateForm";
import { SelectableCloudFavoriteGrid, SelectableLibraryGrid, type LibraryFolderOption } from "@/components/library/LibrarySelectionControls";
import { SourceFavoriteFolderControls } from "@/components/library/SourceFavoriteFolderControls";
import { FaIcon } from "@/components/ui/FaIcon";
import { ModuleType } from "@/domain/entities/common";
import { fetchDiscoverSourceFavoriteFolders, fetchDiscoverSourceFavorites, type DiscoverSourceFavoriteFolder } from "@/modules/discover/api/discover-api";
import { ANIME_SOURCE_CATALOG } from "@/modules/discover/core/anime-source-catalog";
import { COMIC_SOURCE_CATALOG, supportsComicSourceFavoriteFolders } from "@/modules/discover/core/comic-source-catalog";
import { DiscoverItem } from "@/modules/discover/core/types";
import { getCategoryCards, getRanking, LibraryCollectionState, LibrarySort } from "@/modules/library/services/library-service";
import { fetchLibraryFolders } from "@/modules/library/api/library-api";
import { formatSourceFavoriteErrorMessage } from "@/modules/library/services/source-favorite-errors";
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
  folderId?: string;
  page?: string;
  q?: string;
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
  anime: "追番记录、来源收藏和整理目录都放在这里。",
  comic: "本地记录和来源收藏分开看，来源条目可以直接保存到本地。",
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

const comicStateOptions: Array<{ value: LibraryCollectionState; label: string }> = [
  { value: "all", label: "全部" },
  { value: "unread", label: "未读完" },
  { value: "read", label: "已读完" },
  { value: "continue", label: "正在看" },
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
  return sort === "oldest_updated" || sort === "title" || sort === "rating_desc" ? sort : "recent_updated";
}

function parseCollectionState(module: ModuleType, state?: string): LibraryCollectionState {
  if (module === "anime") {
    return state === "completed" ? "completed" : "active";
  }
  const allowed = new Set(["all", "continue", "completed", "paused", "dropped", "planned", "read", "unread"]);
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
  q?: string;
  tab?: LibraryTab;
  source?: string;
  folderId?: string;
  page?: number;
}): string {
  const params = new URLSearchParams();
  if (input.tab === "cloud") params.set("tab", "cloud");
  if (input.source) params.set("source", input.source);
  if (input.folderId) params.set("folderId", input.folderId);
  if (input.page && input.page > 1) params.set("page", String(input.page));
  if (input.sort !== "recent_updated") params.set("sort", input.sort);
  const defaultState = input.module === "anime" ? "active" : "all";
  if (input.state && input.state !== defaultState) params.set("state", input.state);
  if (input.tag) params.set("tag", input.tag);
  if (input.minScore) params.set("minScore", input.minScore);
  if (input.maxScore) params.set("maxScore", input.maxScore);
  if (input.q) params.set("q", input.q);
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
  const activeClass = "bg-sky-300 text-[#06121f]";
  const inactiveClass = "bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]";

  return (
    <Link
      href={href}
      className={`focus-ring rounded-full px-3 py-1.5 text-sm transition ${active ? activeClass : inactiveClass}`}
    >
      {children}
    </Link>
  );
}

function ModuleSwitchTabs({ activeModule }: { activeModule: ModuleType }) {
  return (
    <div className="scrollbar-none flex gap-2 overflow-x-auto" role="tablist" aria-label="切换记录模块">
      {modules.map((module) => (
        <Link
          key={module}
          href={`/library/${module}`}
          role="tab"
          aria-selected={module === activeModule}
          className={`focus-ring shrink-0 rounded-full px-4 py-2 text-sm transition ${
            module === activeModule
              ? "bg-cyan-200 text-[#06121f]"
              : "bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
          }`}
        >
          {moduleLabels[module]}
        </Link>
      ))}
    </div>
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

function getSourceFavoriteSubtitle(source: CloudFavoriteSource): string {
  if (!source.supportsFavorites) {
    return "暂不能读取账号收藏";
  }
  if (source.requiresLogin && !source.loggedIn) {
    return "登录后读取来源收藏";
  }
  return "可读取来源收藏";
}

function formatRemoteFolderName(folder: DiscoverSourceFavoriteFolder): string {
  if (typeof folder.itemCount !== "number") {
    return folder.name;
  }
  return `${folder.name} · ${folder.itemCount}`;
}

function normalizeSearchQuery(q?: string): string | undefined {
  const value = q?.replace(/\s+/g, " ").trim();
  return value ? value.slice(0, 80) : undefined;
}

function CloudFavoriteGrid({
  module,
  source,
  favorites,
  folders,
  sourceSync
}: {
  module: ModuleType;
  source?: CloudFavoriteSource;
  favorites: CloudFavoritesState;
  folders: LibraryFolderOption[];
  sourceSync?: { source: string; folderId: string; folderName: string } | null;
}) {
  if (!source) {
    return null;
  }

  if (favorites.error) {
    return (
      <div className="mt-4 rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] p-4 text-sm text-amber-100">
        {source.label} 来源收藏暂时拉不到：{formatSourceFavoriteErrorMessage(favorites.error)}
      </div>
    );
  }

  if (favorites.items.length === 0) {
    return (
      <div className="mt-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-sm text-slate-400">
        {source.loggedIn ? `${source.label} 来源收藏为空。` : "这个来源需要先登录账号。"}
      </div>
    );
  }

  return (
    <div className="mt-4">
      <SelectableCloudFavoriteGrid module={module} items={favorites.items} folders={folders} sourceSync={sourceSync} />
    </div>
  );
}

function CloudFavoritesPanel({
  module,
  sources,
  selectedSource,
  favorites,
  remoteFolders,
  selectedFolderId,
  page,
  sort,
  folders
}: {
  module: ModuleType;
  sources: CloudFavoriteSource[];
  selectedSource?: string;
  favorites: CloudFavoritesState;
  remoteFolders: DiscoverSourceFavoriteFolder[];
  selectedFolderId?: string;
  page: number;
  sort: LibrarySort;
  folders: LibraryFolderOption[];
}) {
  const activeSource = sources.find((source) => source.source === selectedSource) ?? sources[0];
  const activeRemoteFolder = remoteFolders.find((folder) => folder.id === selectedFolderId) ?? remoteFolders[0];
  const hasPreviousPage = page > 1;
  const hasNextPage = favorites.items.length >= CLOUD_PAGE_SIZE;

  return (
    <section className="bg-[#0b1120]/72 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">来源账号</p>
            <h2 className="mt-2 text-lg font-semibold text-white">来源收藏</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              这里读取已连接来源账号里的收藏列表，选中后保存到本地记录；没有连接时先去设置完成账号授权。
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
                    <span className="mt-0.5 block truncate text-xs text-slate-500">{getSourceFavoriteSubtitle(source)}</span>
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
            当前这个内容库还没有可读取收藏列表的来源。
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
                  ? "这个来源支持读取账号收藏列表"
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

        {activeSource && remoteFolders.length > 1 ? (
          <div className="mt-4 flex flex-wrap gap-2" aria-label={`${activeSource.label} 来源收藏目录`}>
            {remoteFolders.map((folder) => (
              <Link
                key={folder.id}
                  href={buildLibraryHref({ module, sort: "recent_updated", tab: "cloud", source: activeSource.source, folderId: folder.id })}
                className={`focus-ring inline-flex min-h-9 items-center rounded-full px-3 py-1 text-xs transition ${
                  activeRemoteFolder?.id === folder.id
                    ? "bg-cyan-200 text-[#06121f]"
                    : "border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
                }`}
              >
                {formatRemoteFolderName(folder)}
              </Link>
            ))}
          </div>
        ) : null}

        {module === "comic" && activeSource && supportsComicSourceFavoriteFolders(activeSource.source) && activeSource.loggedIn && !favorites.error ? (
          <SourceFavoriteFolderControls module={module} source={activeSource.source} folders={remoteFolders} />
        ) : null}

        <CloudFavoriteGrid
          module={module}
          source={activeSource}
          favorites={favorites}
          folders={folders}
          sourceSync={activeSource && activeRemoteFolder ? { source: activeSource.source, folderId: activeRemoteFolder.id, folderName: activeRemoteFolder.name } : null}
        />

        {activeSource && !favorites.error && favorites.items.length > 0 ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
            <p className="text-sm text-slate-400">第 {page} 页，每页 {CLOUD_PAGE_SIZE} 条</p>
            <div className="flex items-center gap-2">
              {hasPreviousPage ? (
                <Link
                  href={buildLibraryHref({ module, sort, tab: "cloud", source: activeSource.source, folderId: activeRemoteFolder?.id, page: page - 1 })}
                  className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-xs text-slate-200 hover:bg-white/[0.09]"
                >
                  <FaIcon name="chevron-left" className="h-3.5 w-3.5" />
                  上一页
                </Link>
              ) : null}
              {hasNextPage ? (
                <Link
                  href={buildLibraryHref({ module, sort, tab: "cloud", source: activeSource.source, folderId: activeRemoteFolder?.id, page: page + 1 })}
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
  const searchQuery = normalizeSearchQuery(query.q);
  const activeTab = parseLibraryTab(module, query.tab);
  const cloudPage = parsePage(query.page);
  const categoryLabel = moduleLabels[module] ?? category;
  const stateOptions = module === "anime" ? animeStateOptions : module === "comic" ? comicStateOptions : genericStateOptions;
  const sourceSettings = await getDiscoverSourceSettingsVm();
  const cloudSources = getCloudFavoriteSources(module, sourceSettings);
  const libraryFolders = await fetchLibraryFolders(module).catch(() => []);
  const activeCloudSource = cloudSources.find((source) => source.source === query.source) ?? cloudSources[0];
  const remoteFavoriteFolders =
    activeTab === "cloud" && module === "comic" && activeCloudSource?.supportsFavorites && activeCloudSource.loggedIn
      ? await fetchDiscoverSourceFavoriteFolders({ module, source: activeCloudSource.source }).catch(() => [])
      : [];
  const activeRemoteFolder =
    remoteFavoriteFolders.find((folder) => folder.id === query.folderId) ?? remoteFavoriteFolders[0];
  const favorites: CloudFavoritesState =
    activeTab === "cloud" && module === "comic" && activeCloudSource?.supportsFavorites && activeCloudSource.loggedIn
      ? await fetchDiscoverSourceFavorites({
          module,
          source: activeCloudSource.source,
          folderId: activeRemoteFolder?.id,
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
    q: searchQuery,
    minScore: query.minScore ? Number(query.minScore) : undefined,
    maxScore: query.maxScore ? Number(query.maxScore) : undefined
  });

  const allCards = await getCategoryCards("test_user_a", module, "recent_updated", {});
  const ranking = await getRanking("test_user_a", module);
  const defaultState = module === "anime" ? "active" : "all";
  const hasFilters = state !== defaultState || Boolean(query.tag || query.minScore || query.maxScore || searchQuery);
  const topCard = cards[0] ?? allCards[0];
  const hasCloudTab = module === "anime" || module === "comic";
  const activeStateLabel = stateOptions.find((option) => option.value === state)?.label ?? "全部";
  const activeSortLabel = sortOptions.find((option) => option.value === sort)?.label ?? "最近更新";
  const stateLinks = stateOptions.map((option) => ({
    href: buildLibraryHref({ module, sort, state: option.value, tag: query.tag, minScore: query.minScore, maxScore: query.maxScore, q: searchQuery }),
    label: option.label,
    active: state === option.value
  }));
  const sortLinks = sortOptions.map((option) => ({
    href: buildLibraryHref({ module, sort: option.value, state, tag: query.tag, minScore: query.minScore, maxScore: query.maxScore, q: searchQuery }),
    label: option.label,
    active: sort === option.value
  }));
  const scoreLink = {
    href: buildLibraryHref({ module, sort, state, q: searchQuery, minScore: query.minScore === "8" ? undefined : "8" }),
    label: "8 分以上",
    active: query.minScore === "8"
  };
  const activeFilterSummary = `${activeStateLabel} · ${activeSortLabel}${scoreLink.active ? " · 8 分以上" : ""}${searchQuery ? " · 搜索" : ""}`;
  const discoverHref = `/discover/${module}`;
  const localSearchHiddenFields = {
    ...(sort !== "recent_updated" ? { sort } : {}),
    ...(state !== defaultState ? { state } : {}),
    ...(query.tag ? { tag: query.tag } : {}),
    ...(query.minScore ? { minScore: query.minScore } : {}),
    ...(query.maxScore ? { maxScore: query.maxScore } : {})
  };

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3 border-b border-white/8 pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-3">
          <p className="text-sm font-medium text-cyan-100/80">生涯记录</p>
          <ModuleSwitchTabs activeModule={module} />
        </div>
        <Link href={discoverHref} className="focus-ring inline-flex min-h-10 items-center justify-center rounded-full bg-cyan-200 px-4 py-2 text-sm font-medium text-[#06121f] transition hover:bg-cyan-100">
          发现{categoryLabel}
        </Link>
      </section>

      <section className="overflow-hidden bg-[#09101d]/72">
        <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="space-y-5 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-3xl font-semibold tracking-[0] text-white sm:text-4xl">{categoryLabel}书架</h1>
                  <span className="rounded-full bg-white/[0.05] px-3 py-1 text-xs text-slate-300">
                    当前可见 {activeTab === "cloud" ? cloudSources.length : cards.length}
                  </span>
                </div>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">{moduleHints[module]}</p>
              </div>
            </div>

            {hasCloudTab ? (
              <div className="flex flex-wrap gap-2 border-t border-white/8 pt-4">
                <TabLink href={buildLibraryHref({ module, sort, state })} active={activeTab === "local"}>
                  本地记录
                </TabLink>
                <TabLink
                  href={buildLibraryHref({ module, sort: "recent_updated", tab: "cloud", source: query.source })}
                  active={activeTab === "cloud"}
                >
                  来源收藏
                </TabLink>
              </div>
            ) : null}

            {activeTab === "local" ? (
              <>
                <LibraryFilterControls
                  searchAction={`/library/${module}`}
                  searchQuery={searchQuery}
                  hiddenFields={localSearchHiddenFields}
                  stateLinks={stateLinks}
                  sortLinks={sortLinks}
                  scoreLink={scoreLink}
                  clearHref={hasFilters ? buildLibraryHref({ module, sort }) : undefined}
                  activeSummary={activeFilterSummary}
                />
              </>
            ) : null}
          </div>

          <div className="relative hidden min-h-full overflow-hidden bg-[#0e1728] lg:block">
            {topCard?.coverUrl ? (
              <img src={topCard.coverUrl} alt={topCard.title} className="absolute inset-0 h-full w-full object-cover opacity-60" />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-[#09101d] via-[#09101d]/65 to-[#09101d]/20" />
            <div className="relative flex h-full flex-col justify-end p-5">
              <p className="text-xs text-sky-200/80">最近记录</p>
              <p className="mt-2 line-clamp-2 text-lg font-semibold text-white">{topCard?.title ?? "还没有内容"}</p>
            </div>
          </div>
        </div>
      </section>

      {activeTab === "cloud" ? (
        <CloudFavoritesPanel
          module={module}
          sources={cloudSources}
          selectedSource={query.source}
          favorites={favorites}
          remoteFolders={remoteFavoriteFolders}
          selectedFolderId={activeRemoteFolder?.id}
          page={cloudPage}
          sort={sort}
          folders={libraryFolders}
        />
      ) : (
        <section className="space-y-4">
          <details className="group border-y border-white/8 py-3">
            <summary className="focus-ring flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-1 text-sm text-slate-200">
              <span className="inline-flex items-center gap-2">
                <FaIcon name="folder" className="h-3.5 w-3.5 text-sky-300" />
                整理
                <span className="text-xs text-slate-500">当前筛选 {cards.length} / 总计 {allCards.length}，{libraryFolders.length} 个目录</span>
              </span>
              <span className="text-xs text-slate-500 transition group-open:rotate-180">⌄</span>
            </summary>
            <div className="mt-3 flex flex-wrap items-start justify-between gap-3 px-1">
              <div className="min-w-0 flex-1">
                <h2 className="sr-only">整理中心</h2>
                <p className="text-sm leading-6 text-slate-400">目录用于长期收藏。进入作品选择态后，可以批量加入目录，作品也能保留在其它目录里。</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {libraryFolders.length > 0
                    ? libraryFolders.map((folder) => (
                        <Link
                          key={folder.id}
                          href={`/library/${module}/folder/${folder.id}`}
                          className="inline-flex min-h-9 items-center gap-2 rounded-full bg-white/[0.04] px-3 py-1 text-xs text-slate-300 hover:bg-white/[0.08]"
                        >
                          <FaIcon name="folder" className="h-3.5 w-3.5 text-sky-300" />
                          {folder.name} · {folder.itemCount}
                        </Link>
                      ))
                    : <span className="inline-flex min-h-9 items-center rounded-full bg-white/[0.03] px-3 py-1 text-xs text-slate-500">还没有目录</span>}
                </div>
              </div>
              <LibraryFolderCreateForm module={module} />
            </div>
          </details>
          {cards.length > 0 ? (
            <SelectableLibraryGrid module={module} cards={cards} folders={libraryFolders} />
          ) : (
            <section className="bg-[#0b1120]/72 p-8 text-center">
              <h2 className="text-lg font-semibold text-white">这个筛选下暂时没有内容</h2>
              <p className="mt-2 text-sm text-slate-400">换一个状态，或者先去发现{categoryLabel}收几部作品回来。</p>
              <Link href={discoverHref} className="focus-ring mt-4 inline-flex min-h-10 items-center rounded-full bg-cyan-200 px-4 text-sm font-medium text-[#06121f] hover:bg-cyan-100">
                发现{categoryLabel}
              </Link>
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
          <section className="bg-[#0b1120]/60 p-4" aria-label="评分排行">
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
