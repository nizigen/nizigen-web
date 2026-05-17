import { describe, expect, test } from "vitest";
import {
  WeekGridResponseSchema,
  WeekGridItemSchema,
  type WeekGridResponse
} from "@/modules/calendar/types/week-grid";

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
