import Link from "next/link";
import { dashboardModules, type DashboardVm } from "@/modules/dashboard/services/dashboard-service";

type Props = {
  vm: DashboardVm;
};

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 7.8v4.7l3.2 1.9" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function MonthWatchIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path d="M7 3.75v2.5M17 3.75v2.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
      <rect x="4.25" y="5.25" width="15.5" height="14.5" rx="2.25" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M4.25 9.5h15.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M7.4 12.8h2.2M11 12.8h2.2M14.6 12.8h2.2M7.4 16h2.2M11 16h2.2M14.6 16h2.2" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.55" />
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

function AnimeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <rect x="4.5" y="6" width="15" height="12" rx="2.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="m10.2 9.4 4.6 2.6-4.6 2.6V9.4Z" fill="currentColor" />
      <path d="M7 4.5 9 6M17 4.5 15 6" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" opacity=".6" />
    </svg>
  );
}

function ComicIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path d="M5.2 5.5h13.6v13H5.2z" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
      <path d="M5.2 11h13.6M12 5.5v13M8 8.3h1.5M14.5 14.8h2" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.45" opacity=".7" />
    </svg>
  );
}

function NovelIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path d="M6 5.2h6.2A3.2 3.2 0 0 1 15.4 8.4v10.4H9.2A3.2 3.2 0 0 0 6 22V5.2Z" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
      <path d="M15.4 7h2.8v11.8h-2.8M9 9.2h3M9 12h3" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.45" opacity=".75" />
    </svg>
  );
}

function GameIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path d="M7.8 9.2h8.4a4.2 4.2 0 0 1 4 3l.8 3.1a2.7 2.7 0 0 1-4.4 2.7l-1.7-1.5H9.1L7.4 18A2.7 2.7 0 0 1 3 15.3l.8-3.1a4.2 4.2 0 0 1 4-3Z" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
      <path d="M8.2 12.3v3M6.7 13.8h3M15.8 13.1h.01M18 15h.01" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function GoodsIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path d="M5.5 9.2 12 5.8l6.5 3.4v7.2L12 20.1l-6.5-3.7V9.2Z" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
      <path d="m5.8 9.4 6.2 3.5 6.2-3.5M12 12.9v7" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.45" opacity=".75" />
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

function ModuleIcon({ moduleKey }: { moduleKey: (typeof dashboardModules)[number]["key"] }) {
  switch (moduleKey) {
    case "anime":
      return <AnimeIcon />;
    case "comic":
      return <ComicIcon />;
    case "novel":
      return <NovelIcon />;
    case "game":
      return <GameIcon />;
    case "goods":
      return <GoodsIcon />;
    default:
      return <LibraryIcon />;
  }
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
  if (!match) return 6;
  const current = Number(match[1]);
  const total = Number(match[2]);
  if (!Number.isFinite(current) || current <= 0) return 6;
  if (!Number.isFinite(total) || total <= 0) return Math.min(100, current * 8);
  return Math.min(100, Math.max(6, Math.round((current / total) * 100)));
}

function MetricTile({
  icon,
  value,
  label,
  meta,
  progress
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  meta?: string;
  progress?: number;
}) {
  return (
    <article className="grid min-h-[132px] grid-cols-[42px_minmax(0,1fr)] items-center gap-3 rounded-[18px] border border-white/[0.08] bg-white/[0.035] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      <span className="grid h-10 w-10 place-items-center rounded-full bg-white/[0.055] text-sky-200">{icon}</span>
      <span className="min-w-0">
        <span className="block text-[30px] font-semibold leading-none tracking-[0] text-slate-50">{value}</span>
        <span className="mt-2 block text-xs text-slate-400">{label}</span>
        {typeof progress === "number" ? (
          <span className="mt-4 block">
            <span className="mb-1 flex items-center justify-between text-[11px] text-slate-500">
              <span>近期关注度</span>
              <span>{progress}%</span>
            </span>
            <span className="block h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
              <span className="block h-full rounded-full bg-sky-200/70" style={{ width: `${progress}%` }} />
            </span>
          </span>
        ) : null}
        {meta ? <span className="mt-3 block text-[11px] text-slate-500">{meta}</span> : null}
      </span>
    </article>
  );
}

function WatchPulse({ stats }: { stats: DashboardVm["stats"] }) {
  const month = Math.max(0, Math.round(stats.monthlyWatchDuration));
  const total = Math.max(month, Math.round(stats.totalWatchDuration));
  const monthShare = total > 0 ? Math.min(100, Math.max(8, Math.round((month / total) * 100))) : 8;

  return (
    <section className="grid gap-3 md:grid-cols-2">
      <MetricTile icon={<MonthWatchIcon />} value={formatMinutes(month)} label="本月观看时长" progress={monthShare} />
      <MetricTile icon={<ClockIcon />} value={formatMinutes(total)} label="总观看时长" />
    </section>
  );
}

function IconLink({ href, label, icon }: { href: string; label: string; icon: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className="focus-ring grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-slate-200 transition hover:border-sky-200/30 hover:bg-white/[0.09] hover:text-white"
    >
      {icon}
    </Link>
  );
}

function ContinueCard({ entry }: { entry: DashboardVm["recentAnime"][number] }) {
  const percent = progressPercent(entry);
  return (
    <Link
      href={`/detail/anime/${entry.id}`}
      className="focus-ring group grid grid-cols-[64px_minmax(0,1fr)] gap-3 rounded-[18px] border border-white/[0.07] bg-white/[0.035] p-2.5 transition hover:border-sky-200/20 hover:bg-white/[0.06]"
    >
      <div className="overflow-hidden rounded-[12px] bg-slate-900/60">
        {entry.coverUrl ? (
          <img src={entry.coverUrl} alt={entry.title} className="aspect-[3/4] h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]" />
        ) : (
          <div className="grid aspect-[3/4] place-items-center text-sm font-semibold text-slate-500">N</div>
        )}
      </div>
      <div className="min-w-0 py-1">
        <p className="truncate text-sm font-semibold text-slate-100">{entry.title}</p>
        <p className="mt-1 text-xs text-slate-500">{entry.progress}</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
          <div className="h-full rounded-full bg-[linear-gradient(90deg,#8ea1ff,#75d8ff)]" style={{ width: `${percent}%` }} />
        </div>
      </div>
    </Link>
  );
}

function ModuleGrid({ snapshots }: { snapshots: DashboardVm["snapshots"] }) {
  return (
    <section className="rounded-[22px] border border-white/[0.07] bg-[#0b101a]/74 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-100">分区</h2>
        <IconLink href="/library" label="内容库" icon={<LibraryIcon />} />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {dashboardModules.map((module) => {
          const count = snapshots[module.key]?.length ?? 0;
          return (
            <Link
              key={module.key}
              href={`/library/${module.key}`}
              className="focus-ring rounded-[16px] border border-white/[0.06] bg-white/[0.03] p-3 text-center transition hover:bg-white/[0.06]"
            >
              <span className="mx-auto grid h-9 w-9 place-items-center rounded-full bg-white/[0.06] text-sky-100">
                <ModuleIcon moduleKey={module.key} />
              </span>
              <span className="mt-2 block text-xs text-slate-400">{module.label}</span>
              <span className="mt-1 block text-lg font-semibold text-slate-100">{count}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function TodayList({ items }: { items: DashboardVm["todayTimeline"] }) {
  return (
    <section className="rounded-[22px] border border-white/[0.07] bg-[#0b101a]/74 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-100">今天</h2>
        <IconLink href="/calendar" label="日历" icon={<CalendarIcon />} />
      </div>
      <div className="space-y-2">
        {items.length > 0 ? (
          items.map((entry) => (
            <Link key={`${entry.time}-${entry.title}`} href="/calendar" className="focus-ring grid grid-cols-[54px_minmax(0,1fr)] gap-3 rounded-[14px] bg-white/[0.035] p-3">
              <span className="text-xs font-semibold text-sky-200">{entry.time}</span>
              <span className="min-w-0">
                <span className="block truncate text-sm text-slate-100">{entry.title}</span>
                <span className="block text-xs text-slate-500">{entry.episode}</span>
              </span>
            </Link>
          ))
        ) : (
          <div className="grid min-h-[92px] place-items-center rounded-[14px] bg-white/[0.03] text-center text-sm text-slate-500">
            暂无更新
          </div>
        )}
      </div>
    </section>
  );
}

export function DashboardHome({ vm }: Props) {
  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-[18px] bg-transparent">
        <img src="/dashboard-hero-brand.jpg" alt="" className="block aspect-video w-full object-contain" />
      </section>

      <WatchPulse stats={vm.stats} />

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
        <div className="rounded-[22px] border border-white/[0.07] bg-[#0b101a]/74 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-100">继续</h2>
            <div className="flex items-center gap-2">
              <IconLink href="/discover/anime" label="发现动画" icon={<SearchIcon />} />
              <IconLink href="/library/anime" label="动画书架" icon={<LibraryIcon />} />
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {vm.recentAnime.length > 0 ? (
              vm.recentAnime.slice(0, 6).map((entry) => <ContinueCard key={entry.id} entry={entry} />)
            ) : (
              <div className="rounded-[16px] bg-white/[0.03] p-5 text-sm text-slate-500">还没有在看的动画</div>
            )}
          </div>
        </div>

        <TodayList items={vm.todayTimeline} />
      </section>

      <ModuleGrid snapshots={vm.snapshots} />
    </div>
  );
}
