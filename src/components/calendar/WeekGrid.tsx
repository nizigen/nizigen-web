"use client";

import { useMemo, useState } from "react";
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
const activeDayTabClass = "bg-cyan-200 text-[#06121f] shadow-[0_16px_34px_rgba(34,211,238,0.13)]";
const inactiveDayTabClass = "bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]";

export function WeekGrid({ days, todayDate, renderKebab }: Props) {
  const initialDay = useMemo(() => {
    const today = days.find((day) => day.date === todayDate);
    return (today && today.items.length > 0)
      ? today
      : days.find((day) => day.items.length > 0) ?? today ?? days[0];
  }, [days, todayDate]);
  const [selectedDate, setSelectedDate] = useState(initialDay?.date);
  const selectedDay = days.find((day) => day.date === selectedDate) ?? initialDay;
  const selectedItems = useMemo(() => {
    return [...(selectedDay?.items ?? [])].sort(
      (a, b) => Date.parse(a.occurAt) - Date.parse(b.occurAt)
    );
  }, [selectedDay]);

  return (
    <section className="space-y-5" data-testid="week-day-tabs">
      <div className="scrollbar-none flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="选择追更日期">
        {days.map((day) => {
          const isToday = day.date === todayDate;
          const isSelected = day.date === selectedDay?.date;
          return (
            <button
              key={day.date}
              id={`day-tab-${day.dayOfWeek}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`day-panel-${day.dayOfWeek}`}
              data-testid={`day-col-${day.dayOfWeek}`}
              data-is-today={isToday ? "true" : "false"}
              onClick={() => setSelectedDate(day.date)}
              className={`focus-ring min-w-[92px] rounded-[18px] px-3 py-3 text-left transition md:min-w-0 md:flex-1 ${
                isSelected ? activeDayTabClass : inactiveDayTabClass
              }`}
            >
              <span className="block text-xs font-semibold">周{DOW_LABEL[day.dayOfWeek]}</span>
              <span className={isSelected ? "mt-1 block text-lg font-semibold" : "mt-1 block text-lg font-semibold text-white"}>
                {day.date.slice(5).replace("-", "/")}
              </span>
              <span className={isSelected ? "mt-1 block text-[11px] text-slate-700" : "mt-1 block text-[11px] text-slate-500"}>
                {isToday ? "今天 · " : ""}{day.items.length} 部
              </span>
            </button>
          );
        })}
      </div>

      {selectedDay ? (
        <div
          id={`day-panel-${selectedDay.dayOfWeek}`}
          role="tabpanel"
          aria-labelledby={`day-tab-${selectedDay.dayOfWeek}`}
          data-testid="selected-day-panel"
          className="bg-[#070d18]/55"
        >
          <div className="px-1 py-2 md:px-0">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-cyan-200/65">
                  周{DOW_LABEL[selectedDay.dayOfWeek]} · {selectedDay.date.slice(5).replace("-", "/")}
                </p>
              </div>
              <p className="text-sm text-slate-400">{selectedItems.length} 部更新</p>
            </div>
          </div>
          <div className="space-y-3 py-3">
            {selectedItems.length === 0 ? (
              <EmptyDayRow />
            ) : (
              selectedItems.map((item) => (
                <WeekGridCard
                  key={item.eventId}
                  item={item}
                  kebabSlot={renderKebab?.(item)}
                />
              ))
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
