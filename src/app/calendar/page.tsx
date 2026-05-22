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

function formatTime(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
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
  const nextItem = days
    .flatMap((day) => day.items)
    .filter((item) => Date.parse(item.occurAt) >= Date.now())
    .sort((a, b) => Date.parse(a.occurAt) - Date.parse(b.occurAt))[0] ?? null;
  const prevWeekKey = shiftWeek(weekMeta.weekKey, -1);
  const nextWeekKey = shiftWeek(weekMeta.weekKey, 1);

  return (
    <div className="relative space-y-8 overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_12%_0%,rgba(34,211,238,0.12),transparent_34%),radial-gradient(circle_at_78%_4%,rgba(106,124,255,0.10),transparent_30%)]" />

      <section className="relative border-b border-white/10 pb-6">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs uppercase tracking-[0.26em] text-cyan-200/65">WATCH CALENDAR</p>
            <h1 className="mt-2 text-4xl font-semibold tracking-normal text-white md:text-6xl">本周追更</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">收藏里的动画和漫画，按实际排期落到这周每一天。</p>
          </div>
          <div className="grid grid-cols-3 gap-px overflow-hidden rounded-[18px] border border-white/10 bg-white/10 text-center sm:min-w-[420px]">
            <MetricCell value={String(totalItems)} label="本周更新" />
            <MetricCell value={String(todayItems.length)} label="今天" active />
            <MetricCell value={nextItem ? formatTime(nextItem.occurAt) : "--:--"} label={nextItem?.title ?? "下一部"} />
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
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
      </section>

      {isWholeWeekEmpty ? (
        <section className="border-y border-dashed border-white/12 py-5 text-sm text-slate-300">
          {formatMonthDay(weekMeta.startDate)}–{formatMonthDay(weekMeta.endDate)} 暂时没有可展示的更新。
          可以 <a className="text-cyan-200 underline-offset-4 hover:underline" href={`/calendar?module=${moduleName}&week=${prevWeekKey}`}>翻翻上周</a>
          {" "}或去 <a className="text-cyan-200 underline-offset-4 hover:underline" href={`/discover/${moduleName}`}>发现新的{moduleName === "anime" ? "动画" : "漫画"}</a>。
        </section>
      ) : null}
      <WeekGrid days={days} todayDate={today} />
    </div>
  );
}

function MetricCell({ value, label, active }: { value: string; label: string; active?: boolean }) {
  return (
    <div className={active ? "bg-cyan-200/[0.08] p-3" : "bg-[#0b1120]/80 p-3"}>
      <p className={active ? "truncate text-2xl font-semibold text-cyan-100" : "truncate text-2xl font-semibold text-white"}>{value}</p>
      <p className="mt-1 truncate text-[11px] text-slate-400">{label}</p>
    </div>
  );
}
