import test from "node:test";
import assert from "node:assert/strict";
import { readCalendarScheduleMeta } from "../../dist/modules/discover/services/calendar-schedule-meta.js";

test("readCalendarScheduleMeta reads valid next airing metadata", () => {
  const result = readCalendarScheduleMeta({
    nextAiringEpisode: {
      occurAt: "2026-05-22T12:30:00.000Z",
      episodeNumber: 7,
      episodeLabel: "第 7 话",
      provider: "anilist"
    }
  });

  assert.deepEqual(result, {
    occurAt: "2026-05-22T12:30:00.000Z",
    episodeNumber: 7,
    episodeLabel: "第 7 话",
    provider: "anilist"
  });
});

test("readCalendarScheduleMeta ignores missing or invalid schedule data", () => {
  assert.equal(readCalendarScheduleMeta({}), null);
  assert.equal(readCalendarScheduleMeta({ nextAiringEpisode: { occurAt: "soon" } }), null);
});

test("readCalendarScheduleMeta maps comic update metadata", () => {
  const meta = {
    datetimeUpdated: "2026-05-25",
    lastChapter: "第28.5话",
    sourceProvider: "copy-manga"
  };
  assert.equal(readCalendarScheduleMeta(meta), null);
  const result = readCalendarScheduleMeta(meta, { sourceUpdates: true });

  assert.deepEqual(result, {
    occurAt: "2026-05-25T00:00:00.000Z",
    episodeLabel: "第28.5话",
    provider: "copy-manga"
  });
});

test("readCalendarScheduleMeta maps latest synced comic chapter", () => {
  const result = readCalendarScheduleMeta({
    sourceProvider: "mangadex",
    chapters: {
      source: "mangadex",
      items: [
        {
          id: "chapter-1",
          sort: 1,
          title: "旧话",
          updatedAt: "2026-05-24T08:00:00.000Z"
        },
        {
          id: "chapter-2",
          sort: 2,
          title: "新话",
          titleNormalized: {
            label: "第2话",
            normalizedTitle: "新话",
            aliases: []
          },
          updatedAt: "2026-05-26T10:30:00.000Z"
        }
      ]
    }
  }, { sourceUpdates: true });

  assert.deepEqual(result, {
    occurAt: "2026-05-26T10:30:00.000Z",
    episodeLabel: "第2话",
    provider: "mangadex"
  });
});
