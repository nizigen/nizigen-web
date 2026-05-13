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
      <section className="surface-base rounded-card p-4 text-sm text-slate-600">
        这一天暂时没有排到任何内容，可以换一天看看，或者回到接下来要追的列表。
      </section>
    );
  }

  return (
    <section className="space-y-2">
      {events.map((event) => (
        <article key={event.id} className="surface-base rounded-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">{event.title}</p>
            <p className="text-xs text-slate-500">{event.occurAt}</p>
          </div>
          <p className="mt-1 text-xs text-slate-600">{`${event.module} · 来自 ${event.source}`}</p>
          {event.isUserAdjusted ? <p className="mt-1 text-xs text-amber-600">这条时间已经按你的习惯改过</p> : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {event.mappedDetailPath ? (
              <Link href={event.mappedDetailPath} className="focus-ring btn-secondary px-2 py-1 text-xs">
                打开详情
              </Link>
            ) : null}
            {axis === "future" ? (
              <>
                <Link
                  href={`/calendar?axis=future${date ? `&date=${date}` : ""}`}
                  className="focus-ring btn-secondary px-2 py-1 text-xs"
                >
                  重新同步时间
                </Link>
                <Link
                  href={`/calendar?axis=future${date ? `&date=${date}` : ""}&adjust=${event.id}`}
                  className="focus-ring btn-secondary px-2 py-1 text-xs"
                >
                  改成我的时间
                </Link>
                <Link
                  href={`/calendar?axis=future${date ? `&date=${date}` : ""}&reset=${event.id}`}
                  className="focus-ring btn-secondary px-2 py-1 text-xs"
                >
                  恢复来源时间
                </Link>
              </>
            ) : null}
          </div>
        </article>
      ))}
    </section>
  );
}
