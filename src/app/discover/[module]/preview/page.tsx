import Link from "next/link";
import { notFound } from "next/navigation";
import { DiscoverResultCard } from "@/components/discover/DiscoverResultCard";
import { ModuleType } from "@/domain/entities/common";
import { buildImageProxyUrl } from "@/lib/image/proxy";
import { DiscoverBangumiSort, DiscoverFilters } from "@/modules/discover/core/types";
import {
  buildDiscoverPreviewHref,
  getDiscoverPreviewVm,
  runDiscoverPreviewFavoriteAction
} from "@/modules/discover/services/discover-service";

type DiscoverModule = Extract<ModuleType, "anime" | "comic" | "novel" | "game" | "goods">;

const modules: DiscoverModule[] = ["anime", "comic", "novel", "game", "goods"];

type SearchParams = Promise<{
  source?: string;
  q?: string;
  sourceItemId?: string;
  action?: string;
  tag?: string;
  year?: string;
  form?: string;
  sort?: DiscoverBangumiSort;
}>;

function getInfoRows(item: NonNullable<Awaited<ReturnType<typeof getDiscoverPreviewVm>>>["item"], module: DiscoverModule): Array<{ label: string; value: string }> {
  const rows: Array<{ label: string; value: string }> = [];
  if (item.subtitle?.trim()) {
    rows.push({ label: "别名", value: item.subtitle.trim() });
  }
  if (item.releaseDate) {
    rows.push({ label: module === "comic" ? "出版开始" : "放送开始", value: item.releaseDate });
  }
  const platform = typeof item.meta.platform === "string" ? item.meta.platform : null;
  const format = typeof item.meta.format === "string" ? item.meta.format : null;
  const form = platform || format;
  if (form) {
    rows.push({ label: "形式", value: form });
  }
  const status = typeof item.meta.status === "string" ? item.meta.status : null;
  if (status) {
    rows.push({ label: "状态", value: status });
  }
  if (typeof item.meta.rank === "number") {
    rows.push({ label: "排名", value: `#${item.meta.rank}` });
  }
  if (item.tags.length > 0) {
    rows.push({ label: "标签", value: item.tags.slice(0, 8).join(" / ") });
  }
  if (module === "game") {
    const platforms = Array.isArray(item.meta.platforms)
      ? item.meta.platforms.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
      : [];
    const developers = Array.isArray(item.meta.developers)
      ? item.meta.developers.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
      : [];
    const publishers = Array.isArray(item.meta.publishers)
      ? item.meta.publishers.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
      : [];
    const playModes = Array.isArray(item.meta.playModes)
      ? item.meta.playModes.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
      : [];

    if (platforms.length > 0) {
      rows.push({ label: "平台", value: platforms.join(" / ") });
    }
    if (developers.length > 0) {
      rows.push({ label: "开发", value: developers.join(" / ") });
    }
    if (publishers.length > 0) {
      rows.push({ label: "发行", value: publishers.join(" / ") });
    }
    if (playModes.length > 0) {
      rows.push({ label: "游玩", value: playModes.join(" / ") });
    }
  }
  return rows;
}

export default async function DiscoverPreviewPage({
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
  const favoriteResult =
    query.action === "favorite"
      ? await runDiscoverPreviewFavoriteAction(activeModule, query.sourceItemId, query.source, query.q, filters)
      : null;

  const vm = await getDiscoverPreviewVm(activeModule, query.sourceItemId, query.source, query.q, filters);
  if (!vm) {
    notFound();
  }

  const item = vm.item;
  const coverUrl = buildImageProxyUrl(item.coverUrl) ?? item.coverUrl;
  const infoRows = getInfoRows(item, activeModule);
  const favoriteMessage = favoriteResult?.message ?? null;
  const isFavorited = vm.favorite || favoriteMessage === "已加入收藏。" || favoriteMessage === "已在收藏中。";

  return (
    <div className="space-y-6 pb-8">
      <div className="flex items-center justify-between">
        <Link
          href={vm.backHref}
          className="focus-ring inline-flex h-11 items-center justify-center rounded-full border border-white/12 bg-white/[0.05] px-5 text-sm font-medium text-slate-100 transition hover:bg-white/[0.1]"
        >
          返回
        </Link>
        <span className="text-sm text-slate-400">{`来源：${item.source}`}</span>
      </div>

      {favoriteMessage ? (
        <p className="rounded-2xl border border-emerald-200/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">{favoriteMessage}</p>
      ) : null}

      <section className="overflow-hidden rounded-[34px] bg-[#09101d]/96 shadow-[0_24px_90px_-48px_rgba(15,23,42,0.95)]">
        <div className="grid gap-0 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
        <div className="bg-[#0e1728] p-5 sm:p-6">
          <div className="overflow-hidden rounded-[28px] bg-white/5 shadow-[0_24px_80px_rgba(0,0,0,0.35)]">
          {coverUrl ? <img src={coverUrl} alt={item.title} className="h-full w-full object-cover" /> : null}
        </div>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-semibold tracking-tight text-white md:text-5xl">{item.title}</h1>
              <span className="rounded-full bg-sky-400 px-3 py-1 text-sm font-semibold text-slate-950">
                {typeof item.meta.platform === "string" ? item.meta.platform : typeof item.meta.format === "string" ? item.meta.format : item.source}
              </span>
            </div>

            {typeof item.score === "number" ? (
              <div className="flex items-center gap-3 text-slate-200">
                <span className="text-base text-slate-300">来源评分</span>
                <span className="text-3xl font-semibold text-amber-300">{item.score.toFixed(1)}</span>
              </div>
            ) : null}
          </div>

          <div className="overflow-hidden rounded-[28px] bg-[#0b1120]/72">
            <dl className="divide-y divide-white/8">
              {infoRows.map((row) => (
                <div key={row.label} className="grid gap-3 px-5 py-3 md:grid-cols-[96px_minmax(0,1fr)] md:items-start">
                  <dt className="text-sm font-medium text-slate-400">{row.label}</dt>
                  <dd className="text-sm leading-7 text-slate-100">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`${buildDiscoverPreviewHref(vm.module, vm.source, item.sourceItemId, vm.keyword, vm.filters)}&action=favorite`}
              className={`inline-flex h-12 items-center justify-center rounded-full px-6 text-sm font-semibold transition ${
                isFavorited
                  ? "border border-white/14 bg-white/[0.08] text-slate-200"
                  : "bg-sky-400 text-slate-950 shadow-[0_12px_30px_rgba(56,189,248,0.25)] hover:bg-sky-300"
              }`}
            >
              {isFavorited ? "已收藏" : "收藏"}
            </Link>
            <Link
              href={vm.backHref}
              className="inline-flex h-12 items-center justify-center px-2 text-sm font-medium text-slate-300 transition hover:text-white"
            >
              再看看别的
            </Link>
          </div>
        </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="border-b border-white/10 pb-3 text-2xl font-semibold tracking-tight text-white">简介</div>
        <div className="rounded-[28px] bg-[#0b1120]/72 px-6 py-5 text-[15px] leading-8 text-slate-200">
          {item.summary?.trim() ? item.summary : "暂无简介。"}
        </div>
      </section>

      <section className="space-y-5">
        <div className="border-b border-white/10 pb-3 text-2xl font-semibold tracking-tight text-white">如果你对这部感兴趣</div>

        {vm.relatedItems.length === 0 ? (
          <div className="rounded-[28px] bg-[#0b1120]/72 px-4 py-5 text-sm text-slate-300">这一页暂时没有更多可继续比较的作品。</div>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
            {vm.relatedItems.map((related) => (
              <DiscoverResultCard
                key={related.sourceItemId}
                item={related}
                href={buildDiscoverPreviewHref(vm.module, vm.source, related.sourceItemId, vm.keyword, vm.filters)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
