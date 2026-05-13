import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { CalendarAxisList } from "@/components/calendar/CalendarAxisList";
import { CalendarAxis, getCalendarEvents, runCalendarWriteAction } from "@/modules/calendar/services/calendar-service";

type SearchParams = Promise<{ axis?: string; date?: string; view?: string; adjust?: string; reset?: string }>;

function parseAxis(value?: string): CalendarAxis {
  return value === "future" ? "future" : "past";
}

export default async function CalendarPage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const axis = parseAxis(query.axis);
  const view = query.view === "agenda" ? "agenda" : "month";
  const date = query.date;
  const actionMessage = await runCalendarWriteAction(query.adjust ? "adjust" : query.reset ? "reset" : undefined, query.adjust ?? query.reset);

  const events = await getCalendarEvents(axis, date);

  return (
    <div className="space-y-5">
      <PageHeader title="日历" subtitle="一边看已经发生过的记录，一边看接下来要追的更新时间。" />

      <section className="surface-base rounded-card p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link
            href={`/calendar?axis=past${date ? `&date=${date}` : ""}&view=${view}`}
            className={`focus-ring px-3 py-1 ${axis === "past" ? "chip-active" : "chip"}`}
          >
            已经发生
          </Link>
          <Link
            href={`/calendar?axis=future${date ? `&date=${date}` : ""}&view=${view}`}
            className={`focus-ring px-3 py-1 ${axis === "future" ? "chip-active" : "chip"}`}
          >
            接下来要追
          </Link>
          <Link
            href={`/calendar?axis=${axis}&view=month${date ? `&date=${date}` : ""}`}
            className={`focus-ring px-3 py-1 ${view === "month" ? "chip-active" : "chip"}`}
          >
            月历看
          </Link>
          <Link
            href={`/calendar?axis=${axis}&view=agenda${date ? `&date=${date}` : ""}`}
            className={`focus-ring px-3 py-1 ${view === "agenda" ? "chip-active" : "chip"}`}
          >
            列表看
          </Link>
        </div>
        <form className="mt-3 flex gap-2" action="/calendar" method="get">
          <input type="hidden" name="axis" value={axis} />
          <input type="hidden" name="view" value={view} />
          <input type="date" name="date" defaultValue={date} className="focus-ring h-10 rounded-full border border-white/20 bg-white/8 px-3 text-sm text-slate-100" />
          <button type="submit" className="focus-ring btn-primary h-10 px-4 text-sm">
            跳转日期
          </button>
        </form>
      </section>

      <CalendarAxisList axis={axis} events={events} date={date} />

      {(actionMessage || query.adjust || query.reset) && axis === "future" ? (
        <section className="surface-base rounded-card border-amber-300/30 bg-amber-300/10 p-4 text-sm text-amber-200">
          {`${query.adjust ? "你刚刚改了这条更新时间" : "你刚刚把时间改回来源时间"}${actionMessage ? `。执行结果：${actionMessage}` : "。"}`}
        </section>
      ) : null}
    </div>
  );
}
