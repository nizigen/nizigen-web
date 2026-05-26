import test from "node:test";
import assert from "node:assert/strict";
import { estimateWatchDurationMinutes } from "../../dist/modules/dashboard/services/watch-duration.js";

test("estimateWatchDurationMinutes uses anime progress with default episode duration", () => {
  assert.equal(
    estimateWatchDurationMinutes({
      module: "anime",
      metadata: {},
      progress: { current: 3, unit: "episode" }
    }),
    72
  );
});

test("estimateWatchDurationMinutes reads anime duration metadata when available", () => {
  assert.equal(
    estimateWatchDurationMinutes({
      module: "anime",
      metadata: { bangumi: { durationMinutes: 30 } },
      progress: { current: 2, unit: "episode" }
    }),
    60
  );
});

test("estimateWatchDurationMinutes reads game playtime metadata", () => {
  assert.equal(
    estimateWatchDurationMinutes({
      module: "game",
      metadata: { playtimeMinutes: 185 },
      progress: null
    }),
    185
  );
});

test("estimateWatchDurationMinutes ignores unsupported modules", () => {
  assert.equal(
    estimateWatchDurationMinutes({
      module: "comic",
      metadata: { durationMinutes: 90 },
      progress: { current: 10, unit: "chapter" }
    }),
    0
  );
});
