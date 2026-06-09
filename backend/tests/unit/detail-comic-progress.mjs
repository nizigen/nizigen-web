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

test("Detail comic chapter navigation ignores generic read entry while keeping total", async () => {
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
        chapters: {
          source: "copy-manga",
          total: 23,
          items: [{ id: "read", sort: 1, title: "開始閱讀" }]
        }
      }
    }),
    getProgress: async () => ({
      current: 10,
      total: 23,
      unit: "章",
      status: "in_progress",
      updatedAt: new Date("2026-06-05T00:00:00.000Z")
    }),
    getRating: async () => null,
    getMoments: async () => []
  });

  const detail = await service.getDetail("user-1", "comic", "item-1");

  assert.equal(detail.progressSummary, "10/23 章");
  assert.equal(detail.totalEpisodes, 23);
  assert.deepEqual(detail.episodes, []);
});

test("Detail comic chapter navigation exposes source chapter ids for reader links", async () => {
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
        chapters: {
          source: "copy-manga",
          total: 2,
          items: [
            { id: "chapter-1", sort: 1, title: "第1話", updatedAt: "2026-06-01T00:00:00.000Z" },
            { id: "chapter-2", sort: 2, title: "第2話", updatedAt: "2026-06-02T00:00:00.000Z" }
          ]
        }
      }
    }),
    getProgress: async () => ({
      current: 1,
      total: 2,
      unit: "章",
      status: "in_progress",
      updatedAt: new Date("2026-06-05T00:00:00.000Z")
    }),
    getRating: async () => null,
    getMoments: async () => []
  });

  const detail = await service.getDetail("user-1", "comic", "item-1");

  assert.equal(detail.episodes[0].sourceChapterId, "chapter-1");
  assert.equal(detail.episodes[1].sourceChapterId, "chapter-2");
});

test("Detail comic summary ignores imported date-only notes", async () => {
  const service = createService({
    getItem: async () => ({
      id: "item-1",
      module: "comic",
      title: "Copy Manga Item",
      subtitle: null,
      coverUrl: null,
      status: "in_progress",
      notes: "2026-06-02",
      favorite: true,
      source: "copy-manga",
      sourceItemId: "copy-manga-item",
      metadata: {
        summary: "真正的漫画简介"
      }
    }),
    getProgress: async () => ({
      current: 1,
      total: 23,
      unit: "章",
      status: "in_progress",
      updatedAt: new Date("2026-06-05T00:00:00.000Z")
    }),
    getRating: async () => null,
    getMoments: async () => []
  });

  const detail = await service.getDetail("user-1", "comic", "item-1");

  assert.equal(detail.summary, "真正的漫画简介");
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

function createReaderProgressRepo({ existing }) {
  const captured = { create: null, patch: null };
  let progress = existing;
  const repo = {
    getItem: async () => ({ id: "item-1", module: "comic", status: "in_progress" }),
    getProgress: async () => progress,
    createProgress: async (_owner, _itemId, input) => {
      captured.create = input;
      progress = {
        id: "progress-1",
        ...input,
        updatedAt: new Date("2026-06-06T00:00:00.000Z")
      };
      return progress;
    },
    patchProgressWithLock: async (_owner, _itemId, input) => {
      captured.patch = input;
      progress = {
        ...progress,
        ...input,
        updatedAt: new Date("2026-06-06T01:00:00.000Z")
      };
      return { count: 1 };
    },
    patchItemStatus: async () => ({ count: 1 })
  };
  return { repo, captured };
}

test("patchProgress persists page/maxPage/chapterGroup on create", async () => {
  const { repo, captured } = createReaderProgressRepo({ existing: null });
  const service = createService(repo);

  await service.patchProgress("user-1", "comic", "item-1", {
    current: 3,
    unit: "章",
    status: "in_progress",
    expectedUpdatedAt: "2026-06-05T00:00:00.000Z",
    page: 12,
    maxPage: 40,
    chapterGroup: "default",
    readEpisodes: ["c-3"]
  });

  assert.equal(captured.create.page, 12);
  assert.equal(captured.create.maxPage, 40);
  assert.equal(captured.create.chapterGroup, "default");
  assert.deepEqual(captured.create.readEpisodes, ["c-3"]);
});

test("patchProgress persists page/maxPage/chapterGroup on update", async () => {
  const { repo, captured } = createReaderProgressRepo({
    existing: {
      id: "progress-1",
      current: 1,
      total: null,
      unit: "章",
      status: "in_progress",
      page: 1,
      maxPage: 10,
      chapterGroup: null,
      readEpisodesJson: ["c-1"],
      updatedAt: new Date("2026-06-05T00:00:00.000Z")
    }
  });
  const service = createService(repo);

  await service.patchProgress("user-1", "comic", "item-1", {
    current: 2,
    unit: "章",
    status: "in_progress",
    expectedUpdatedAt: "2026-06-05T00:00:00.000Z",
    page: 5,
    maxPage: 30,
    chapterGroup: "vol-2"
  });

  assert.equal(captured.patch.page, 5);
  assert.equal(captured.patch.maxPage, 30);
  assert.equal(captured.patch.chapterGroup, "vol-2");
});

test("patchProgress unions readEpisodes with existing stored set (no dup, stable order)", async () => {
  const { repo, captured } = createReaderProgressRepo({
    existing: {
      id: "progress-1",
      current: 1,
      total: null,
      unit: "章",
      status: "in_progress",
      readEpisodesJson: ["a", "b"],
      updatedAt: new Date("2026-06-05T00:00:00.000Z")
    }
  });
  const service = createService(repo);

  await service.patchProgress("user-1", "comic", "item-1", {
    current: 1,
    unit: "章",
    status: "in_progress",
    expectedUpdatedAt: "2026-06-05T00:00:00.000Z",
    readEpisodes: ["b", "c"]
  });

  assert.deepEqual(captured.patch.readEpisodes, ["a", "b", "c"]);
});

test("patchProgress omitting readEpisodes leaves the existing set unchanged", async () => {
  const { repo, captured } = createReaderProgressRepo({
    existing: {
      id: "progress-1",
      current: 1,
      total: null,
      unit: "章",
      status: "in_progress",
      readEpisodesJson: ["a", "b"],
      updatedAt: new Date("2026-06-05T00:00:00.000Z")
    }
  });
  const service = createService(repo);

  await service.patchProgress("user-1", "comic", "item-1", {
    current: 2,
    unit: "章",
    status: "in_progress",
    expectedUpdatedAt: "2026-06-05T00:00:00.000Z"
  });

  assert.equal(captured.patch.readEpisodes, undefined);
});

test("legacy progress write with none of the new fields still works", async () => {
  const { repo, captured } = createReaderProgressRepo({ existing: null });
  const service = createService(repo);

  await service.patchProgress("user-1", "comic", "item-1", {
    current: 5,
    unit: "章",
    status: "in_progress",
    expectedUpdatedAt: "2026-06-05T00:00:00.000Z"
  });

  assert.equal(captured.create.current, 5);
  assert.equal(captured.create.page, undefined);
  assert.equal(captured.create.maxPage, undefined);
  assert.equal(captured.create.chapterGroup, undefined);
  assert.equal(captured.create.readEpisodes, undefined);
});

test("getDetail surfaces reading position from progress record", async () => {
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
      metadata: {}
    }),
    getProgress: async () => ({
      current: 3,
      total: null,
      unit: "章",
      status: "in_progress",
      page: 7,
      maxPage: 20,
      chapterGroup: "default",
      readEpisodesJson: ["c-1", "c-2", "c-3"],
      updatedAt: new Date("2026-06-06T00:00:00.000Z")
    }),
    getRating: async () => null,
    getMoments: async () => []
  });

  const detail = await service.getDetail("user-1", "comic", "item-1");

  assert.deepEqual(detail.readingPosition, {
    page: 7,
    maxPage: 20,
    chapterGroup: "default",
    readEpisodes: ["c-1", "c-2", "c-3"]
  });
});
