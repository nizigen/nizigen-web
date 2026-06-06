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

test("CalendarService projects latest synced comic chapter into the comic week grid", async () => {
  const repo = {
    findScheduledItems: async () => [
      {
        id: "33333333-3333-4333-8333-333333333333",
        module: "comic",
        title: "Synced Chapter Comic",
        coverUrl: "https://example.test/synced.jpg",
        source: "mangadex",
        status: "in_progress",
        progressRecords: [],
        metadata: {
          chapters: {
            source: "mangadex",
            syncedAt: "2026-05-27T12:00:00.000Z",
            total: 2,
            items: [
              {
                id: "chapter-old",
                sort: 1,
                title: "旧话",
                updatedAt: "2026-05-20T10:00:00.000Z"
              },
              {
                id: "chapter-new",
                sort: 2,
                title: "新话",
                titleNormalized: {
                  number: "2",
                  label: "第2话",
                  normalizedTitle: "新话",
                  aliases: []
                },
                updatedAt: "2026-05-27T12:00:00.000Z"
              }
            ]
          }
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
  assert.equal(items[0].title, "Synced Chapter Comic");
  assert.equal(items[0].occurDate, "2026-05-27");
  assert.equal(items[0].episodeLabel, "第2话");
  assert.equal(items[0].scheduleProvider, "mangadex");
  assert.equal(result.data.notifications.items[0].message, "Synced Chapter Comic 更新到 第2话");
});

test("CalendarService refreshes comic chapters into calendar metadata", async () => {
  const patches = [];
  const repo = {
    findScheduledItems: async () => [
      {
        id: "44444444-4444-4444-8444-444444444444",
        module: "comic",
        title: "Refreshable Comic",
        coverUrl: null,
        source: "mangadex",
        sourceItemId: "mangadex-11111111-1111-4111-8111-111111111111",
        status: "in_progress",
        progressRecords: [],
        metadata: {}
      }
    ],
    patchItemMetadata: async (_ownerUserId, itemId, patch) => {
      patches.push({ itemId, patch });
      return { count: 1 };
    }
  };
  const mangadex = {
    source: "mangadex",
    listChapters: async () => [
      {
        id: "chapter-1",
        sort: 1,
        title: "旧话",
        updatedAt: "2026-05-20T10:00:00.000Z"
      },
      {
        id: "chapter-2",
        sort: 2,
        title: "新话",
        number: "2",
        updatedAt: "2026-05-28T10:00:00.000Z"
      }
    ]
  };
  const service = new CalendarService(repo, undefined, mangadex);

  const result = await service.refreshComicUpdates("owner");

  assert.deepEqual(result, {
    checked: 1,
    refreshed: 1,
    unsupported: 0,
    failed: 0
  });
  assert.equal(patches.length, 1);
  assert.equal(patches[0].itemId, "44444444-4444-4444-8444-444444444444");
  assert.equal(patches[0].patch.datetimeUpdated, "2026-05-28T10:00:00.000Z");
  assert.equal(patches[0].patch.lastChapter, "第 2 话");
  assert.equal(patches[0].patch.sourceProvider, "mangadex");
  assert.equal(patches[0].patch.chapters.total, 2);
  assert.equal(patches[0].patch.chapters.pageSize, 100);
});
