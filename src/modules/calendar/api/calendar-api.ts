import { apiRequest } from "@/lib/api/client";
import {
  WeekGridResponseSchema,
  type CalendarModule,
  type WeekGridResponse
} from "@/modules/calendar/types/week-grid";
import {
  SeasonalAnimeResponseSchema,
  type SeasonalAnimeResponse
} from "@/modules/calendar/types/seasonal-anime";

export async function fetchCalendarWeekGrid(
  module: CalendarModule,
  weekKey?: string
): Promise<WeekGridResponse> {
  const raw = await apiRequest<unknown>("/api/v1/calendar/week-grid", {
    query: {
      module,
      ...(weekKey ? { week: weekKey } : {})
    }
  });
  return WeekGridResponseSchema.parse({ data: raw });
}

export async function fetchSeasonalAnime(): Promise<SeasonalAnimeResponse> {
  const raw = await apiRequest<unknown>("/api/v1/calendar/seasonal-anime", {
    timeoutMs: 10000
  });
  return SeasonalAnimeResponseSchema.parse({ data: raw });
}

export type ComicUpdateRefreshResponse = {
  checked: number;
  refreshed: number;
  unsupported: number;
  failed: number;
};

export async function refreshComicCalendarUpdates(): Promise<ComicUpdateRefreshResponse> {
  const raw = await apiRequest<ComicUpdateRefreshResponse>("/api/v1/calendar/comic-updates/refresh", {
    method: "POST",
    timeoutMs: 30000
  });
  return raw;
}
