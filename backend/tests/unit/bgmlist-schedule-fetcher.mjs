import test from "node:test";
import assert from "node:assert/strict";
import { nextWeeklyOccurrence, parseWeeklySeed } from "../../dist/modules/discover/services/bgmlist-schedule-fetcher.js";

test("parseWeeklySeed accepts recurrence form", () => {
  const seed = parseWeeklySeed("R/2026-05-22T14:15:00.000Z/P7D");
  assert.ok(seed);
  assert.equal(seed?.toISOString(), "2026-05-22T14:15:00.000Z");
});

test("nextWeeklyOccurrence keeps weekly cadence", () => {
  const seed = new Date("2026-05-15T14:15:00.000Z");
  const next = nextWeeklyOccurrence(seed, new Date("2026-05-22T10:00:00.000Z"));
  assert.equal(next, "2026-05-22T14:15:00.000Z");
});
