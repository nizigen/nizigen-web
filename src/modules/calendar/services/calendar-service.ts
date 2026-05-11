import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { adjustCalendarFutureEvent, fetchCalendarEvents, resetCalendarFutureEvent } from "@/modules/calendar/api/calendar-api";

export type CalendarAxis = "past" | "future";

export type CalendarEventVm = {
  id: string;
  axis: CalendarAxis;
  module: "anime" | "comic" | "novel" | "game" | "goods";
  title: string;
  occurAt: string;
  occurDate: string;
  mappedDetailPath?: string;
  source: string;
  isUserAdjusted?: boolean;
};

const events: CalendarEventVm[] = [
  {
    id: "11111111-1111-4111-8111-111111112001",
    axis: "past",
    module: "anime",
    title: "地狱乐 第二季 进度更新",
    occurAt: "2026-05-08T19:30:00+08:00",
    occurDate: "2026-05-08",
    mappedDetailPath: "/detail/anime/11111111-1111-4111-8111-111111111111",
    source: "internal"
  },
  {
    id: "11111111-1111-4111-8111-111111112002",
    axis: "past",
    module: "comic",
    title: "蓝色监狱 新增 Moment",
    occurAt: "2026-05-08T21:30:00+08:00",
    occurDate: "2026-05-08",
    mappedDetailPath: "/detail/comic/11111111-1111-4111-8111-111111111113",
    source: "internal"
  },
  {
    id: "11111111-1111-4111-8111-111111112101",
    axis: "future",
    module: "anime",
    title: "地狱乐 第二季 airing_release",
    occurAt: "2026-05-10T18:00:00+08:00",
    occurDate: "2026-05-10",
    mappedDetailPath: "/detail/anime/11111111-1111-4111-8111-111111111111",
    source: "bangumi"
  },
  {
    id: "11111111-1111-4111-8111-111111112102",
    axis: "future",
    module: "comic",
    title: "蓝色监狱 chapter_release",
    occurAt: "2026-05-10T21:00:00+08:00",
    occurDate: "2026-05-10",
    mappedDetailPath: "/detail/comic/11111111-1111-4111-8111-111111111113",
    source: "bangumi",
    isUserAdjusted: true
  }
];

function getCalendarEventsFromSeed(axis: CalendarAxis, date?: string): CalendarEventVm[] {
  return events.filter((event) => event.axis === axis && (!date || event.occurDate === date));
}

export async function getCalendarEvents(axis: CalendarAxis, date?: string): Promise<CalendarEventVm[]> {
  if (!shouldUseBackendMainPath()) {
    return getCalendarEventsFromSeed(axis, date);
  }

  try {
    const remote = await fetchCalendarEvents(axis, date);
    if (remote.length === 0) {
      return getCalendarEventsFromSeed(axis, date);
    }
    return remote.map((event) => ({
      ...event,
      mappedDetailPath: event.mappedDetailPath
    }));
  } catch {
    return getCalendarEventsFromSeed(axis, date);
  }
}

function formatCalendarWriteError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return `操作失败: ${error.code ?? error.message}`;
  }
  return "操作失败: UNKNOWN_ERROR";
}

export async function runCalendarWriteAction(action?: string, eventId?: string): Promise<string | null> {
  if (!action || !eventId) {
    return null;
  }

  if (!shouldUseBackendMainPath()) {
    return `当前为 mock 模式：${action} ${eventId}`;
  }

  try {
    if (action === "adjust") {
      await adjustCalendarFutureEvent(eventId, new Date(Date.now() + 15 * 60 * 1000).toISOString());
      return `已提交 adjust: ${eventId}`;
    }
    if (action === "reset") {
      await resetCalendarFutureEvent(eventId);
      return `已提交 reset: ${eventId}`;
    }
  } catch (error) {
    return formatCalendarWriteError(error);
  }

  return null;
}
