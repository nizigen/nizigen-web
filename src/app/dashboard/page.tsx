import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { getDashboardVm } from "@/modules/dashboard/services/dashboard-service";

export default function DashboardPage() {
  const vm = getDashboardVm("test_user_a");

  return (
    <div className="space-y-6">
      <PageHeader title="首页 Dashboard" subtitle="推荐、统计、快照、追番与今日更新" />

      <section className="grid gap-4 md:grid-cols-3">
        {vm.hero.map((item) => (
          <article key={item.id} className="overflow-hidden rounded-card border border-slate-200 bg-white">
            <div className="aspect-[16/9] bg-slate-100">
              {item.coverUrl ? <img src={item.coverUrl} alt={item.title} className="h-full w-full object-cover" /> : null}
            </div>
            <div className="p-3">
              <h3 className="text-sm font-semibold">{item.title}</h3>
            </div>
          </article>
        ))}
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="本周观看时长" value={`${vm.stats.weeklyWatchDuration} min`} />
        <StatCard label="本月观看时长" value={`${vm.stats.monthlyWatchDuration} min`} />
        <StatCard label="本周集数" value={`${vm.stats.weeklyEpisodes}`} />
        <StatCard label="本月集数" value={`${vm.stats.monthlyEpisodes}`} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">收藏快照</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          {(Object.keys(vm.snapshots) as Array<keyof typeof vm.snapshots>).map((module) => (
            <article key={module} className="rounded-card border border-slate-200 bg-white p-3">
              <h3 className="text-sm font-semibold capitalize">{module}</h3>
              <ul className="mt-2 space-y-1 text-xs text-slate-600">
                {vm.snapshots[module].map((entry) => (
                  <li key={entry.id} className="truncate">
                    <Link className="focus-ring rounded hover:text-primary" href={`/detail/${module}/${entry.id}`}>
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
        <h2 className="mb-3 text-lg font-semibold">最近追番</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {vm.recentAnime.map((entry) => (
            <Link key={entry.id} href={`/detail/anime/${entry.id}`} className="focus-ring rounded-card border border-slate-200 bg-white p-3 hover:shadow-card">
              <p className="text-sm font-semibold">{entry.title}</p>
              <p className="mt-1 text-xs text-slate-600">{entry.progress}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">今日更新</h2>
        <ul className="space-y-2">
          {vm.todayTimeline.map((entry) => (
            <li key={`${entry.time}-${entry.title}`} className="rounded-card border border-slate-200 bg-white p-3 text-sm">
              <span className="mr-3 font-medium">{entry.time}</span>
              <span>{entry.title}</span>
              <span className="ml-2 text-slate-500">{entry.episode}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
