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
    <section className="space-y-2 md:hidden">
      {days.map((day) => {
        const isToday = day.date === todayDate;
        return (
          <details
            key={day.date}
            open={isToday}
            data-testid={`day-section-${day.dayOfWeek}`}
            data-is-today={isToday ? "true" : "false"}
            className="surface-base rounded-card border border-white/10"
          >
            <summary className="cursor-pointer list-none px-3 py-2 text-sm">
              周{DOW_LABEL[day.dayOfWeek]} · {day.date.slice(5).replace("-", "/")} ·{" "}
              {day.items.length} 部更新
              {isToday ? (
                <span className="ml-2 rounded-full bg-amber-300/20 px-1.5 py-0.5 text-[10px] text-amber-200">
                  今天
                </span>
              ) : null}
            </summary>
            <div className="space-y-2 p-2">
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
