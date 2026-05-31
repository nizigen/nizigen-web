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
  assert.equal(result.data.notifications.total, 1);
  assert.equal(result.data.notifications.items[0].coverUrl, "https://example.test/cover.jpg");
  assert.equal(result.data.notifications.items[0].message, "Metadata Anime 更新到 第 8 话");
});

test("CalendarService shows comic source update metadata on its update week", async () => {
  const repo = {
    findScheduledItems: async () => [
      {
        id: "22222222-2222-4222-8222-222222222222",
        module: "comic",
        title: "Copy Manga Comic",
        coverUrl: "https://example.test/comic.jpg",
        source: "copy-manga",
        status: "in_progress",
        progressRecords: [],
        metadata: {
          datetimeUpdated: "2026-05-25",
          lastChapter: "第28.5话",
          sourceProvider: "copy-manga"
        }
      }
    ]
  };
  const service = new CalendarService(repo);

  const result = await service.aggregateWeekGrid({
    ownerUserId: "owner",
    module: "comic",
    weekKey: "2026-W22"
  });

  const items = result.data.days.flatMap((day) => day.items);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "Copy Manga Comic");
  assert.equal(items[0].occurDate, "2026-05-25");
  assert.equal(items[0].episodeLabel, "第28.5话");
  assert.equal(items[0].scheduleProvider, "copy-manga");
  assert.equal(items[0].recurrence, undefined);
  assert.equal(result.data.notifications.total, 1);
  assert.equal(result.data.notifications.unread, 1);
  assert.equal(result.data.notifications.items[0].message, "Copy Manga Comic 更新到 第28.5话");
});
