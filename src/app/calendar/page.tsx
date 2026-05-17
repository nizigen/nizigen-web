import { redirect } from "next/navigation";
import { MobileWeekStack } from "@/components/calendar/MobileWeekStack";
import { ModuleTab } from "@/components/calendar/ModuleTab";
import { WeekGrid } from "@/components/calendar/WeekGrid";
import { WeekNav } from "@/components/calendar/WeekNav";
import { WriteActionsKebabClient } from "@/components/calendar/WriteActionsKebabClient";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCurrentIsoWeek } from "@/lib/date/iso-week";
import { getCalendarWeekGrid } from "@/modules/calendar/services/calendar-service";
import type { CalendarModule, WeekGridItem } from "@/modules/calendar/types/week-grid";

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
  const prevWeekKey = shiftWeek(weekMeta.weekKey, -1);
  const nextWeekKey = shiftWeek(weekMeta.weekKey, 1);

  const renderKebab = (item: WeekGridItem) => (
    <WriteActionsKebabClient
      eventId={item.eventId}
      initialIsUserAdjusted={item.isUserAdjusted}
    />
  );

  return (
    <div className="space-y-4">
      <PageHeader title="日历" subtitle="本周追更:这几天你追的番/漫画会更新" />

      <div className="flex flex-wrap items-center justify-between gap-2">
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

      {isWholeWeekEmpty ? (
        <p className="text-xs text-slate-400/70">
          本周还没有新更新——可以 <a className="underline hover:text-slate-200" href={`/calendar?module=${moduleName}&week=${prevWeekKey}`}>‹ 翻翻上周</a> 或 <a className="underline hover:text-slate-200" href={`/discover/${moduleName}`}>去发现追新番 ›</a>。
        </p>
      ) : null}
      <WeekGrid days={days} todayDate={today} renderKebab={renderKebab} />
      <MobileWeekStack days={days} todayDate={today} renderKebab={renderKebab} />
    </div>
  );
}
