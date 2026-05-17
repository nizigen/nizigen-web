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
  return WeekGridResponseSchema.parse(raw);
}

export async function adjustCalendarEvent(
  eventId: string,
  occurAt: string
): Promise<{ eventId: string; adjusted: boolean }> {
  return apiRequest<{ eventId: string; adjusted: boolean }>(
    `/api/v1/calendar/events/${eventId}/adjust`,
    {
      method: "POST",
      body: { occurAt }
    }
  );
}

export async function resetCalendarEvent(
  eventId: string
): Promise<{ eventId: string; reset: boolean }> {
  return apiRequest<{ eventId: string; reset: boolean }>(
    `/api/v1/calendar/events/${eventId}/reset`,
    {
      method: "POST"
    }
  );
}
