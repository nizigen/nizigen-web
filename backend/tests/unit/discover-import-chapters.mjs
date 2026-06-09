import test from "node:test";
import assert from "node:assert/strict";
import { DiscoverService } from "../../dist/modules/discover/services/discover.service.js";

function adapter(source) {
  return {
    source,
    search: async () => ({ source, healthy: true, latencyMs: 0, hits: [] })
  };
}

function createService(repo) {
  const make = (source) => adapter(source);
  return new DiscoverService(
    repo,
    { increment: () => {} },
    make("bangumi"),
    make("anilist"),
    make("mikan"),
    make("dmhy"),
    make("bangumi-moe"),
    make("nyaa"),
    make("acg-rip"),
    make("gogoanime"),
    make("animepahe"),
    make("hianime"),
    make("allanime"),
    make("mangadex"),
    make("comick"),
    make("comic-walker"),
    make("shonen-jump-plus"),
    make("steam"),
    make("igdb"),
    make("vndb"),
    make("lightnovelpub"),
    make("image-search")
  );
}

test("comic import preloads Copy Manga chapters into metadata and progress total", async () => {
  const metadataPatches = [];
  const progressTotals = [];
  const repo = {
    findImportConflict: async () => null,
    importWithOutbox: async () => ({
      created: { id: "item-1" },
      record: { id: "record-1" }
    }),
    updateImportedMetadata: async (_ownerUserId, itemId, patch) => {
      metadataPatches.push({ itemId, patch });
    },
    upsertImportedProgressTotal: async (_ownerUserId, itemId, input) => {
      progressTotals.push({ itemId, input });
    }
  };
  const service = createService(repo);
  service.adaptersBySource["copy-manga"] = {
    source: "copy-manga",
    listChapters: async () => [
      { id: "chapter-2", sort: 2, title: "第 2 话", number: "2", updatedAt: "2026-06-02T00:00:00.000Z" },
      { id: "chapter-1", sort: 1, title: "第 1 话", number: "1", updatedAt: "2026-06-01T00:00:00.000Z" }
    ]
  };

  const result = await service.import("user-1", {
    module: "comic",
    source: "copy-manga",
    sourceItemId: "copy-manga-one-piece",
    payload: {
      title: "One Piece",
      meta: {}
    }
  });

  assert.equal(result.importedItemId, "item-1");
  assert.equal(metadataPatches.length, 1);
  assert.equal(metadataPatches[0].patch.chapters.total, 2);
  assert.equal(metadataPatches[0].patch.chapters.items[0].title, "第 1 话");
  assert.equal(progressTotals.length, 1);
  assert.deepEqual(progressTotals[0], {
    itemId: "item-1",
    input: { total: 2, unit: "章", status: "planned" }
  });
});

test("comic import uses source detail total when chapter list is unavailable", async () => {
  const metadataPatches = [];
  const progressTotals = [];
  const repo = {
    findImportConflict: async () => null,
    importWithOutbox: async () => ({
      created: { id: "item-1" },
      record: { id: "record-1" }
    }),
    updateImportedMetadata: async (_ownerUserId, itemId, patch) => {
      metadataPatches.push({ itemId, patch });
    },
    upsertImportedProgressTotal: async (_ownerUserId, itemId, input) => {
      progressTotals.push({ itemId, input });
    }
  };
  const service = createService(repo);
  service.adaptersBySource["copy-manga"] = {
    source: "copy-manga",
    listChapters: async () => [],
    getBySourceItemId: async () => ({
      meta: {
        chapterCount: 107,
        totalChapters: 107
      }
    })
  };

  await service.import("user-1", {
    module: "comic",
    source: "copy-manga",
    sourceItemId: "copy-manga-one-piece",
    payload: {
      title: "One Piece",
      meta: {
        sourceProgress: {
          current: 106,
          unit: "章"
        }
      }
    }
  });

  assert.equal(metadataPatches[0].patch.chapters.total, 107);
  assert.deepEqual(metadataPatches[0].patch.chapters.items, []);
  assert.deepEqual(progressTotals[0], {
    itemId: "item-1",
    input: { total: 107, unit: "章", status: "planned" }
  });
});

test("discover preview cache strips stale Copy Manga date summary and generic read entry", async () => {
  const repo = {
    getPreviewCache: async () => ({
      module: "comic",
      source: "copy-manga",
      sourceItemId: "copy-manga-one-piece",
      title: "One Piece",
      summary: "2026-06-04",
      tags: [],
      meta: {
        chapterCount: 32,
        totalChapters: 32,
        chapters: {
          source: "copy-manga",
          total: 1,
          items: [{ id: "read", sort: 1, title: "開始閱讀" }]
        }
      }
    })
  };
  const service = createService(repo);
  service.adaptersBySource["copy-manga"] = {
    source: "copy-manga",
    getBySourceItemId: async () => null,
    listFavorites: async () => ({
      source: "copy-manga",
      healthy: true,
      latencyMs: 0,
      hits: [
        {
          module: "comic",
          source: "copy-manga",
          sourceItemId: "copy-manga-one-piece",
          title: "One Piece"
        }
      ]
    })
  };

  const hit = await service.getPreviewItem("user-1", "comic", "copy-manga", "copy-manga-one-piece");

  assert.equal(hit.summary, null);
  assert.equal(hit.meta.chapters.total, 32);
  assert.deepEqual(hit.meta.chapters.items, []);
  assert.equal(hit.meta.chapterCount, 32);
  assert.equal(hit.meta.sourceFavorite.favorited, true);
});
