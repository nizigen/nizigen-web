import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { CalendarAxisList } from "@/components/calendar/CalendarAxisList";
import { CalendarAxis, getCalendarEvents } from "@/modules/calendar/services/calendar-service";

type SearchParams = Promise<{ axis?: string; date?: string; view?: string; adjust?: string; reset?: string }>;

function parseAxis(value?: string): CalendarAxis {
  return value === "future" ? "future" : "past";
}

export default async function CalendarPage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const axis = parseAxis(query.axis);
  const view = query.view === "agenda" ? "agenda" : "month";
  const date = query.date;

  const events = getCalendarEvents(axis, date);

  return (
    <div className="space-y-5">
      <PageHeader title="日历" subtitle="双轴时间线（past/future）" />

      <section className="rounded-card border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link href={`/calendar?axis=past${date ? `&date=${date}` : ""}&view=${view}`} className={`focus-ring rounded-full px-3 py-1 ${axis === "past" ? "bg-primary text-white" : "border border-slate-300 hover:bg-slate-100"}`}>
            past
          </Link>
          <Link href={`/calendar?axis=future${date ? `&date=${date}` : ""}&view=${view}`} className={`focus-ring rounded-full px-3 py-1 ${axis === "future" ? "bg-primary text-white" : "border border-slate-300 hover:bg-slate-100"}`}>
            future
          </Link>
          <Link href={`/calendar?axis=${axis}&view=month${date ? `&date=${date}` : ""}`} className={`focus-ring rounded-full px-3 py-1 ${view === "month" ? "bg-primary text-white" : "border border-slate-300 hover:bg-slate-100"}`}>
            month view
          </Link>
          <Link href={`/calendar?axis=${axis}&view=agenda${date ? `&date=${date}` : ""}`} className={`focus-ring rounded-full px-3 py-1 ${view === "agenda" ? "bg-primary text-white" : "border border-slate-300 hover:bg-slate-100"}`}>
            agenda view
          </Link>
        </div>
        <form className="mt-3 flex gap-2" action="/calendar" method="get">
          <input type="hidden" name="axis" value={axis} />
          <input type="hidden" name="view" value={view} />
          <input type="date" name="date" defaultValue={date} className="focus-ring h-10 rounded-lg border border-slate-300 px-3 text-sm" />
          <button type="submit" className="focus-ring h-10 rounded-lg bg-primary px-3 text-sm text-white hover:opacity-90">
            跳转日期
          </button>
        </form>
      </section>

      <CalendarAxisList axis={axis} events={events} date={date} />

      {(query.adjust || query.reset) && axis === "future" ? (
        <section className="rounded-card border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
          当前为模拟操作提示：{query.adjust ? `adjust ${query.adjust}` : `reset ${query.reset}`}。
        </section>
      ) : null}
    </div>
  );
}
