import Link from "next/link";
import { CalendarAxis, CalendarEventVm } from "@/modules/calendar/services/calendar-service";

export function CalendarAxisList({
  axis,
  events,
  date
}: {
  axis: CalendarAxis;
  events: CalendarEventVm[];
  date?: string;
}) {
  if (events.length === 0) {
    return (
      <section className="rounded-card border border-slate-200 bg-white p-4 text-sm text-slate-600">
        当前 axis/date 下暂无事件，请切换日期或刷新来源。
      </section>
    );
  }

  return (
    <section className="space-y-2">
      {events.map((event) => (
        <article key={event.id} className="rounded-card border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">{event.title}</p>
            <p className="text-xs text-slate-500">{event.occurAt}</p>
          </div>
          <p className="mt-1 text-xs text-slate-600">module: {event.module} · source: {event.source}</p>
          {event.isUserAdjusted ? <p className="mt-1 text-xs text-amber-600">已手动调整时间</p> : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {event.mappedDetailPath ? (
              <Link href={event.mappedDetailPath} className="focus-ring rounded-lg border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100">
                打开详情
              </Link>
            ) : null}
            {axis === "future" ? (
              <>
                <Link
                  href={`/calendar?axis=future${date ? `&date=${date}` : ""}`}
                  className="focus-ring rounded-lg border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100"
                >
                  refresh from source
                </Link>
                <Link
                  href={`/calendar?axis=future${date ? `&date=${date}` : ""}&adjust=${event.id}`}
                  className="focus-ring rounded-lg border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100"
                >
                  adjust datetime
                </Link>
                <Link
                  href={`/calendar?axis=future${date ? `&date=${date}` : ""}&reset=${event.id}`}
                  className="focus-ring rounded-lg border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100"
                >
                  reset to source time
                </Link>
              </>
            ) : null}
          </div>
        </article>
      ))}
    </section>
  );
}
