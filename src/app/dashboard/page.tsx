import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { getDashboardVm } from "@/modules/dashboard/services/dashboard-service";

export default function DashboardPage() {
  const vm = getDashboardVm("test_user_a");

  return (
    <div className="space-y-6">
      <PageHeader title="首页 Dashboard" subtitle="推荐、统计、快照、追番与今日更新" />

      <section className="surface-base overflow-hidden rounded-card">
        <div className="grid gap-0 lg:grid-cols-[1.15fr_1fr]">
          <div className="p-5 md:p-7">
            <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Curated by Nizigen</p>
            <h2 className="mt-2 text-3xl font-bold leading-tight tracking-tight md:text-4xl">
              为你的 ACGN 记录打造
              <span className="text-gradient"> 高密度可视化主页</span>
            </h2>
            <p className="mt-3 max-w-xl text-sm text-slate-600">
              把追番、进度、评分和时间线压缩成一屏可理解的信息。灵感来自高质量产品落地页，但严格保持你的 IA 与功能边界。
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/library" className="focus-ring btn-primary px-4 py-2 text-xs">
                进入内容库
              </Link>
              <Link href="/discover/anime" className="focus-ring btn-secondary px-4 py-2 text-xs">
                打开发现页
              </Link>
            </div>
          </div>
          <div className="grid gap-2 border-t border-white/10 p-2 lg:border-l lg:border-t-0">
            {vm.hero.map((item) => (
              <article key={item.id} className="surface-soft overflow-hidden rounded-2xl">
                <div className="aspect-[16/7] bg-slate-900/60">
                  {item.coverUrl ? <img src={item.coverUrl} alt={item.title} className="h-full w-full object-cover" /> : null}
                </div>
                <div className="p-2.5">
                  <h3 className="text-xs font-semibold">{item.title}</h3>
                </div>
              </article>
            ))}
          </div>
        </div>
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
        <h2 className="mb-3 text-lg font-semibold">最近追番</h2>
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
        <h2 className="mb-3 text-lg font-semibold">今日更新</h2>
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
