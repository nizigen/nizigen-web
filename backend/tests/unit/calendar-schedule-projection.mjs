import test from "node:test";
import assert from "node:assert/strict";
import {
  projectCalendarOccurrence,
  projectCalendarOccurrenceInRange
} from "../../dist/modules/calendar/services/calendar-schedule-projection.js";

test("projectCalendarOccurrence prefers recurrence when event is not user adjusted", () => {
  const projected = projectCalendarOccurrence({
    occurAt: "2026-05-22T14:15:00.000Z",
    recurrence: "R/2026-05-15T14:15:00.000Z/P7D",
    isUserAdjusted: false,
    now: new Date("2026-05-22T10:00:00.000Z")
  });

  assert.equal(projected.occurAt, "2026-05-22T14:15:00.000Z");
  assert.equal(projected.occurDate, "2026-05-22");
});

test("projectCalendarOccurrence keeps manual adjustment intact", () => {
  const projected = projectCalendarOccurrence({
    occurAt: "2026-05-22T14:15:00.000Z",
    recurrence: "R/2026-05-15T14:15:00.000Z/P7D",
    isUserAdjusted: true,
    now: new Date("2026-05-22T10:00:00.000Z")
  });

  assert.equal(projected.occurAt, "2026-05-22T14:15:00.000Z");
  assert.equal(projected.occurDate, "2026-05-22");
});

test("projectCalendarOccurrenceInRange projects recurrence into requested week", () => {
  const projected = projectCalendarOccurrenceInRange({
    occurAt: "2026-05-15T14:15:00.000Z",
    recurrence: "R/2026-05-15T14:15:00.000Z/P7D",
    startDate: "2026-05-18",
    endDate: "2026-05-24"
  });

  assert.equal(projected?.occurAt, "2026-05-22T14:15:00.000Z");
  assert.equal(projected?.occurDate, "2026-05-22");
});

test("projectCalendarOccurrenceInRange projects later requested week", () => {
  const projected = projectCalendarOccurrenceInRange({
    occurAt: "2026-05-15T14:15:00.000Z",
    recurrence: "R/2026-05-15T14:15:00.000Z/P7D",
    startDate: "2026-05-25",
    endDate: "2026-05-31"
  });

  assert.equal(projected?.occurAt, "2026-05-29T14:15:00.000Z");
  assert.equal(projected?.occurDate, "2026-05-29");
});

test("projectCalendarOccurrenceInRange returns null when requested week is before seed", () => {
  const projected = projectCalendarOccurrenceInRange({
    occurAt: "2026-05-22T14:15:00.000Z",
    recurrence: "R/2026-05-22T14:15:00.000Z/P7D",
    startDate: "2026-05-11",
    endDate: "2026-05-17"
  });

  assert.equal(projected, null);
});
