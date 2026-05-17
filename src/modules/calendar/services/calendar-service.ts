import { shouldUseBackendMainPath } from "@/lib/api/client";
import { formatIsoWeek, getDayOfWeekKey, getWeekRange } from "@/lib/date/iso-week";
import {
  adjustCalendarEvent as adjustApi,
  fetchCalendarWeekGrid,
  resetCalendarEvent as resetApi
} from "@/modules/calendar/api/calendar-api";
import type { CalendarModule, WeekGridResponse } from "@/modules/calendar/types/week-grid";

function buildSeed(module: CalendarModule, weekKey?: string): WeekGridResponse {
  const wk = weekKey ?? formatIsoWeek(new Date());
  const dates = getWeekRange(wk);
  return {
    data: {
      weekMeta: {
        weekKey: wk,
        startDate: dates[0],
        endDate: dates[6],
        module,
        timezone: "Asia/Shanghai"
      },
      days: dates.map((date) => ({
        dayOfWeek: getDayOfWeekKey(date),
        date,
        items: []
      }))
    }
  };
}

export async function getCalendarWeekGrid(
  module: CalendarModule,
  weekKey?: string
): Promise<WeekGridResponse> {
  if (!shouldUseBackendMainPath()) {
    return buildSeed(module, weekKey);
  }
  try {
    return await fetchCalendarWeekGrid(module, weekKey);
  } catch {
    return buildSeed(module, weekKey);
  }
}

export async function adjustCalendarEvent(eventId: string, occurAt: string): Promise<void> {
  if (!shouldUseBackendMainPath()) {
    return;
  }
  await adjustApi(eventId, occurAt);
}

export async function resetCalendarEvent(eventId: string): Promise<void> {
  if (!shouldUseBackendMainPath()) {
    return;
  }
  await resetApi(eventId);
}
