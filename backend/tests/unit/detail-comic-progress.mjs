import test from "node:test";
import assert from "node:assert/strict";
import { DetailService } from "../../dist/modules/detail/services/detail.service.js";

function createService(repo) {
  return new DetailService(
    repo,
    { async getComicSourceAccount() { return null; } },
    { source: "mangadex", async listChapters() { return []; } }
  );
}

test("Detail comic progress hides generic one-chapter placeholders", async () => {
  const service = createService({
    getItem: async () => ({
      id: "item-1",
      module: "comic",
      title: "Copy Manga Item",
      subtitle: null,
      coverUrl: null,
      status: "planned",
      notes: null,
      favorite: true,
      source: "copy-manga",
      sourceItemId: "copy-manga-item",
      metadata: {
        chapters: {
          source: "copy-manga",
          total: 1,
          items: [{ id: "read", sort: 1, title: "開始閱讀" }]
        }
      }
    }),
    getProgress: async () => ({
      current: 0,
      total: 1,
      unit: "章",
      status: "planned",
      updatedAt: new Date("2026-06-05T00:00:00.000Z")
    }),
    getRating: async () => null,
    getMoments: async () => []
  });

  const detail = await service.getDetail("user-1", "comic", "item-1");

  assert.equal(detail.progressSummary, "0 章");
  assert.equal(detail.totalEpisodes, null);
});

test("Detail comic progress uses source current without inventing a total", async () => {
  const service = createService({
    getItem: async () => ({
      id: "item-1",
      module: "comic",
      title: "Copy Manga Item",
      subtitle: null,
      coverUrl: null,
      status: "in_progress",
      notes: null,
      favorite: true,
      source: "copy-manga",
      sourceItemId: "copy-manga-item",
      metadata: {
        sourceProgress: { current: 106 },
        chapters: {
          source: "copy-manga",
          total: 1,
          items: [{ id: "read", sort: 1, title: "開始閱讀" }]
        }
      }
    }),
    getProgress: async () => ({
      current: 1,
      total: 1,
      unit: "章",
      status: "in_progress",
      updatedAt: new Date("2026-06-05T00:00:00.000Z")
    }),
    getRating: async () => null,
    getMoments: async () => []
  });

  const detail = await service.getDetail("user-1", "comic", "item-1");

  assert.equal(detail.progressSummary, "106 章");
  assert.equal(detail.totalEpisodes, null);
  assert.deepEqual(detail.sourceProgress, {
    current: 106,
    unit: "章",
    chapterTitle: null,
    chapterId: null,
    updatedAt: null
  });
});
