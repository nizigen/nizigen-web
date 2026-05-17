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

export function WeekGrid({ days, todayDate, renderKebab }: Props) {
  return (
    <section className="hidden grid-cols-7 gap-2 md:grid">
      {days.map((day) => {
        const isToday = day.date === todayDate;
        return (
          <div
            key={day.date}
            data-testid={`day-col-${day.dayOfWeek}`}
            data-is-today={isToday ? "true" : "false"}
            className={`rounded-card border p-2 ${
              isToday
                ? "border-amber-300/60 bg-amber-300/8"
                : "border-white/10 bg-transparent"
            }`}
          >
            <header className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold">
                周{DOW_LABEL[day.dayOfWeek]} · {day.date.slice(5).replace("-", "/")}
              </span>
              {isToday ? (
                <span className="rounded-full bg-amber-300/20 px-1.5 py-0.5 text-[10px] text-amber-200">
                  今天
                </span>
              ) : null}
            </header>
            <div className="space-y-2">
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
          </div>
        );
      })}
    </section>
  );
}
