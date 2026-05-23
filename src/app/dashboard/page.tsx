import Link from "next/link";
import { DashboardHero } from "@/components/dashboard/DashboardHero";
import { StatCard } from "@/components/dashboard/StatCard";
import { getDashboardVm } from "@/modules/dashboard/services/dashboard-service";

export default async function DashboardPage() {
  const vm = await getDashboardVm("test_user_a");

  return (
    <div className="space-y-6">
      <DashboardHero />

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
