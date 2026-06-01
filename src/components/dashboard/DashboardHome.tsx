import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { buildNextWatchCandidates } from "@/modules/dashboard/services/dashboard-next-watch";
import { buildAnnualAcgnReport, buildMonthlyAcgnReport } from "@/modules/dashboard/services/dashboard-report";
import { dashboardModules, type DashboardVm } from "@/modules/dashboard/services/dashboard-service";

type Props = {
  vm: DashboardVm;
};

type ContinueEntry = DashboardVm["recentAnime"][number];

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 7.8v4.7l3.2 1.9" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <rect x="4.5" y="5.5" width="15" height="14" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 4v3M16 4v3M5 10h14" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function LibraryIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path d="M6 5.5h8.5A3.5 3.5 0 0 1 18 9v9.5H9.5A3.5 3.5 0 0 0 6 22V5.5Z" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
      <path d="M6 5.5A3.5 3.5 0 0 1 9.5 2H18v16.5" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" opacity=".55" />
    </svg>
  );
}

function NoteIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path d="M6.5 4.8h8.7l2.3 2.3v12.1H6.5V4.8Z" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
      <path d="M14.8 4.9v2.7h2.7M8.8 11h6.4M8.8 14.4h5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.55" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <circle cx="10.5" cy="10.5" r="5.8" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="m15 15 4 4" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path d="M12 3.8 13.7 9l5.2 1.7-5.2 1.7L12 17.6l-1.7-5.2-5.2-1.7L10.3 9 12 3.8Z" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
      <path d="m18.4 15.6.6 1.7 1.6.5-1.6.6-.6 1.8-.6-1.8-1.7-.6 1.7-.5.6-1.7Z" fill="currentColor" />
    </svg>
  );
}

function ModuleIcon({ label }: { label: string }) {
  return <span className="text-sm font-semibold">{label.slice(0, 1)}</span>;
}

function formatMinutes(minutes: number) {
  const safe = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safe / 60);
  const rest = safe % 60;
  if (hours <= 0) return `${rest}m`;
  if (rest === 0) return `${hours}h`;
  return `${hours}h ${rest}m`;
}

function progressPercent(entry: { progress: string }) {
  const match = entry.progress.match(/(\d+)(?:\/(\d+))?/);
  if (!match) return 8;
  const current = Number(match[1]);
  const total = Number(match[2]);
  if (!Number.isFinite(current) || current <= 0) return 8;
  if (!Number.isFinite(total) || total <= 0) return Math.min(100, current * 8);
  return Math.min(100, Math.max(8, Math.round((current / total) * 100)));
}

function coverStyle(coverUrl?: string): CSSProperties | undefined {
  if (!coverUrl) return undefined;
  if (coverUrl.includes("placehold") || coverUrl.includes("placeholder")) return undefined;
  return {
    backgroundImage: `url("${coverUrl}")`
  };
}

function CoverTile({ title, coverUrl, className = "" }: { title: string; coverUrl?: string; className?: string }) {
  return (
    <div
      className={`grid place-items-center overflow-hidden bg-[linear-gradient(135deg,rgba(142,161,255,0.34),rgba(117,216,255,0.16))] bg-cover bg-center text-lg font-semibold text-white/70 ${className}`}
      style={coverStyle(coverUrl)}
      aria-label={title}
    >
      <span className="rounded-full bg-black/28 px-3 py-1 text-sm backdrop-blur-sm">{title.slice(0, 1)}</span>
    </div>
  );
}

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-[22px] border border-white/[0.07] bg-[#0b101a]/74 p-4 ${className}`}>{children}</section>;
}

function ActionLink({ href, icon, label, meta }: { href: string; icon: ReactNode; label: string; meta: string }) {
  return (
    <Link
      href={href}
      className="focus-ring grid min-h-[92px] grid-cols-[38px_minmax(0,1fr)] items-center gap-3 rounded-[18px] border border-white/[0.07] bg-white/[0.035] p-3 transition hover:border-sky-200/25 hover:bg-white/[0.07]"
    >
      <span className="grid h-9 w-9 place-items-center rounded-full bg-sky-300/10 text-sky-100">{icon}</span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-slate-100">{label}</span>
        <span className="mt-1 block text-xs leading-5 text-slate-400">{meta}</span>
      </span>
    </Link>
  );
}

function StatPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[16px] border border-white/[0.07] bg-white/[0.035] px-4 py-3">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-semibold leading-none text-slate-50">{value}</p>
    </div>
  );
}

function ContinueHero({ entry }: { entry?: ContinueEntry }) {
  if (!entry) {
    return (
      <Panel className="grid min-h-[260px] place-items-center text-center">
        <div className="max-w-md">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-300">Start today</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[0] text-white sm:text-4xl">先收进第一部作品</h1>
          <p className="mt-3 text-sm leading-7 text-slate-400">从发现页导入想看、在看或刚看完的作品，首页就会变成你的每日继续入口。</p>
          <Link href="/discover/anime" className="btn-primary mt-5 inline-flex h-11 items-center justify-center px-5 text-sm">
            去发现作品
          </Link>
        </div>
      </Panel>
    );
  }

  const percent = progressPercent(entry);

  return (
    <section className="relative min-h-[310px] overflow-hidden rounded-[26px] border border-white/[0.08] bg-[#080d17] shadow-[0_24px_80px_-48px_rgba(15,23,42,0.95)]">
      <div className="absolute inset-0 bg-cover bg-center opacity-42" style={coverStyle(entry.coverUrl)} />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,13,23,0.94)_0%,rgba(8,13,23,0.74)_44%,rgba(8,13,23,0.35)_100%)]" />
      <div className="relative z-10 flex min-h-[310px] flex-col justify-between p-5 sm:p-7">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-300">Today</p>
          <h1 className="mt-3 max-w-2xl text-3xl font-semibold tracking-[0] text-white sm:text-5xl">今天继续哪一部？</h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300">先把最近在看的进度往前推一点。记录越轻，Nizigen 才越像每天会打开的空间。</p>
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-end">
          <Link href={`/detail/anime/${entry.id}`} className="focus-ring group grid grid-cols-[72px_minmax(0,1fr)] gap-4 rounded-[20px] border border-white/[0.09] bg-black/24 p-3 transition hover:border-sky-200/30 hover:bg-black/34">
            <CoverTile title={entry.title} coverUrl={entry.coverUrl} className="aspect-[3/4] rounded-[14px] transition duration-300 group-hover:scale-[1.04]" />
            <div className="min-w-0 py-1">
              <p className="truncate text-lg font-semibold text-white">{entry.title}</p>
              <p className="mt-1 text-sm text-slate-400">{entry.progress}</p>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/[0.09]">
                <div className="h-full rounded-full bg-[linear-gradient(90deg,#8ea1ff,#75d8ff)]" style={{ width: `${percent}%` }} />
              </div>
            </div>
          </Link>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
            <StatPill label="今日任务" value="继续" />
            <StatPill label="当前进度" value={`${percent}%`} />
          </div>
        </div>
      </div>
    </section>
  );
}

function ContinueList({ items }: { items: DashboardVm["recentAnime"] }) {
  return (
    <Panel>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-100">继续看</h2>
        <Link href="/library/anime" className="text-xs text-sky-200 hover:text-sky-100">
          动画库
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {items.length > 0 ? (
          items.slice(0, 4).map((entry) => {
            const percent = progressPercent(entry);
            return (
              <Link key={entry.id} href={`/detail/anime/${entry.id}`} className="focus-ring grid grid-cols-[54px_minmax(0,1fr)] gap-3 rounded-[16px] bg-white/[0.035] p-2.5 transition hover:bg-white/[0.07]">
                <CoverTile title={entry.title} coverUrl={entry.coverUrl} className="aspect-[3/4] rounded-[12px] text-sm" />
                <div className="min-w-0 py-1">
                  <p className="truncate text-sm font-semibold text-slate-100">{entry.title}</p>
                  <p className="mt-1 text-xs text-slate-500">{entry.progress}</p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                    <div className="h-full rounded-full bg-sky-200/70" style={{ width: `${percent}%` }} />
                  </div>
                </div>
              </Link>
            );
          })
        ) : (
          <div className="rounded-[16px] bg-white/[0.03] p-5 text-sm text-slate-500">还没有正在看的动画。</div>
        )}
      </div>
    </Panel>
  );
}

function TodayUpdates({ items }: { items: DashboardVm["todayTimeline"] }) {
  return (
    <Panel>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-100">今日更新</h2>
        <Link href="/calendar" className="text-xs text-sky-200 hover:text-sky-100">
          追更中心
        </Link>
      </div>
      <div className="space-y-2">
        {items.length > 0 ? (
          items.slice(0, 5).map((entry) => (
            <Link key={`${entry.time}-${entry.title}`} href="/calendar" className="focus-ring grid grid-cols-[52px_minmax(0,1fr)] gap-3 rounded-[14px] bg-white/[0.035] p-3 transition hover:bg-white/[0.07]">
              <span className="text-xs font-semibold text-sky-200">{entry.time}</span>
              <span className="min-w-0">
                <span className="block truncate text-sm text-slate-100">{entry.title}</span>
                <span className="block text-xs text-slate-500">{entry.episode}</span>
              </span>
            </Link>
          ))
        ) : (
          <div className="rounded-[16px] bg-white/[0.03] p-5 text-sm leading-6 text-slate-500">
            今天还没有更新。去发现页收进正在追的作品后，这里会变成你的每日提醒。
          </div>
        )}
      </div>
    </Panel>
  );
}

function ThoughtPrompt({ firstEntry }: { firstEntry?: ContinueEntry }) {
  const href = firstEntry ? `/detail/anime/${firstEntry.id}` : "/discover/anime";
  const title = firstEntry ? `给「${firstEntry.title}」记一句` : "先导入一部作品";

  return (
    <Panel>
      <div className="mb-3 flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-white/[0.055] text-sky-100">
          <NoteIcon />
        </span>
        <h2 className="text-base font-semibold text-slate-100">最近感想</h2>
      </div>
      <p className="text-sm leading-7 text-slate-400">感想是 Nizigen 和纯收藏站最大的差异。今天不用写长评，留一句就够。</p>
      <Link href={href} className="btn-secondary mt-4 inline-flex h-10 items-center justify-center px-4 text-sm">
        {title}
      </Link>
    </Panel>
  );
}

function QuickActions({ firstEntry }: { firstEntry?: ContinueEntry }) {
  return (
    <section className="grid gap-3 md:grid-cols-3">
      <ActionLink href={firstEntry ? `/detail/anime/${firstEntry.id}` : "/discover/anime"} icon={<ClockIcon />} label="继续记录" meta="更新进度、评分或感想" />
      <ActionLink href="/calendar" icon={<CalendarIcon />} label="看今日更新" meta="查看本周追更和未读更新" />
      <ActionLink href="/discover/anime" icon={<SearchIcon />} label="发现新作品" meta="从可靠来源收进内容库" />
    </section>
  );
}

function NextWatchCandidates({ vm }: { vm: DashboardVm }) {
  const candidates = buildNextWatchCandidates({
    recentAnime: vm.recentAnime,
    todayTimeline: vm.todayTimeline
  });

  return (
    <Panel>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-100">下一步观看候选</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">只根据今日更新和最近在看生成，不是 AI 推荐或猜你喜欢。</p>
        </div>
        <Link href="/calendar" className="text-xs text-sky-200 hover:text-sky-100">
          查看追更
        </Link>
      </div>
      {candidates.length > 0 ? (
        <div className="grid gap-3 lg:grid-cols-3">
          {candidates.map((candidate) => (
            <Link key={`${candidate.evidence}-${candidate.title}`} href={candidate.href} className="focus-ring grid min-h-[116px] grid-cols-[52px_minmax(0,1fr)] gap-3 rounded-[16px] border border-white/[0.07] bg-white/[0.035] p-3 transition hover:border-sky-200/25 hover:bg-white/[0.07]">
              <CoverTile title={candidate.title} coverUrl={candidate.coverUrl} className="aspect-[3/4] rounded-[12px] text-sm" />
              <span className="min-w-0">
                <span className="inline-flex rounded-full bg-sky-300/10 px-2 py-0.5 text-[11px] font-semibold text-sky-100">{candidate.evidence}</span>
                <span className="mt-2 block truncate text-sm font-semibold text-slate-100">{candidate.title}</span>
                <span className="mt-1 block text-xs leading-5 text-slate-500">{candidate.reason}</span>
                <span className="mt-2 block text-xs font-semibold text-sky-200">{candidate.actionLabel}</span>
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-[16px] bg-white/[0.03] p-5 text-sm leading-6 text-slate-500">
          还没有可判断的下一步。导入正在看的作品或同步追更日历后，这里会出现基于真实记录的候选。
        </div>
      )}
    </Panel>
  );
}

function ModuleGrid({ snapshots }: { snapshots: DashboardVm["snapshots"] }) {
  return (
    <Panel>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-100">收藏分区</h2>
        <Link href="/library" className="text-xs text-sky-200 hover:text-sky-100">
          内容库
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {dashboardModules.map((module) => {
          const count = snapshots[module.key]?.length ?? 0;
          return (
            <Link key={module.key} href={`/library/${module.key}`} className="focus-ring rounded-[16px] border border-white/[0.06] bg-white/[0.03] p-3 transition hover:bg-white/[0.07]">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-white/[0.06] text-sky-100">
                <ModuleIcon label={module.label} />
              </span>
              <span className="mt-3 block text-sm font-semibold text-slate-100">{module.label}</span>
              <span className="mt-1 block text-xs text-slate-500">{count > 0 ? `${count} 条记录` : "还没有记录"}</span>
            </Link>
          );
        })}
      </div>
    </Panel>
  );
}

function ActivityStats({ stats }: { stats: DashboardVm["stats"] }) {
  return (
    <section className="grid gap-3 sm:grid-cols-3">
      <StatPill label="本周观看" value={formatMinutes(stats.weeklyWatchDuration)} />
      <StatPill label="本月观看" value={formatMinutes(stats.monthlyWatchDuration)} />
      <StatPill label="本月集数" value={`${stats.monthlyEpisodes} 集`} />
    </section>
  );
}

function SummaryCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[14px] bg-white/[0.035] px-3 py-3">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="mt-1 text-base font-semibold text-slate-100">{value}</p>
    </div>
  );
}

function RecordSummary({ summary }: { summary: DashboardVm["recordSummary"] }) {
  return (
    <Panel>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-100">记录摘要</h2>
        <span className="text-xs text-slate-500">最近 7 天 / 30 天</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCell label="本周进度" value={`${summary.weeklyProgressRecords} 次`} />
        <SummaryCell label="本周感想" value={`${summary.weeklyMoments} 条`} />
        <SummaryCell label="本月更新" value={`${summary.monthlyUpdates} 次`} />
        <SummaryCell label="本月高分" value={summary.highestRating ? `${summary.highestRating.score} · ${summary.highestRating.title}` : "暂无"} />
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-500">
        本月已记录 {summary.monthlyProgressRecords} 次进度、{summary.monthlyMoments} 条感想；更新来源命中 {summary.weeklyUpdates} 次。
      </p>
    </Panel>
  );
}

function MonthlyAcgnReport({ vm }: { vm: DashboardVm }) {
  const report = buildMonthlyAcgnReport({
    stats: vm.stats,
    recordSummary: vm.recordSummary
  });

  return (
    <Panel className="border-cyan-200/15 bg-[linear-gradient(135deg,rgba(34,211,238,0.10),rgba(99,102,241,0.08)_46%,rgba(11,16,26,0.74)_100%)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex rounded-full border border-cyan-200/20 bg-cyan-200/10 px-3 py-1 text-[11px] font-semibold text-cyan-100">
            {report.badge}
          </div>
          <h2 className="mt-3 text-xl font-semibold text-white">{report.title}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-400">基于本月真实进度、感想、更新和评分生成，可作为分享卡文案的基础。</p>
        </div>
        <div className="rounded-[16px] border border-white/[0.07] bg-black/20 px-4 py-3 text-right">
          <p className="text-[11px] text-slate-500">记录动作</p>
          <p className="mt-1 text-2xl font-semibold text-white">{report.monthlyRecords}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCell label="观看时长" value={report.watchTimeText} />
        <SummaryCell label="推进集数" value={report.episodeText} />
        <SummaryCell label="感想" value={report.momentText} />
        <SummaryCell label="更新命中" value={report.updateText} />
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
        <div className="rounded-[16px] border border-white/[0.07] bg-white/[0.035] p-4">
          <p className="text-[11px] text-slate-500">本月高光</p>
          <p className="mt-2 text-sm font-semibold leading-6 text-slate-100">{report.highlight}</p>
        </div>
        <div className="rounded-[16px] border border-white/[0.07] bg-white/[0.035] p-4">
          <p className="text-[11px] text-slate-500">可分享摘要</p>
          <p className="mt-2 text-sm leading-6 text-slate-100">{report.shareLine}</p>
        </div>
      </div>
    </Panel>
  );
}

function AnnualAcgnReport({ vm }: { vm: DashboardVm }) {
  const report = buildAnnualAcgnReport({
    stats: vm.stats,
    recordSummary: vm.recordSummary
  });

  return (
    <Panel className="border-amber-200/15 bg-[linear-gradient(135deg,rgba(251,191,36,0.10),rgba(244,114,182,0.07)_44%,rgba(11,16,26,0.74)_100%)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex rounded-full border border-amber-200/20 bg-amber-200/10 px-3 py-1 text-[11px] font-semibold text-amber-100">
            {report.badge}
          </div>
          <h2 className="mt-3 text-xl font-semibold text-white">{report.title}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-400">先把当前累计观看、本月记录和评分高光沉淀成年度回顾素材，不生成 AI 总结。</p>
        </div>
        <div className="rounded-[16px] border border-white/[0.07] bg-black/20 px-4 py-3 text-right">
          <p className="text-[11px] text-slate-500">累计观看</p>
          <p className="mt-1 text-2xl font-semibold text-white">{report.archiveWatchTimeText}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <SummaryCell label="本月动量" value={report.monthlyMomentumText} />
        <SummaryCell label="感想素材" value={report.momentText} />
        <SummaryCell label="生成状态" value="预览素材" />
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
        <div className="rounded-[16px] border border-white/[0.07] bg-white/[0.035] p-4">
          <p className="text-[11px] text-slate-500">年度高光候选</p>
          <p className="mt-2 text-sm font-semibold leading-6 text-slate-100">{report.highlight}</p>
        </div>
        <div className="rounded-[16px] border border-white/[0.07] bg-white/[0.035] p-4">
          <p className="text-[11px] text-slate-500">回顾素材边界</p>
          <p className="mt-2 text-sm leading-6 text-slate-100">{report.readiness}</p>
          <p className="mt-2 text-xs leading-5 text-slate-500">{report.shareLine}</p>
        </div>
      </div>
    </Panel>
  );
}

export function DashboardHome({ vm }: Props) {
  const firstEntry = vm.recentAnime[0];

  return (
    <div className="space-y-5">
      <ContinueHero entry={firstEntry} />
      <QuickActions firstEntry={firstEntry} />
      <ActivityStats stats={vm.stats} />
      <RecordSummary summary={vm.recordSummary} />
      <NextWatchCandidates vm={vm} />
      <MonthlyAcgnReport vm={vm} />
      <AnnualAcgnReport vm={vm} />

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.12fr)_minmax(320px,0.88fr)]">
        <ContinueList items={vm.recentAnime} />
        <div className="grid gap-5">
          <TodayUpdates items={vm.todayTimeline} />
          <ThoughtPrompt firstEntry={firstEntry} />
        </div>
      </section>

      <ModuleGrid snapshots={vm.snapshots} />

      <Panel className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-100">把今天的记录留下来</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">进度、感想、截图和更新会一起沉淀，慢慢长成你的 ACGN 数据资产。</p>
        </div>
        <Link href="/discover/anime" className="btn-primary inline-flex h-10 shrink-0 items-center justify-center px-4 text-sm">
          收进新作品
        </Link>
      </Panel>
    </div>
  );
}
