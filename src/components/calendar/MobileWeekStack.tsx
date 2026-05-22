import type { WeekGridDay, WeekGridItem } from "@/modules/calendar/types/week-grid";
import { EmptyDayRow } from "./EmptyDayRow";
import { WeekGridCard } from "./WeekGridCard";

type Props = {
  days: WeekGridDay[];
  todayDate: string;
  renderKebab?: (item: WeekGridItem) => React.ReactNode;
};

const DOW_LABEL: Record<WeekGridDay["dayOfWeek"], string> = {
  mon: "一",
  tue: "二",
  wed: "三",
  thu: "四",
  fri: "五",
  sat: "六",
  sun: "日"
};

export function MobileWeekStack({ days, todayDate, renderKebab }: Props) {
  return (
    <section className="overflow-hidden rounded-[24px] border border-white/10 bg-white/10 lg:hidden">
      {days.map((day) => {
        const isToday = day.date === todayDate;
        return (
          <details
            key={day.date}
            open={isToday}
            data-testid={`day-section-${day.dayOfWeek}`}
            data-is-today={isToday ? "true" : "false"}
            className={`border-b border-white/10 last:border-b-0 ${isToday ? "bg-cyan-200/[0.06]" : "bg-[#070d18]/88"}`}
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-3 text-sm">
              <span>
                周{DOW_LABEL[day.dayOfWeek]} · {day.date.slice(5).replace("-", "/")} ·{" "}
                {day.items.length} 部更新
              </span>
              {isToday ? (
                <span className="rounded-full bg-cyan-300/18 px-1.5 py-0.5 text-[10px] text-cyan-100">
                  今天
                </span>
              ) : null}
            </summary>
            <div className="space-y-3 px-3 pb-3">
              {day.items.length === 0 ? (
                <EmptyDayRow />
              ) : (
                day.items.map((item) => (
                  <WeekGridCard
                    key={item.eventId}
                    item={item}
                    kebabSlot={renderKebab?.(item)}
                  />
                ))
              )}
            </div>
          </details>
        );
      })}
    </section>
  );
}
