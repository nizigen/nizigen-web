import { redirect } from "next/navigation";
import { ModuleTab } from "@/components/calendar/ModuleTab";
import { WeekGrid } from "@/components/calendar/WeekGrid";
import { WeekNav } from "@/components/calendar/WeekNav";
import { getCurrentIsoWeek } from "@/lib/date/iso-week";
import { getCalendarWeekGrid } from "@/modules/calendar/services/calendar-service";
import type { CalendarModule } from "@/modules/calendar/types/week-grid";
import { refreshComicUpdatesAction } from "./actions";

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

function UpdateIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path d="M4.5 12.25a7.5 7.5 0 0 1 12.9-5.2L19.5 9.2" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      <path d="M19.5 5.5v3.7h-3.7" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      <path d="M19.5 11.75a7.5 7.5 0 0 1-12.9 5.2L4.5 14.8" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      <path d="M4.5 18.5v-3.7h3.7" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function discoverHrefFor(moduleName: CalendarModule): string {
  return moduleName === "comic" ? "/discover/comic" : "/discover/anime";
}

function discoverLabelFor(moduleName: CalendarModule): string {
  return moduleName === "comic" ? "发现漫画" : "发现动画";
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
  const { weekMeta, days, notifications } = payload.data;
  const today = todayIsoDate();
  const isCurrentWeek = weekMeta.weekKey === getCurrentIsoWeek();
  const isWholeWeekEmpty = days.every((d) => d.items.length === 0);
  const totalItems = days.reduce((sum, day) => sum + day.items.length, 0);
  const todayItems = days.find((day) => day.date === today)?.items ?? [];
  const prevWeekKey = shiftWeek(weekMeta.weekKey, -1);
  const nextWeekKey = shiftWeek(weekMeta.weekKey, 1);
  const discoverHref = discoverHrefFor(moduleName);
  const discoverLabel = discoverLabelFor(moduleName);

  return (
    <div className="relative space-y-7 overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(circle_at_12%_0%,rgba(34,211,238,0.10),transparent_34%),radial-gradient(circle_at_78%_4%,rgba(106,124,255,0.08),transparent_30%)]" />

      <section className="relative pb-2">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="space-y-4">
            <div>
              <h1 className="text-2xl font-semibold leading-tight text-white md:text-3xl">追番动态</h1>
              <p className="mt-1 text-sm text-slate-400">先看当季入口，再处理目前正在追的更新。</p>
            </div>
            <div className="flex flex-wrap items-center gap-8">
              <MetricCell icon={<WeekIcon />} value={String(totalItems)} label="本周" />
              <MetricCell icon={<TodayIcon />} value={String(todayItems.length)} label="今天" active />
              <MetricCell icon={<UpdateIcon />} value={String(notifications.unread)} label="未读更新" active={notifications.unread > 0} />
            </div>
          </div>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            {moduleName === "anime" ? (
              <a className="focus-ring rounded-full border border-cyan-200/18 bg-cyan-200/[0.08] px-4 py-2 text-sm text-cyan-100 transition hover:bg-cyan-200/[0.12]" href="/calendar/seasonal">
                发现当季新番
              </a>
            ) : null}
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

      <section className="space-y-4" aria-label="目前追更表">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">目前追更表</h2>
            <p className="mt-1 text-sm text-slate-400">
              这里保留当前已经接通的追更周表，用来记录今天和本周该看的内容。
            </p>
          </div>
        </div>

      {isWholeWeekEmpty ? (
        <section className="rounded-[18px] border border-dashed border-cyan-200/18 bg-cyan-200/[0.035] px-4 py-4 text-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold text-cyan-100">
                {formatMonthDay(weekMeta.startDate)}–{formatMonthDay(weekMeta.endDate)} 还没有追更项
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-400">先收进正在追的作品，有更新来源的条目会出现在这里。</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {moduleName === "comic" ? (
                <form action={refreshComicUpdatesAction}>
                  <button className="focus-ring rounded-full bg-cyan-200 px-3 py-2 text-[#06121f] transition hover:bg-cyan-100" type="submit">
                    刷新漫画更新
                  </button>
                </form>
              ) : (
                <a className="focus-ring rounded-full bg-cyan-200 px-3 py-2 text-[#06121f] transition hover:bg-cyan-100" href={discoverHref}>{discoverLabel}</a>
              )}
              {moduleName === "comic" ? (
                <a className="text-xs font-medium text-cyan-100/80 transition hover:text-cyan-50" href={discoverHref}>{discoverLabel}</a>
              ) : null}
              <a className="text-xs font-medium text-cyan-100/80 transition hover:text-cyan-50" href={`/calendar?module=${moduleName}&week=${prevWeekKey}`}>看看上周</a>
            </div>
          </div>
        </section>
      ) : null}
        <WeekGrid days={days} todayDate={today} />
      </section>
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
