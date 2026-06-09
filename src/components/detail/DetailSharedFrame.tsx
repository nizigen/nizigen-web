import Link from "next/link";
import { DetailMomentComposer } from "@/components/detail/DetailMomentComposer";
import { DetailMomentCard } from "@/components/detail/DetailMomentCard";
import { DetailProgressEditor } from "@/components/detail/DetailProgressEditor";
import { DetailRatingEditor } from "@/components/detail/DetailRatingEditor";
import { ComicChapterDownloadPanel } from "@/components/comic/ComicChapterDownloadPanel";
import { ComicDownloadButton } from "@/components/comic/ComicDownloadButton";
import { buildCareerScore } from "@/modules/detail/shared/services/career-score";
import { DetailVm } from "@/modules/detail/shared/services/detail-service";
import type { DiscoverSourceFavoriteFolder } from "@/modules/discover/api/discover-api";
import { getComicSourceCatalogEntry, supportsComicSourceFavoriteFolders } from "@/modules/discover/core/comic-source-catalog";
import { getDownloadableChapterOptions } from "@/modules/comic/download/chapter-selection";
import type { LibraryItemFolderApi } from "@/modules/library/api/library-api";

const moduleLabels: Record<string, string> = {
  anime: "动画",
  comic: "漫画",
  novel: "小说",
  game: "游戏",
  goods: "周边"
};

const statusLabels: Record<string, string> = {
  planned: "想看",
  in_progress: "在看",
  completed: "看完了",
  paused: "暂停",
  dropped: "弃了"
};

const collectionStateLabels: Record<string, string> = {
  not_on_air: "未开播",
  continue: "继续看",
  waiting: "已看待更新",
  completed: "完结",
  paused: "暂停",
  dropped: "弃追",
  planned: "想看"
};

const moduleProgressUnit: Record<string, string> = {
  anime: "话",
  comic: "话",
  novel: "章",
  game: "小时",
  goods: "件"
};
const activeProgressTileClass = "bg-sky-400 text-[#06121f]";
const inactiveProgressTileClass = "bg-white/[0.03] text-slate-200 hover:bg-white/[0.08]";
const sourceLabels: Record<string, string> = {
  "copy-manga": "拷贝漫画",
  mangadex: "MangaDex",
  komiic: "Komiic",
  manhuagui: "漫画柜",
  "hot-manga": "热辣漫画",
  manwaba: "Manwaba",
  wnacg: "WNACG",
  hitomi: "hitomi.la",
  ykmh: "YKMH",
  zaimanhua: "再漫画",
  jcomic: "jcomic.net",
  mh1234: "MH1234",
  mxs: "MXS",
  goda: "GoDa",
  mh18: "MH18",
  baozi: "包子漫画",
  ehentai: "E-Hentai",
  jm: "JM",
  nhentai: "nHentai",
  picacg: "Picacg"
};
const readableComicSources = new Set(["copy-manga", "mangadex", "komiic", "manhuagui", "hot-manga", "manwaba", "wnacg", "hitomi", "ykmh", "zaimanhua", "jcomic", "mh1234", "mxs", "goda", "mh18", "ikmmh", "hcomic", "happy", "manhuaren", "baozi", "ehentai", "nhentai", "picacg"]);

function formatNextAiring(nextAiringEpisode?: {
  occurAt: string;
  episodeNumber?: number;
  episodeLabel?: string;
  provider?: string;
} | null): string | null {
  if (!nextAiringEpisode?.occurAt) {
    return null;
  }
  const date = new Date(nextAiringEpisode.occurAt);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const when = new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
  const label = nextAiringEpisode.episodeLabel ?? (typeof nextAiringEpisode.episodeNumber === "number" ? `第 ${nextAiringEpisode.episodeNumber} 话` : "下一集");
  return `${when} · ${label}${nextAiringEpisode.provider ? ` · ${nextAiringEpisode.provider}` : ""}`;
}

function parseProgress(progressSummary: string): { current: number; total: number } {
  const head = progressSummary.split(" ")[0] ?? "";
  const [c, t] = head.split("/");
  const current = Number.parseInt(c ?? "0", 10);
  const total = Number.parseInt(t ?? "0", 10);
  return {
    current: Number.isFinite(current) ? current : 0,
    total: Number.isFinite(total) ? total : 0
  };
}

function canAddSourceFavorite(vm: DetailVm): boolean {
  return vm.module === "comic" && Boolean(vm.source && vm.sourceItemId && getComicSourceCatalogEntry(vm.source)?.features?.favorites);
}

function canWriteSourceFavoriteFolder(source: string | undefined, folder: DiscoverSourceFavoriteFolder): boolean {
  if (source === "ehentai") {
    return folder.id !== "-1";
  }
  return true;
}

function canActOnSourceFavoriteFolder(source: string | undefined, folder: DiscoverSourceFavoriteFolder): boolean {
  if (source === "ehentai") {
    return folder.id !== "-1";
  }
  if (source === "jm") {
    return folder.id !== "0";
  }
  return true;
}

function formatSourceFavoriteFolderLabel(folder: DiscoverSourceFavoriteFolder): string {
  return typeof folder.itemCount === "number" ? `${folder.name} · ${folder.itemCount}` : folder.name;
}

function formatSourceProgress(progress: DetailVm["sourceProgress"]): string | null {
  if (!progress || !Number.isFinite(progress.current) || progress.current <= 0) {
    return null;
  }
  const unit = progress.unit || "章";
  return `第 ${progress.current} ${unit}${progress.chapterTitle ? ` · ${progress.chapterTitle}` : ""}`;
}

type NavigationEpisodeRow = NonNullable<DetailVm["episodes"]>[number] & {
  synthetic?: boolean;
};

function buildComicReaderHref(vm: DetailVm, row: NavigationEpisodeRow): string | null {
  if (vm.module !== "comic" || !vm.source || !vm.sourceItemId || !row.sourceChapterId || !readableComicSources.has(vm.source)) {
    return null;
  }
  const params = new URLSearchParams({
    source: vm.source,
    sourceItemId: vm.sourceItemId,
    chapter: String(row.sort)
  });
  return `/reader/comic/${vm.id}/${encodeURIComponent(row.sourceChapterId)}?${params.toString()}`;
}

export function DetailSharedFrame({
  vm,
  localFolders = [],
  sourceFavoriteFolders = [],
  sourceFavoriteStatus = null
}: {
  vm: DetailVm;
  localFolders?: LibraryItemFolderApi[];
  sourceFavoriteFolders?: DiscoverSourceFavoriteFolder[];
  sourceFavoriteStatus?: { favorited: boolean } | null;
}) {
  const animeDetail = vm.animeDetail ?? null;
  const subjectInfo = animeDetail?.subject;
  const progressInfo = animeDetail?.progressState;
  const airingInfo = animeDetail?.airing;
  const episodeList = animeDetail?.episodeList.items ?? vm.episodes ?? [];
  const moduleLabel = moduleLabels[vm.module] ?? vm.module;
  const progressUnit = moduleProgressUnit[vm.module] ?? "项";
  const careerScore = buildCareerScore({
    legacyScore: vm.score,
    dimensions: vm.scoreDimensions
  });
  const scoreText = typeof careerScore.totalScore === "number" ? careerScore.totalScore.toFixed(1) : "--";
  const statusText = statusLabels[vm.status] ?? vm.status;
  const collectionStateText = progressInfo?.state?.label ?? (vm.collectionState ? collectionStateLabels[vm.collectionState.key] ?? vm.collectionState.label : null);
  const airingText = formatNextAiring(airingInfo?.nextEpisode ?? vm.nextAiringEpisode);
  const summaryText = subjectInfo?.summary ?? vm.summary ?? null;
  const { current: watched, total } = parseProgress(vm.progressSummary);
  const totalCount = total > 0 ? total : animeDetail?.episodeList.total ?? vm.totalEpisodes ?? 0;
  const nextChapterPage = vm.module === "comic" ? Math.ceil(episodeList.length / 500) + 1 : 1;
  const resumeChapterId =
    vm.module === "comic" && vm.source && vm.sourceItemId && vm.sourceProgress?.chapterId ? vm.sourceProgress.chapterId : null;
  const resumeReaderHref = resumeChapterId
    ? `/reader/comic/${vm.id}/${encodeURIComponent(resumeChapterId)}?source=${encodeURIComponent(vm.source ?? "")}&sourceItemId=${encodeURIComponent(
        vm.sourceItemId ?? ""
      )}&chapter=${vm.sourceProgress?.current ?? 1}`
    : null;
  const canWriteSourceFavorite = canAddSourceFavorite(vm);
  const writableSourceFavoriteFolders = sourceFavoriteFolders.filter((folder) => canWriteSourceFavoriteFolder(vm.source, folder));
  const currentSourceFavoriteFolders = writableSourceFavoriteFolders.filter((folder) => folder.containsCurrent);
  const actionableCurrentSourceFavoriteFolders = currentSourceFavoriteFolders.filter((folder) => canActOnSourceFavoriteFolder(vm.source, folder));
  const supportsRemoteFolderMove = vm.source ? supportsComicSourceFavoriteFolders(vm.source) : false;
  const movableSourceFavoriteFolders =
    supportsRemoteFolderMove && currentSourceFavoriteFolders.length > 0
      ? writableSourceFavoriteFolders.filter((folder) => !folder.containsCurrent && canActOnSourceFavoriteFolder(vm.source, folder))
      : [];
  const isSourceFavorited = sourceFavoriteStatus?.favorited === true || currentSourceFavoriteFolders.length > 0;
  const sourceFavoriteLabel = sourceLabels[vm.source ?? ""] ?? "来源";
  const sourceFavoriteStatusText =
    actionableCurrentSourceFavoriteFolders.length > 0
      ? `已在${sourceFavoriteLabel}：${actionableCurrentSourceFavoriteFolders.map((folder) => folder.name).join(" / ")}`
      : `已在${sourceFavoriteLabel}收藏`;
  const sourceProgressText = formatSourceProgress(vm.sourceProgress);
  const navigationEpisodeList: NavigationEpisodeRow[] =
    episodeList.length > 0
      ? episodeList
      : totalCount > 0
        ? Array.from({ length: totalCount }, (_, index) => {
            const sort = index + 1;
            return {
              id: -sort,
              type: 0,
              sort,
              title: "",
              airdate: null,
              sourceChapterId: null,
              synthetic: true
            };
          })
        : [];
  const downloadableChapterOptions = vm.module === "comic" ? getDownloadableChapterOptions(navigationEpisodeList, progressUnit) : [];
  const suggestedEpisodes =
    episodeList.length > 0
      ? episodeList.map((row) => ({
          value: String(row.sort),
          label: `第 ${row.sort} ${progressUnit}${row.title ? ` · ${row.title}` : ""}`
        }))
      : Array.from({ length: totalCount }, (_, index) => ({
          value: String(index + 1),
          label: `第 ${index + 1} ${progressUnit}`
        }));
  const navigationTitle = vm.module === "comic" ? "章节导航" : "集数导航";
  const emptyNavigationText = vm.module === "comic" ? "还没有同步到真实章节，先从来源拉取章节列表。" : "还没有可用集数。";

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-[34px] bg-[#09101d]/96 shadow-[0_24px_90px_-48px_rgba(15,23,42,0.95)]">
        <div className="grid gap-0 lg:grid-cols-[280px_minmax(0,1fr)]">
          <div className="relative min-h-full overflow-hidden bg-[#0e1728]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.22),_transparent_58%),linear-gradient(180deg,rgba(15,23,42,0.12),rgba(15,23,42,0.88))]" />
            <div className="relative flex h-full flex-col p-5">
              <div className="overflow-hidden rounded-[28px] bg-slate-900 shadow-[0_18px_44px_-24px_rgba(15,23,42,0.95)]">
                <div className="aspect-[2/3] w-full">
                  {vm.coverUrl ? (
                    <img src={vm.coverUrl} alt={vm.title} className="h-full w-full object-cover" decoding="async" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-500/35 via-sky-500/25 to-violet-500/30 text-5xl font-bold text-white/55">
                      {vm.title.charAt(0)}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-sky-400 px-3 py-1 text-sm font-semibold text-[#06121f]">{moduleLabel}</span>
                  {vm.favorite ? <span className="rounded-full bg-white/10 px-3 py-1 text-sm text-white">已收藏</span> : null}
                </div>

                <div className="grid grid-cols-2 gap-x-5 gap-y-3 text-sm">
                  <MetaRow label="当前状态" value={statusText} />
                  <MetaRow label="追看状态" value={collectionStateText ?? statusText} />
                  <MetaRow label={`看到第几${progressUnit}`} value={watched > 0 ? `第 ${watched} ${progressUnit}` : "还没开始"} />
                  <MetaRow label="我的评分" value={typeof careerScore.totalScore === "number" ? `${scoreText} / 10` : "还没打分"} />
                  <MetaRow label="总进度" value={progressInfo?.total ? `${progressInfo.current}/${progressInfo.total}` : total > 0 ? `${watched}/${total}` : "总数未知"} />
                  {sourceProgressText ? <MetaRow label="来源同步" value={sourceProgressText} /> : null}
                </div>

                <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <h2 className="text-sm font-semibold text-white">收藏面板</h2>
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center justify-between gap-3 rounded-xl bg-black/10 px-3 py-2">
                      <span className="text-xs text-slate-300">本地记录</span>
                      {vm.favorite ? (
                        <Link
                          href={`/detail/${vm.module}/${vm.id}?action=set-favorite-false`}
                          className="focus-ring rounded-full bg-white/[0.08] px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-white/[0.12]"
                        >
                          取消收藏
                        </Link>
                      ) : (
                        <Link
                          href={`/detail/${vm.module}/${vm.id}?action=set-favorite-true`}
                          className="focus-ring rounded-full bg-sky-300 px-3 py-1.5 text-xs font-semibold text-[#06121f] transition hover:bg-sky-200"
                        >
                          加入本地记录
                        </Link>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-xl bg-black/10 px-3 py-2">
                      <span className="text-xs text-slate-300">来源收藏</span>
                      {isSourceFavorited ? (
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="max-w-[168px] truncate text-xs text-emerald-200" title={sourceFavoriteStatusText}>
                            {sourceFavoriteStatusText}
                          </span>
                          <Link
                            href={`/detail/${vm.module}/${vm.id}?action=remove-source-favorite`}
                            className="focus-ring rounded-full bg-white/[0.08] px-2.5 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-white/[0.12]"
                          >
                            移除
                          </Link>
                        </span>
                      ) : canWriteSourceFavorite && writableSourceFavoriteFolders.length > 1 ? (
                        <form action={`/detail/${vm.module}/${vm.id}`} className="flex min-w-0 items-center gap-1.5">
                          <input type="hidden" name="action" value="add-source-favorite" />
                          <select
                            name="target"
                            aria-label="来源收藏目录"
                            defaultValue={writableSourceFavoriteFolders[0]?.id}
                            className="focus-ring h-7 max-w-[112px] rounded-full border border-white/10 bg-[#111827] px-2 text-[11px] text-slate-100 outline-none"
                          >
                            {writableSourceFavoriteFolders.map((folder) => (
                              <option key={folder.id} value={folder.id}>
                                {formatSourceFavoriteFolderLabel(folder)}
                              </option>
                            ))}
                          </select>
                          <button type="submit" className="focus-ring rounded-full bg-cyan-200 px-2.5 py-1.5 text-xs font-semibold text-[#06121f] transition hover:bg-cyan-100">
                            加入
                          </button>
                        </form>
                      ) : canWriteSourceFavorite ? (
                        <Link
                          href={`/detail/${vm.module}/${vm.id}?action=add-source-favorite`}
                          className="focus-ring rounded-full bg-cyan-200 px-3 py-1.5 text-xs font-semibold text-[#06121f] transition hover:bg-cyan-100"
                        >
                          加入{sourceFavoriteLabel}收藏
                        </Link>
                      ) : (
                        <span className="text-xs text-slate-500">暂不可写入</span>
                      )}
                    </div>
                    {actionableCurrentSourceFavoriteFolders.length > 0 || movableSourceFavoriteFolders.length > 0 ? (
                      <div className="rounded-xl bg-black/10 px-3 py-2">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs text-slate-300">远端目录</span>
                          <span className="text-[11px] text-slate-500">{actionableCurrentSourceFavoriteFolders.length > 0 ? "已收藏" : "可移动"}</span>
                        </div>
                        <div className="mt-2 grid gap-2">
                          {actionableCurrentSourceFavoriteFolders.slice(0, 4).map((folder) => (
                            <Link
                              key={folder.id}
                              href={`/detail/${vm.module}/${vm.id}?action=remove-source-favorite&target=${encodeURIComponent(folder.id)}`}
                              className="focus-ring flex min-h-9 items-center justify-between gap-3 rounded-lg bg-white/[0.04] px-2.5 text-xs text-slate-100 transition hover:bg-white/[0.08]"
                            >
                              <span className="min-w-0 truncate">{folder.name}</span>
                              <span className="shrink-0 text-emerald-200">移出</span>
                            </Link>
                          ))}
                          {movableSourceFavoriteFolders.slice(0, Math.max(0, 4 - actionableCurrentSourceFavoriteFolders.length)).map((folder) => (
                            <Link
                              key={folder.id}
                              href={`/detail/${vm.module}/${vm.id}?action=add-source-favorite&target=${encodeURIComponent(folder.id)}`}
                              className="focus-ring flex min-h-9 items-center justify-between gap-3 rounded-lg bg-white/[0.04] px-2.5 text-xs text-slate-100 transition hover:bg-white/[0.08]"
                            >
                              <span className="min-w-0 truncate">{folder.name}</span>
                              <span className="shrink-0 text-sky-200">移入</span>
                            </Link>
                          ))}
                        </div>
                        {actionableCurrentSourceFavoriteFolders.length + movableSourceFavoriteFolders.length > 4 ? <p className="mt-2 text-[11px] text-slate-500">其余远端目录可以在来源收藏页整理。</p> : null}
                      </div>
                    ) : null}
                    <div className="rounded-xl bg-black/10 px-3 py-2">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-slate-300">本地目录</span>
                        <span className="text-[11px] text-slate-500">{localFolders.length > 0 ? "加入目录" : "暂无目录"}</span>
                      </div>
                      {localFolders.length > 0 ? (
                        <div className="mt-2 grid gap-2">
                          {localFolders.slice(0, 5).map((folder) => (
                            <Link
                              key={folder.id}
                              href={`/detail/${vm.module}/${vm.id}?action=${folder.containsItem ? "remove-from-folder" : "add-to-folder"}&target=${encodeURIComponent(folder.id)}`}
                              className="focus-ring flex min-h-9 items-center justify-between gap-3 rounded-lg bg-white/[0.04] px-2.5 text-xs text-slate-100 transition hover:bg-white/[0.08]"
                            >
                              <span className="min-w-0 truncate">{folder.name}</span>
                              <span className={folder.containsItem ? "shrink-0 text-emerald-200" : "shrink-0 text-slate-500"}>
                                {folder.containsItem ? "移出" : "加入"} · {folder.itemCount} 项
                              </span>
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-2 text-[11px] leading-5 text-slate-500">还没有本地目录，可以先在生涯记录里新建。</p>
                      )}
                      {localFolders.length > 5 ? <p className="mt-2 text-[11px] text-slate-500">其余目录可以在生涯记录里整理。</p> : null}
                    </div>
                  </div>
                </section>

                {airingText ? (
                  <div className="rounded-2xl border border-sky-400/20 bg-sky-400/10 px-4 py-3 text-sm text-sky-100">
                    <p className="text-xs uppercase tracking-[0.14em] text-sky-200/75">下一次更新</p>
                    <p className="mt-1 font-medium">{airingText}</p>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            <div className="space-y-3">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{vm.title}</h1>
                {vm.subtitle ? <p className="mt-2 text-base text-slate-300/85">{vm.subtitle}</p> : null}
              </div>

              {vm.tags.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {vm.tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-white/[0.04] px-3 py-1 text-xs text-slate-300">
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}

              <section aria-label="作品简介" className="rounded-[26px] border border-white/8 bg-[#07111f] p-5">
                <h2 className="text-sm font-semibold text-slate-200">简介</h2>
                <p className="mt-3 min-h-32 max-h-56 whitespace-pre-line overflow-y-auto pr-1 text-sm leading-7 text-slate-100 [scrollbar-color:rgba(210,214,224,0.44)_rgba(255,255,255,0.08)] [scrollbar-width:thin]">
                  {summaryText ?? "暂时还没有简介。导入或刷新来源元数据后，这里会显示作品介绍。"}
                </p>
              </section>

              <section className="grid gap-4 xl:grid-cols-2">
                <article className="space-y-3 rounded-[26px] bg-[#0d1526]/72 p-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">收藏状态</p>
                    <h2 className="mt-1 text-lg font-semibold text-white">当前状态</h2>
                  </div>
                  <DetailProgressEditor
                    module={vm.module}
                    id={vm.id}
                    status={vm.status}
                    progressSummary={vm.progressSummary}
                    totalEpisodes={progressInfo?.total ?? animeDetail?.episodeList.total ?? vm.totalEpisodes}
                    expectedUpdatedAt={vm.progressUpdatedAt}
                  />
                </article>

                <article className="space-y-3 rounded-[26px] bg-[#0d1526]/72 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-500">个人评价</p>
                      <h2 className="mt-1 text-lg font-semibold text-white">我的评分</h2>
                    </div>
                    <span className="text-5xl font-semibold leading-none text-amber-300 sm:text-6xl">{scoreText}</span>
                  </div>
                  <DetailRatingEditor module={vm.module} id={vm.id} score={vm.score} dimensions={vm.scoreDimensions} expectedUpdatedAt={vm.ratingUpdatedAt} />
                </article>

                <article className="rounded-[26px] bg-[#0d1526]/72 p-4 xl:col-span-2">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-500">随手记</p>
                      <h2 className="mt-1 text-lg font-semibold text-white">私人感想</h2>
                      <p className="mt-2 text-sm leading-6 text-slate-400">只记录你这一刻的反应，不是评论区。</p>
                    </div>
                    <DetailMomentComposer
                      module={vm.module}
                      id={vm.id}
                      title={vm.title}
                      defaultEpisode={watched > 0 ? watched : null}
                      episodeOptions={suggestedEpisodes}
                    />
                  </div>
                </article>
              </section>

            </div>
          </div>
        </div>
      </section>

      {(vm.module === "anime" || vm.module === "comic" || vm.module === "novel") ? (
        <section id="record-progress" className="scroll-mt-6 rounded-[30px] bg-[#0b1120]/92 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">{navigationTitle}</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-400">{animeDetail?.episodeList.total ?? vm.totalEpisodes ? `共 ${animeDetail?.episodeList.total ?? vm.totalEpisodes} ${progressUnit}` : "暂无总数"}</span>
              {resumeReaderHref ? (
                <Link
                  href={resumeReaderHref}
                  className="focus-ring rounded-full bg-sky-400 px-3 py-1.5 text-xs font-semibold text-[#06121f] transition hover:bg-sky-300"
                >
                  继续阅读
                </Link>
              ) : null}
              {vm.module === "comic" ? (
                <Link
                  href={`/detail/${vm.module}/${vm.id}?action=sync-chapters&target=${nextChapterPage}`}
                  className="focus-ring rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-white/[0.1]"
                >
                  {episodeList.length > 0 ? "同步下一页" : "同步章节"}
                </Link>
              ) : null}
            </div>
          </div>
          {vm.module === "comic" ? (
            <div className="mt-3 space-y-3">
              <ComicDownloadButton itemId={vm.id} />
              <ComicChapterDownloadPanel itemId={vm.id} chapters={downloadableChapterOptions} />
            </div>
          ) : null}
          {navigationEpisodeList.length > 0 ? (
            <div className="mt-4 max-h-[420px] overflow-y-auto pr-2 [scrollbar-color:rgba(210,214,224,0.44)_rgba(255,255,255,0.08)] [scrollbar-width:thin]">
              <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-4">
                {navigationEpisodeList.map((row) => {
                  const seen = row.sort <= watched;
                  const readerHref = buildComicReaderHref(vm, row);
                  return (
                    <Link
                      key={`${row.synthetic ? "synthetic" : "source"}-${row.id}`}
                      href={readerHref ?? `/detail/${vm.module}/${vm.id}?action=update-progress&target=${row.sort}`}
                      className={`focus-ring min-h-16 rounded-2xl px-3 py-3 text-left text-sm transition ${
                        seen ? activeProgressTileClass : inactiveProgressTileClass
                      }`}
                      title={`第 ${row.sort} ${progressUnit}${row.airdate ? ` · ${row.airdate}` : ""}`}
                    >
                      <span className="block font-semibold">{`第 ${row.sort} ${progressUnit}`}</span>
                      {row.title ? <span className="mt-1 line-clamp-1 block text-xs opacity-80">{row.title}</span> : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-white/8 bg-white/[0.03] p-4 text-sm text-slate-300">
              {emptyNavigationText}
            </div>
          )}
        </section>
      ) : null}

      <section className="space-y-4 px-1">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">这一刻的感想</h2>
          </div>
        </div>

        {vm.moments.length > 0 ? (
          <ul className="space-y-1 text-base text-slate-200/95">
            {vm.moments.map((moment) => (
              <DetailMomentCard key={moment.id} module={vm.module} itemId={vm.id} moment={moment} />
            ))}
          </ul>
        ) : (
          <p className="text-sm leading-7 text-slate-400">
            还没有私人感想。首屏的“私人感想”入口可以随手记一句，也可以附上相册素材或本地图片。
          </p>
        )}
      </section>
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <p className="text-xs uppercase tracking-[0.14em] text-slate-500">{label}</p>
      <p className="text-sm font-medium text-slate-100">{value}</p>
    </div>
  );
}
