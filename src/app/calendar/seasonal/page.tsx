import Link from "next/link";

import { DiscoverResultCard } from "@/components/discover/DiscoverResultCard";
import { getSeasonalAnimeVm } from "@/modules/calendar/services/seasonal-anime-service";

type SearchParams = Promise<{
  status?: string;
}>;

export default async function SeasonalAnimePage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const vm = await getSeasonalAnimeVm();
  const activeSource = vm.sourceCandidates.find((source) => source.role === "active");

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <Link className="text-sm text-cyan-100/80 transition hover:text-cyan-50" href="/calendar">
            返回追番动态
          </Link>
          <h1 className="mt-3 text-2xl font-semibold leading-tight text-white md:text-3xl">发现当季新番</h1>
          <p className="mt-1 text-sm text-slate-400">本季放送表，点进作品详情再收藏。</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-slate-400">当前源</span>
          <a className="font-medium text-cyan-100 transition hover:text-cyan-50" href={activeSource?.href ?? "https://bgmlist.com/"} target="_blank" rel="noreferrer">
            {activeSource?.label ?? "bgmlist"}
          </a>
          <Link className="focus-ring rounded-full border border-cyan-200/18 bg-cyan-200/[0.08] px-4 py-2 text-cyan-100 transition hover:bg-cyan-200/[0.12]" href="/library/anime">
            查看动画记录
          </Link>
        </div>
      </section>

      {!vm.loaded ? (
        <section className="rounded-[16px] border border-dashed border-amber-300/25 bg-amber-300/[0.055] p-4 text-sm text-amber-100">
          <p>{vm.errorMessage}</p>
          <Link className="mt-3 inline-flex rounded-full bg-cyan-200 px-3 py-2 text-[#06121f] transition hover:bg-cyan-100" href="/discover/anime?source=bangumi">
            去 Bangumi 搜索
          </Link>
        </section>
      ) : null}

      {vm.items.length > 0 ? (
        <section>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {vm.items.map((item) => (
              <DiscoverResultCard
                key={item.sourceItemId}
                item={item}
                href={`/discover/anime/preview?source=bangumi&sourceItemId=${encodeURIComponent(item.sourceItemId)}`}
              />
            ))}
          </div>
        </section>
      ) : vm.loaded ? (
        <section className="rounded-[16px] border border-dashed border-cyan-200/18 bg-cyan-200/[0.035] p-4 text-sm text-cyan-50">
          <p>当前源没有返回当季番剧列表。</p>
          <Link className="mt-3 inline-flex rounded-full bg-cyan-200 px-3 py-2 text-[#06121f] transition hover:bg-cyan-100" href="/discover/anime?source=bangumi">
            去 Bangumi 搜索
          </Link>
        </section>
      ) : null}
    </div>
  );
}
