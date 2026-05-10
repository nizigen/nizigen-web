import { apiRequest } from "@/lib/api/client";
import type { CalendarAxis, CalendarEventVm } from "@/modules/calendar/services/calendar-service";

export async function fetchCalendarEvents(axis: CalendarAxis, date?: string): Promise<CalendarEventVm[]> {
  return apiRequest<CalendarEventVm[]>("/api/v1/calendar", {
    query: {
      axis,
      date
    }
  });
}

export async function adjustCalendarFutureEvent(eventId: string, occurAt: string): Promise<{ eventId: string; adjusted: boolean }> {
  return apiRequest<{ eventId: string; adjusted: boolean }>(`/api/v1/calendar/future/${eventId}/adjust`, {
    method: "POST",
    body: {
      occurAt
    }
  });
}

export async function resetCalendarFutureEvent(eventId: string): Promise<{ eventId: string; reset: boolean }> {
  return apiRequest<{ eventId: string; reset: boolean }>(`/api/v1/calendar/future/${eventId}/reset`, {
    method: "POST"
  });
}
