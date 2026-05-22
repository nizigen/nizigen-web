import test from "node:test";
import assert from "node:assert/strict";
import { readCalendarScheduleMeta } from "../../dist/modules/discover/services/calendar-schedule-meta.js";

test("readCalendarScheduleMeta reads next airing metadata from Bangumi cache", () => {
  const result = readCalendarScheduleMeta({
    nextAiringEpisode: {
      occurAt: "2026-05-22T12:30:00.000Z",
      episodeNumber: 7,
      episodeLabel: "第 7 话",
      provider: "bgmlist:gamer"
    }
  });

  assert.deepEqual(result, {
    occurAt: "2026-05-22T12:30:00.000Z",
    episodeNumber: 7,
    episodeLabel: "第 7 话",
    provider: "bgmlist:gamer"
  });
});
