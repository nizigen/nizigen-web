import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { HeroCarousel } from "@/components/dashboard/HeroCarousel";
import { getDashboardVm } from "@/modules/dashboard/services/dashboard-service";

export default async function DashboardPage() {
  const vm = await getDashboardVm("test_user_a");

  return (
    <div className="space-y-6">
      <PageHeader title="今天看什么" subtitle="从最近在看、收藏快照和今天更新里继续往前走。" />

      <section className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <div className="surface-base rounded-card p-5 md:p-7">
          <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">继续今天的记录</p>
          <h2 className="mt-2 text-3xl font-bold leading-tight tracking-tight md:text-4xl">
            从最近在看的内容、
            <span className="text-gradient"> 今日更新和收藏快照</span>
            继续往下走
          </h2>
          <p className="mt-3 max-w-xl text-sm text-slate-600">
            这里不是宣传页，而是你每天打开后最先看到的入口。先看今天有什么更新，再决定是继续看、去发现，还是顺手发一条动态。
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/discover/anime" className="focus-ring btn-primary px-4 py-2 text-xs">
              去找下一部想看的
            </Link>
            <Link href="/circle" className="focus-ring btn-secondary px-4 py-2 text-xs">
              发一条动态
            </Link>
            <Link href="/library" className="focus-ring btn-secondary px-4 py-2 text-xs">
              看看我的内容库
            </Link>
          </div>
        </div>
        <HeroCarousel items={vm.hero} />
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="本周观看时长" value={`${vm.stats.weeklyWatchDuration} min`} />
        <StatCard label="本月观看时长" value={`${vm.stats.monthlyWatchDuration} min`} />
        <StatCard label="本周集数" value={`${vm.stats.weeklyEpisodes}`} />
        <StatCard label="本月集数" value={`${vm.stats.monthlyEpisodes}`} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">最近常看的分类</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          {(Object.keys(vm.snapshots) as Array<keyof typeof vm.snapshots>).map((module) => (
            <article key={module} className="surface-base rounded-card p-3">
              <h3 className="text-sm font-semibold capitalize">{module}</h3>
              <ul className="mt-2 space-y-1 text-xs text-slate-600">
                {vm.snapshots[module].map((entry) => (
                  <li key={entry.id} className="truncate">
                    <Link className="focus-ring rounded transition hover:text-primary" href={`/detail/${module}/${entry.id}`}>
                      {entry.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">最近在看</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {vm.recentAnime.map((entry) => (
            <Link key={entry.id} href={`/detail/anime/${entry.id}`} className="surface-base focus-ring rounded-card p-3 transition hover:-translate-y-0.5">
              <p className="text-sm font-semibold">{entry.title}</p>
              <p className="mt-1 text-xs text-slate-600">{entry.progress}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">今天更新了什么</h2>
        <ul className="space-y-2">
          {vm.todayTimeline.map((entry) => (
            <li key={`${entry.time}-${entry.title}`} className="surface-base rounded-card p-3 text-sm">
              <span className="mr-3 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-xs font-semibold text-sky-200">{entry.time}</span>
              <span>{entry.title}</span>
              <span className="ml-2 text-slate-500">{entry.episode}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
