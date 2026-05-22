import test from "node:test";
import assert from "node:assert/strict";
import { CalendarService } from "../../dist/modules/calendar/services/calendar.service.js";

test("CalendarService builds week grid from content item schedule metadata", async () => {
  const repo = {
    findScheduledItems: async () => [
      {
        id: "11111111-1111-4111-8111-111111111111",
        module: "anime",
        title: "Metadata Anime",
        coverUrl: "https://example.test/cover.jpg",
        source: "bangumi",
        status: "in_progress",
        progressRecords: [],
        metadata: {
          nextAiringEpisode: {
            occurAt: "2026-05-22T14:30:00.000Z",
            episodeLabel: "第 8 话",
            provider: "bgmlist:gamer",
            recurrence: "R/2026-05-22T14:30:00.000Z/P7D"
          }
        }
      }
    ]
  };
  const service = new CalendarService(repo);

  const result = await service.aggregateWeekGrid({
    ownerUserId: "owner",
    module: "anime",
    weekKey: "2026-W21"
  });

  const items = result.data.days.flatMap((day) => day.items);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "Metadata Anime");
  assert.equal(items[0].eventId, "item-11111111-1111-4111-8111-111111111111");
  assert.equal(items[0].scheduleProvider, "bgmlist:gamer");
});
