import { apiRequest } from "@/lib/api/client";
import {
  WeekGridResponseSchema,
  type CalendarModule,
  type WeekGridResponse
} from "@/modules/calendar/types/week-grid";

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
