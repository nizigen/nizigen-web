import Link from "next/link";
import { DetailMomentComposer } from "@/components/detail/DetailMomentComposer";
import { DetailMomentCard } from "@/components/detail/DetailMomentCard";
import { DetailProgressEditor } from "@/components/detail/DetailProgressEditor";
import { DetailRatingEditor } from "@/components/detail/DetailRatingEditor";
import { buildImageProxyUrl } from "@/lib/image/proxy";
import type { AlbumDetailVm } from "@/modules/album/services/album-service";
import { DetailVm } from "@/modules/detail/shared/services/detail-service";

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

export function DetailSharedFrame({ vm, albumPreview }: { vm: DetailVm; albumPreview?: AlbumDetailVm }) {
  const animeDetail = vm.animeDetail ?? null;
  const subjectInfo = animeDetail?.subject;
  const progressInfo = animeDetail?.progressState;
  const airingInfo = animeDetail?.airing;
  const episodeList = animeDetail?.episodeList.items ?? vm.episodes ?? [];
  const characterList = animeDetail?.characters ?? vm.characters ?? [];
  const relationList = animeDetail?.relations ?? vm.relations ?? [];
  const isBangumiSource = vm.source === "bangumi" || subjectInfo?.source === "bangumi";
  const showCharacterSection = isBangumiSource || characterList.length > 0;
  const moduleLabel = moduleLabels[vm.module] ?? vm.module;
  const progressUnit = moduleProgressUnit[vm.module] ?? "项";
  const scoreText = typeof vm.score === "number" ? vm.score.toFixed(1) : "--";
  const statusText = statusLabels[vm.status] ?? vm.status;
  const collectionStateText = progressInfo?.state?.label ?? (vm.collectionState ? collectionStateLabels[vm.collectionState.key] ?? vm.collectionState.label : null);
  const airingText = formatNextAiring(airingInfo?.nextEpisode ?? vm.nextAiringEpisode);
  const summaryText = subjectInfo?.summary ?? vm.summary ?? null;
  const { current: watched, total } = parseProgress(vm.progressSummary);
  const totalCount = total > 0 ? total : animeDetail?.episodeList.total ?? vm.totalEpisodes ?? 0;
  const nextChapterPage = vm.module === "comic" ? Math.ceil(episodeList.length / 500) + 1 : 1;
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
                  <span className="rounded-full bg-sky-400 px-3 py-1 text-sm font-semibold text-slate-950">{moduleLabel}</span>
                  {vm.favorite ? <span className="rounded-full bg-white/10 px-3 py-1 text-sm text-white">已收藏</span> : null}
                  {subjectInfo?.source ?? vm.source ? <span className="rounded-full bg-white/6 px-3 py-1 text-sm text-slate-300">{subjectInfo?.source ?? vm.source}</span> : null}
                </div>

                <div className="grid grid-cols-2 gap-x-5 gap-y-3 text-sm">
                  <MetaRow label="当前状态" value={statusText} />
                  <MetaRow label="收藏语义" value={collectionStateText ?? statusText} />
                  <MetaRow label={`看到第几${progressUnit}`} value={watched > 0 ? `第 ${watched} ${progressUnit}` : "还没开始"} />
                  <MetaRow label="我的评分" value={typeof vm.score === "number" ? `${scoreText} / 10` : "还没打分"} />
                  <MetaRow label="总进度" value={progressInfo?.total ? `${progressInfo.current}/${progressInfo.total}` : total > 0 ? `${watched}/${total}` : "总数未知"} />
                </div>

                {vm.favorite ? (
                  <Link
                    href={`/detail/${vm.module}/${vm.id}?action=set-favorite-false`}
                    className="focus-ring inline-flex w-full items-center justify-center rounded-full bg-white/[0.06] px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.1]"
                  >
                    取消收藏
                  </Link>
                ) : null}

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
                    <span className="text-4xl font-semibold text-amber-300">{scoreText}</span>
                  </div>
                  <DetailRatingEditor module={vm.module} id={vm.id} score={vm.score} expectedUpdatedAt={vm.ratingUpdatedAt} />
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

      <section className="rounded-[30px] bg-[#0b1120]/92 p-5" aria-label="关联素材">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">关联素材</h2>
            <p className="mt-1 text-sm leading-6 text-slate-400">
              来自这部作品的感想截图和相册引用会汇总到系统相册；这里不生成素材，只展示已同步的引用。
            </p>
          </div>
          <Link
            href={`/album/system/${vm.module}/${vm.id}`}
            className="focus-ring inline-flex min-h-9 items-center rounded-full border border-white/10 bg-white/[0.05] px-3 text-sm font-semibold text-slate-100 transition hover:bg-white/[0.1]"
          >
            查看系统相册
          </Link>
        </div>

        {albumPreview && albumPreview.items.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {albumPreview.items.slice(0, 4).map((asset) => (
              <Link
                key={asset.id}
                href={`/album/system/${vm.module}/${vm.id}`}
                className="focus-ring group overflow-hidden rounded-[14px] bg-white/[0.03]"
                aria-label={`查看素材 ${asset.title}`}
              >
                {asset.url ? (
                  <img
                    src={asset.url}
                    alt={asset.title}
                    className="aspect-[4/3] w-full object-cover transition duration-200 group-hover:scale-[1.03]"
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="aspect-[4/3] w-full bg-white/[0.04]" />
                )}
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm leading-7 text-slate-400">还没有同步到这部作品的素材。添加带图感想后，会自动出现在这里和系统相册里。</p>
        )}

        {albumPreview ? (
          <p className="mt-3 text-xs text-slate-500">
            当前系统相册 {albumPreview.meta.total} 项{albumPreview.dateRangeLabel ? ` · ${albumPreview.dateRangeLabel}` : ""}
          </p>
        ) : null}
      </section>

      {(vm.module === "anime" || vm.module === "comic" || vm.module === "novel") ? (
        <section id="record-progress" className="scroll-mt-6 rounded-[30px] bg-[#0b1120]/92 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">{navigationTitle}</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-400">{animeDetail?.episodeList.total ?? vm.totalEpisodes ? `共 ${animeDetail?.episodeList.total ?? vm.totalEpisodes} ${progressUnit}` : "暂无总数"}</span>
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
          {episodeList.length > 0 ? (
            <div className="mt-4 max-h-[420px] overflow-y-auto pr-2 [scrollbar-color:rgba(210,214,224,0.44)_rgba(255,255,255,0.08)] [scrollbar-width:thin]">
              <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-4">
                {episodeList.map((row) => {
                  const seen = row.sort <= watched;
                  return (
                    <Link
                      key={row.id}
                      href={`/detail/${vm.module}/${vm.id}?action=update-progress&target=${row.sort}`}
                      className={`focus-ring min-h-16 rounded-2xl px-3 py-3 text-left text-sm transition ${
                        seen ? "bg-sky-400 text-slate-950" : "bg-white/[0.03] text-slate-200 hover:bg-white/[0.08]"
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

      {showCharacterSection ? (
        <section className="rounded-[30px] bg-[#0b1120]/92 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">角色介绍</h2>
            </div>
            {isBangumiSource ? (
              <a
                href={`https://bgm.tv/subject/${vm.id}/characters`}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-rose-300 hover:text-rose-200"
              >
                更多角色
              </a>
            ) : null}
          </div>
          {characterList.length > 0 ? (
            <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {characterList.map((ch) => (
                <li key={ch.id} className="overflow-hidden rounded-[26px] bg-white/[0.03]">
                  {ch.avatarUrl ? (
                    <div className="aspect-[16/9] w-full overflow-hidden bg-slate-900">
                      <img
                        src={buildImageProxyUrl(ch.avatarUrl) ?? ch.avatarUrl}
                        alt={ch.name}
                        className="h-full w-full object-cover object-top"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  ) : (
                    <div className="aspect-[16/9] w-full bg-gradient-to-br from-white/10 to-white/4" />
                  )}
                  <div className="space-y-1 p-3">
                    <p className="text-base font-semibold text-slate-100">{ch.name}</p>
                    <p className="text-sm text-slate-400">
                      {ch.role}
                      {ch.cv ? ` · CV ${ch.cv}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : isBangumiSource ? (
            <p className="mt-3 text-sm text-slate-400">主要角色会在 Bangumi 拉到数据后出现在这里。</p>
          ) : null}
        </section>
      ) : null}

      {relationList.length > 0 ? (
        <section className="rounded-[30px] bg-[#0b1120]/92 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">相关条目</h2>
            </div>
          </div>
          <div className="mt-4 space-y-4">
            {relationList.map((group) => (
              <div key={group.relation} className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{group.relation}</p>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                  {group.items.map((item) => (
                    <div key={item.id} className="overflow-hidden rounded-[24px] bg-white/[0.03]">
                      <div className="aspect-[3/4] bg-slate-900">
                        {item.coverUrl ? (
                          <img
                            src={buildImageProxyUrl(item.coverUrl) ?? item.coverUrl}
                            alt={item.title}
                            className="h-full w-full object-cover"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : null}
                      </div>
                      <div className="space-y-1 p-3">
                        <p className="line-clamp-2 text-sm font-semibold text-slate-100">{item.title}</p>
                        {item.subtitle ? <p className="line-clamp-1 text-[11px] text-slate-400">{item.subtitle}</p> : null}
                        {item.releaseDate ? <p className="text-[11px] text-slate-500">{item.releaseDate}</p> : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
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
