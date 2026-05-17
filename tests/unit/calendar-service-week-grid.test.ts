import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  WeekGridResponseSchema,
  WeekGridItemSchema,
  type WeekGridResponse
} from "@/modules/calendar/types/week-grid";

vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>("@/lib/api/client");
  return {
    ...actual,
    shouldUseBackendMainPath: vi.fn().mockReturnValue(true)
  };
});

vi.mock("@/modules/calendar/api/calendar-api", () => ({
  fetchCalendarWeekGrid: vi.fn(),
  adjustCalendarEvent: vi.fn(),
  resetCalendarEvent: vi.fn()
}));

function buildValidPayload(): WeekGridResponse {
  return {
    data: {
      weekMeta: {
        weekKey: "2026-W20",
        startDate: "2026-05-11",
        endDate: "2026-05-17",
        module: "anime",
        timezone: "Asia/Shanghai"
      },
      days: (["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const).map((dow, i) => ({
        dayOfWeek: dow,
        date: `2026-05-${String(11 + i).padStart(2, "0")}`,
        items: []
      }))
    }
  };
}

describe("WeekGridResponseSchema", () => {
  test("parses a valid empty-week response", () => {
    const valid = buildValidPayload();
    expect(() => WeekGridResponseSchema.parse(valid)).not.toThrow();
  });

  test("parses a response with items including episode fields", () => {
    const payload = buildValidPayload();
    payload.data.days[3].items = [
      {
        eventId: "11111111-1111-4111-8111-111111111111",
        module: "anime",
        title: "魔法少女",
        occurAt: "2026-05-14T22:00:00.000Z",
        occurDate: "2026-05-14",
        episodeNumber: 6,
        episodeLabel: "第 6 话",
        isUserAdjusted: false,
        source: "bangumi"
      }
    ];
    expect(() => WeekGridResponseSchema.parse(payload)).not.toThrow();
  });

  test("rejects when days length !== 7", () => {
    const payload = buildValidPayload();
    payload.data.days = payload.data.days.slice(0, 6);
    expect(() => WeekGridResponseSchema.parse(payload)).toThrow();
  });

  test("rejects invalid module", () => {
    const payload = buildValidPayload();
    (payload.data.weekMeta as unknown as { module: string }).module = "novel";
    expect(() => WeekGridResponseSchema.parse(payload)).toThrow();
  });

  test("rejects missing isUserAdjusted on item", () => {
    const bad = {
      eventId: "x",
      module: "anime",
      title: "x",
      occurAt: "2026-05-14T22:00:00.000Z",
      occurDate: "2026-05-14",
      source: "bangumi"
    };
    expect(() => WeekGridItemSchema.parse(bad)).toThrow();
  });
});

describe("getCalendarWeekGrid (service)", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    const client = await import("@/lib/api/client");
    (client.shouldUseBackendMainPath as ReturnType<typeof vi.fn>).mockReturnValue(true);
  });

  test("returns remote payload when backend available", async () => {
    const { fetchCalendarWeekGrid } = await import("@/modules/calendar/api/calendar-api");
    const { getCalendarWeekGrid } = await import("@/modules/calendar/services/calendar-service");
    const payload = buildValidPayload();
    (fetchCalendarWeekGrid as ReturnType<typeof vi.fn>).mockResolvedValue(payload);
    const result = await getCalendarWeekGrid("anime", "2026-W20");
    expect(result.data.days).toHaveLength(7);
    expect(result.data.weekMeta.weekKey).toBe("2026-W20");
  });

  test("falls back to seed when shouldUseBackendMainPath is false", async () => {
    const client = await import("@/lib/api/client");
    (client.shouldUseBackendMainPath as ReturnType<typeof vi.fn>).mockReturnValue(false);
    const { fetchCalendarWeekGrid } = await import("@/modules/calendar/api/calendar-api");
    const { getCalendarWeekGrid } = await import("@/modules/calendar/services/calendar-service");
    const result = await getCalendarWeekGrid("anime", "2026-W20");
    expect(result.data.days).toHaveLength(7);
    expect(result.data.weekMeta.weekKey).toBe("2026-W20");
    expect(fetchCalendarWeekGrid).not.toHaveBeenCalled();
  });

  test("falls back to seed on remote error", async () => {
    const { fetchCalendarWeekGrid } = await import("@/modules/calendar/api/calendar-api");
    const { getCalendarWeekGrid } = await import("@/modules/calendar/services/calendar-service");
    (fetchCalendarWeekGrid as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("offline"));
    const result = await getCalendarWeekGrid("anime", "2026-W20");
    expect(result.data.days).toHaveLength(7);
  });
});

describe("adjust/reset (service)", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    const client = await import("@/lib/api/client");
    (client.shouldUseBackendMainPath as ReturnType<typeof vi.fn>).mockReturnValue(true);
  });

  test("adjustCalendarEvent forwards eventId and occurAt", async () => {
    const api = await import("@/modules/calendar/api/calendar-api");
    const { adjustCalendarEvent } = await import("@/modules/calendar/services/calendar-service");
    (api.adjustCalendarEvent as ReturnType<typeof vi.fn>).mockResolvedValue({ eventId: "e1", adjusted: true });
    await adjustCalendarEvent("e1", "2026-05-14T22:00:00.000Z");
    expect(api.adjustCalendarEvent).toHaveBeenCalledWith("e1", "2026-05-14T22:00:00.000Z");
  });

  test("resetCalendarEvent forwards eventId", async () => {
    const api = await import("@/modules/calendar/api/calendar-api");
    const { resetCalendarEvent } = await import("@/modules/calendar/services/calendar-service");
    (api.resetCalendarEvent as ReturnType<typeof vi.fn>).mockResolvedValue({ eventId: "e1", reset: true });
    await resetCalendarEvent("e1");
    expect(api.resetCalendarEvent).toHaveBeenCalledWith("e1");
  });

  test("adjustCalendarEvent skips when offline", async () => {
    const client = await import("@/lib/api/client");
    (client.shouldUseBackendMainPath as ReturnType<typeof vi.fn>).mockReturnValue(false);
    const api = await import("@/modules/calendar/api/calendar-api");
    const { adjustCalendarEvent } = await import("@/modules/calendar/services/calendar-service");
    await adjustCalendarEvent("e1", "2026-05-14T22:00:00.000Z");
    expect(api.adjustCalendarEvent).not.toHaveBeenCalled();
  });
});

