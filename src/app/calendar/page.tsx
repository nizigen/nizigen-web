import { redirect } from "next/navigation";
import { ModuleTab } from "@/components/calendar/ModuleTab";
import { WeekGrid } from "@/components/calendar/WeekGrid";
import { WeekNav } from "@/components/calendar/WeekNav";
import { getCurrentIsoWeek } from "@/lib/date/iso-week";
import { getCalendarWeekGrid } from "@/modules/calendar/services/calendar-service";
import type { CalendarModule } from "@/modules/calendar/types/week-grid";

type SearchParams = Promise<{
  module?: string;
  week?: string;
  axis?: string;
  adjust?: string;
  reset?: string;
  date?: string;
  view?: string;
}>;

function parseModule(m?: string): CalendarModule {
  return m === "comic" ? "comic" : "anime";
}

function shiftWeek(weekKey: string, delta: number): string {
  const match = /^(\d{4})-W(\d{2})$/.exec(weekKey);
  if (!match) {
    return weekKey;
  }
  const year = Number(match[1]);
  const wk = Number(match[2]);
  const next = wk + delta;
  if (next >= 1 && next <= 52) {
    return `${year}-W${String(next).padStart(2, "0")}`;
  }
  if (next < 1) {
    return `${year - 1}-W52`;
  }
  return `${year + 1}-W01`;
}

function todayIsoDate(): string {
  const d = new Date();
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function formatMonthDay(date: string): string {
  return date.slice(5).replace("-", "/");
}

function WeekIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path d="M7 3.75v2.5M17 3.75v2.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
      <rect x="4.25" y="5.25" width="15.5" height="14.5" rx="2.25" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M4.25 9.5h15.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M7.4 12.8h2.2M11 12.8h2.2M14.6 12.8h2.2M7.4 16h2.2M11 16h2.2M14.6 16h2.2" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.55" />
    </svg>
  );
}

function TodayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path d="M7 3.75v2.5M17 3.75v2.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
      <rect x="4.25" y="5.25" width="15.5" height="14.5" rx="2.25" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M4.25 9.5h15.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <rect x="9.05" y="12.05" width="5.9" height="4.9" rx="1.2" fill="currentColor" />
    </svg>
  );
}

export default async function CalendarPage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;

  if (query.axis || query.adjust || query.reset || query.date || query.view) {
    const m = parseModule(query.module);
    redirect(`/calendar?module=${m}`);
  }

  const moduleName = parseModule(query.module);
  const weekKey = query.week ?? getCurrentIsoWeek();
  const payload = await getCalendarWeekGrid(moduleName, weekKey);
  const { weekMeta, days } = payload.data;
  const today = todayIsoDate();
  const isCurrentWeek = weekMeta.weekKey === getCurrentIsoWeek();
  const isWholeWeekEmpty = days.every((d) => d.items.length === 0);
  const totalItems = days.reduce((sum, day) => sum + day.items.length, 0);
  const todayItems = days.find((day) => day.date === today)?.items ?? [];
  const prevWeekKey = shiftWeek(weekMeta.weekKey, -1);
  const nextWeekKey = shiftWeek(weekMeta.weekKey, 1);

  return (
    <div className="relative space-y-7 overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(circle_at_12%_0%,rgba(34,211,238,0.10),transparent_34%),radial-gradient(circle_at_78%_4%,rgba(106,124,255,0.08),transparent_30%)]" />

      <section className="relative pb-2">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-8">
            <MetricCell icon={<WeekIcon />} value={String(totalItems)} label="本周" />
            <MetricCell icon={<TodayIcon />} value={String(todayItems.length)} label="今天" active />
          </div>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <ModuleTab current={moduleName} weekKey={query.week} />
            <WeekNav
              prevWeekKey={prevWeekKey}
              nextWeekKey={nextWeekKey}
              isCurrentWeek={isCurrentWeek}
              startDate={weekMeta.startDate}
              endDate={weekMeta.endDate}
              module={moduleName}
            />
          </div>
        </div>
      </section>

      {isWholeWeekEmpty ? (
        <section className="flex flex-wrap items-center gap-2 py-2 text-sm text-slate-400">
          <span>{formatMonthDay(weekMeta.startDate)}–{formatMonthDay(weekMeta.endDate)}</span>
          <span className="h-px w-6 bg-white/12" />
          <span>暂无更新</span>
          <a className="rounded-full bg-white/[0.04] px-3 py-1.5 text-cyan-100 transition hover:bg-white/[0.08]" href={`/calendar?module=${moduleName}&week=${prevWeekKey}`}>上周</a>
          <a className="rounded-full bg-white/[0.04] px-3 py-1.5 text-cyan-100 transition hover:bg-white/[0.08]" href={`/discover/${moduleName}`}>发现</a>
        </section>
      ) : null}
      <WeekGrid days={days} todayDate={today} />
    </div>
  );
}

function MetricCell({ icon, value, label, active }: { icon: React.ReactNode; value: string; label: string; active?: boolean }) {
  return (
    <div className="inline-grid h-9 grid-cols-[36px_minmax(32px,auto)_auto] items-center gap-2.5" aria-label={`${label} ${value}`} title={label}>
      <span className={active ? "grid h-9 w-9 place-items-center rounded-full bg-cyan-200/16 text-cyan-100" : "grid h-9 w-9 place-items-center rounded-full bg-white/[0.045] text-cyan-100"}>
        {icon}
      </span>
      <span className="self-center text-xs leading-none text-slate-400">{label}</span>
      <span className={active ? "self-center text-2xl font-semibold leading-none text-cyan-100" : "self-center text-2xl font-semibold leading-none text-white"}>{value}</span>
    </div>
  );
}
