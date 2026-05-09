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
    id: "past-1",
    axis: "past",
    module: "anime",
    title: "地狱乐 第二季 进度更新",
    occurAt: "2026-05-08T19:30:00+08:00",
    occurDate: "2026-05-08",
    mappedDetailPath: "/detail/anime/a1",
    source: "internal"
  },
  {
    id: "past-2",
    axis: "past",
    module: "comic",
    title: "蓝色监狱 新增 Moment",
    occurAt: "2026-05-08T21:30:00+08:00",
    occurDate: "2026-05-08",
    mappedDetailPath: "/detail/comic/c1",
    source: "internal"
  },
  {
    id: "future-1",
    axis: "future",
    module: "anime",
    title: "地狱乐 第二季 airing_release",
    occurAt: "2026-05-10T18:00:00+08:00",
    occurDate: "2026-05-10",
    mappedDetailPath: "/detail/anime/a1",
    source: "bangumi"
  },
  {
    id: "future-2",
    axis: "future",
    module: "comic",
    title: "蓝色监狱 chapter_release",
    occurAt: "2026-05-10T21:00:00+08:00",
    occurDate: "2026-05-10",
    mappedDetailPath: "/detail/comic/c1",
    source: "bangumi",
    isUserAdjusted: true
  }
];

export function getCalendarEvents(axis: CalendarAxis, date?: string): CalendarEventVm[] {
  return events.filter((event) => event.axis === axis && (!date || event.occurDate === date));
}
