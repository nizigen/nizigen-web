import { shouldUseBackendMainPath } from "@/lib/api/client";
import { formatIsoWeek, getDayOfWeekKey, getWeekRange } from "@/lib/date/iso-week";
import { buildImageProxyUrl } from "@/lib/image/proxy";
import { fetchCalendarWeekGrid, refreshComicCalendarUpdates } from "@/modules/calendar/api/calendar-api";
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
      })),
      notifications: { total: 0, unread: 0, items: [] }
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
    const remote = await fetchCalendarWeekGrid(module, weekKey);
    return {
      ...remote,
      data: {
        ...remote.data,
        days: remote.data.days.map((day) => ({
          ...day,
          items: day.items.map((item) => ({
            ...item,
            coverUrl: buildImageProxyUrl(item.coverUrl) ?? item.coverUrl
          }))
        }))
      }
    };
  } catch {
    return buildSeed(module, weekKey);
  }
}

export async function runComicUpdateRefreshAction(): Promise<void> {
  if (!shouldUseBackendMainPath()) {
    return;
  }
  await refreshComicCalendarUpdates();
}
