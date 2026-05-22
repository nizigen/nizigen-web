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

export function WeekGrid({ days, todayDate, renderKebab }: Props) {
  const initialDay = useMemo(() => {
    return days.find((day) => day.date === todayDate)
      ?? days.find((day) => day.items.length > 0)
      ?? days[0];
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
      <div className="scrollbar-none flex gap-2 overflow-x-auto border-b border-white/10 pb-3" role="tablist" aria-label="选择追更日期">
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
                isSelected
                  ? "bg-cyan-200 text-slate-950 shadow-[0_18px_40px_rgba(34,211,238,0.16)]"
                  : "bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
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
          className="rounded-[24px] border border-white/10 bg-[#070d18]/88"
        >
          <div className="border-b border-white/10 px-4 py-4 md:px-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-cyan-200/65">
                  周{DOW_LABEL[selectedDay.dayOfWeek]} · {selectedDay.date.slice(5).replace("-", "/")}
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-white">当天排期</h2>
              </div>
              <p className="text-sm text-slate-400">{selectedItems.length} 部更新</p>
            </div>
          </div>
          <div className="space-y-3 p-4 md:p-6">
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
