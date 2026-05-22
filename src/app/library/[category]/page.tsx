import { notFound } from "next/navigation";
import Link from "next/link";
import { LibraryCard } from "@/components/library/LibraryCard";
import { ModuleType } from "@/domain/entities/common";
import { getCategoryCards, getRanking, LibraryCollectionState, LibrarySort } from "@/modules/library/services/library-service";

type SearchParams = Promise<{ sort?: string; state?: string; status?: string; tag?: string; minScore?: string; maxScore?: string }>;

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
  anime: "追更、补番、回刷，高优先级都放这里。",
  comic: "连载和单本都在，先看你最近最想翻的。",
  novel: "轻小说、长篇、视觉小说，继续上次那一段。",
  game: "在玩、想玩、打通关，一眼能看进度。",
  goods: "买过的、想入的、还没下手的周边。",
  circle: "这里不是内容库分类。"
};

const sortOptions: Array<{ value: LibrarySort; label: string }> = [
  { value: "recent_updated", label: "最近更新" },
  { value: "rating_desc", label: "高分优先" },
  { value: "title", label: "标题" }
];

const animeStateOptions: Array<{ value: LibraryCollectionState; label: string }> = [
  { value: "all", label: "全部" },
  { value: "continue", label: "继续看" },
  { value: "waiting", label: "待更新" },
  { value: "not_on_air", label: "未开播" },
  { value: "completed", label: "完结" },
  { value: "planned", label: "想看" },
  { value: "paused", label: "暂停" },
  { value: "dropped", label: "弃追" }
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

function parseCollectionState(state?: string): LibraryCollectionState {
  const allowed = new Set(["all", "not_on_air", "continue", "waiting", "completed", "paused", "dropped", "planned"]);
  return allowed.has(state ?? "") ? (state as LibraryCollectionState) : "all";
}

function buildLibraryHref(input: {
  sort: LibrarySort;
  state?: LibraryCollectionState;
  tag?: string;
  minScore?: string;
  maxScore?: string;
}): string {
  const params = new URLSearchParams();
  if (input.sort !== "recent_updated") params.set("sort", input.sort);
  if (input.state && input.state !== "all") params.set("state", input.state);
  if (input.tag) params.set("tag", input.tag);
  if (input.minScore) params.set("minScore", input.minScore);
  if (input.maxScore) params.set("maxScore", input.maxScore);
  const query = params.toString();
  return query ? `?${query}` : "?";
}

function formatAiringTime(occurAt?: string): string | null {
  if (!occurAt) return null;
  const date = new Date(occurAt);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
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
  const state = parseCollectionState(query.state ?? query.status);
  const categoryLabel = moduleLabels[module] ?? category;
  const stateOptions = module === "anime" ? animeStateOptions : genericStateOptions;

  const cards = await getCategoryCards("test_user_a", module, sort, {
    collectionState: state,
    tag: query.tag,
    minScore: query.minScore ? Number(query.minScore) : undefined,
    maxScore: query.maxScore ? Number(query.maxScore) : undefined
  });

  const allCards = await getCategoryCards("test_user_a", module, "recent_updated", {});
  const ranking = await getRanking("test_user_a", module);
  const hasFilters = state !== "all" || Boolean(query.tag || query.minScore || query.maxScore);
  const topCard = cards[0] ?? allCards[0];
  const nextAiring = topCard?.nextAiringEpisode ? formatAiringTime(topCard.nextAiringEpisode.occurAt) : null;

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
                <p className="text-2xl font-bold">{cards.length}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {stateOptions.map((option) => (
                <Link
                  key={option.value}
                  href={buildLibraryHref({ sort, state: option.value, tag: query.tag, minScore: query.minScore, maxScore: query.maxScore })}
                  className={`focus-ring rounded-full px-3 py-1.5 text-sm transition ${
                    state === option.value ? "bg-sky-400 text-slate-950" : "bg-white/[0.06] text-slate-300 hover:bg-white/[0.1]"
                  }`}
                >
                  {option.label}
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-white/8 pt-4">
              <span className="text-xs text-slate-500">排序</span>
              {sortOptions.map((option) => (
                <Link
                  key={option.value}
                  href={buildLibraryHref({ sort: option.value, state, tag: query.tag, minScore: query.minScore, maxScore: query.maxScore })}
                  className={`focus-ring rounded-full px-3 py-1 text-xs transition ${
                    sort === option.value ? "bg-white text-slate-950" : "bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]"
                  }`}
                >
                  {option.label}
                </Link>
              ))}
              <span className="h-4 w-px bg-white/10" />
              <Link
                href={buildLibraryHref({ sort, state, minScore: query.minScore === "8" ? undefined : "8" })}
                className={`focus-ring rounded-full px-3 py-1 text-xs transition ${query.minScore === "8" ? "bg-amber-300 text-slate-950" : "bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]"}`}
              >
                8 分以上
              </Link>
              {hasFilters ? (
                <Link href={buildLibraryHref({ sort })} className="focus-ring rounded-full px-3 py-1 text-xs text-slate-400 hover:bg-white/[0.06]">
                  清空筛选
                </Link>
              ) : null}
            </div>
          </div>

          <div className="relative hidden min-h-full overflow-hidden bg-[#0e1728] lg:block">
            {topCard?.coverUrl ? (
              <img src={topCard.coverUrl} alt={topCard.title} className="absolute inset-0 h-full w-full object-cover opacity-60" />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-[#09101d] via-[#09101d]/65 to-[#09101d]/20" />
            <div className="relative flex h-full flex-col justify-end p-5">
              <p className="text-xs uppercase tracking-[0.16em] text-sky-200/80">Shelf Focus</p>
              <p className="mt-2 line-clamp-2 text-lg font-semibold text-white">{topCard?.title ?? "还没有内容"}</p>
              {nextAiring ? <p className="mt-2 text-xs text-sky-100">下一次更新 {nextAiring}</p> : null}
            </div>
          </div>
        </div>
      </section>

      {cards.length > 0 ? (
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

      {ranking.top10.length > 0 || ranking.bottom10.length > 0 ? (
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
