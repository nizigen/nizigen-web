import { describe, expect, test } from "vitest";
import {
  formatIsoWeek,
  getCurrentIsoWeek,
  getDayOfWeekKey,
  getWeekRange,
  parseIsoWeek
} from "@/lib/date/iso-week";

describe("iso-week", () => {
  test("formatIsoWeek returns YYYY-Www for a date", () => {
    // 2026-05-14 is a Thursday in ISO week 2026-W20
    expect(formatIsoWeek(new Date("2026-05-14T12:00:00Z"))).toBe("2026-W20");
  });

  test("parseIsoWeek returns Monday-start range", () => {
    const { startDate, endDate } = parseIsoWeek("2026-W20");
    expect(startDate).toBe("2026-05-11");
    expect(endDate).toBe("2026-05-17");
  });

  test("getWeekRange yields 7 consecutive YYYY-MM-DD dates Mon -> Sun", () => {
    const dates = getWeekRange("2026-W20");
    expect(dates).toEqual([
      "2026-05-11",
      "2026-05-12",
      "2026-05-13",
      "2026-05-14",
      "2026-05-15",
      "2026-05-16",
      "2026-05-17"
    ]);
  });

  test("getDayOfWeekKey maps date string to mon..sun", () => {
    expect(getDayOfWeekKey("2026-05-11")).toBe("mon");
    expect(getDayOfWeekKey("2026-05-12")).toBe("tue");
    expect(getDayOfWeekKey("2026-05-14")).toBe("thu");
    expect(getDayOfWeekKey("2026-05-17")).toBe("sun");
  });

  test("getCurrentIsoWeek returns a YYYY-Www string for now()", () => {
    expect(getCurrentIsoWeek()).toMatch(/^\d{4}-W\d{2}$/);
  });

  test("parseIsoWeek throws for malformed input", () => {
    expect(() => parseIsoWeek("not-a-week")).toThrow();
    expect(() => parseIsoWeek("2026-20")).toThrow();
    expect(() => parseIsoWeek("")).toThrow();
  });

  test("formatIsoWeek pads single-digit weeks", () => {
    // 2026-01-05 is the Monday of ISO week 2026-W02
    expect(formatIsoWeek(new Date("2026-01-05T12:00:00Z"))).toBe("2026-W02");
  });
});
