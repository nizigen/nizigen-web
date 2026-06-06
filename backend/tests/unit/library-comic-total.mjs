import test from "node:test";
import assert from "node:assert/strict";
import { LibraryService } from "../../dist/modules/library/services/library.service.js";

function createService(repo, discoverRepo = { async getComicSourceAccount() { return null; } }) {
  return new LibraryService(repo, discoverRepo);
}

test("Library comic cards use chapter cache when progress total is zero", async () => {
  const service = createService({
    listByModule: async () => [
      {
        id: "item-1",
        module: "comic",
        title: "Copy Manga Item",
        status: "planned",
        coverUrl: null,
        metadata: { chapters: { total: 12 } },
        updatedAt: new Date("2026-06-05T00:00:00.000Z")
      }
    ],
    listRatings: async () => [],
    listProgress: async () => [
      {
        itemId: "item-1",
        current: 0,
        total: 0,
        unit: "章",
        status: "planned"
      }
    ]
  });

  const cards = await service.getModuleCards("user-1", "comic");

  assert.equal(cards[0].progressCurrent, 0);
  assert.equal(cards[0].progressTotal, 12);
  assert.equal(cards[0].totalEpisodes, 12);
});

test("Library cards expose subtitle, tags, and aliases for local search", async () => {
  const service = createService({
    listByModule: async () => [
      {
        id: "item-1",
        module: "comic",
        title: "戀愛從想要觸摸開始",
        subtitle: "尾田榮一郎",
        status: "planned",
        coverUrl: null,
        metadata: {
          tags: ["戀愛", "校園"],
          author: "尾田荣一郎",
          aliases: ["恋爱从想要触摸开始"]
        },
        updatedAt: new Date("2026-06-05T00:00:00.000Z")
      }
    ],
    listRatings: async () => [],
    listProgress: async () => []
  });

  const cards = await service.getModuleCards("user-1", "comic");

  assert.equal(cards[0].subtitle, "尾田榮一郎");
  assert.deepEqual(cards[0].tags, ["戀愛", "校園"]);
  assert.deepEqual(cards[0].aliases, ["尾田榮一郎", "尾田荣一郎", "恋爱从想要触摸开始"]);
});

test("Library comic cards do not turn source progress into total chapters", async () => {
  const service = createService({
    listByModule: async () => [
      {
        id: "item-1",
        module: "comic",
        title: "Copy Manga Item",
        status: "in_progress",
        coverUrl: null,
        metadata: {
          chapters: { total: 1, items: [{ title: "開始閱讀" }] },
          sourceProgress: { current: 106 }
        },
        updatedAt: new Date("2026-06-05T00:00:00.000Z")
      }
    ],
    listRatings: async () => [],
    listProgress: async () => [
      {
        itemId: "item-1",
        current: 1,
        total: 1,
        unit: "章",
        status: "in_progress"
      }
    ]
  });

  const cards = await service.getModuleCards("user-1", "comic");

  assert.equal(cards[0].progress, "106 章");
  assert.equal(cards[0].progressCurrent, 106);
  assert.equal(cards[0].progressTotal, null);
  assert.equal(cards[0].totalEpisodes, null);
});

test("Library comic cards hide generic one-chapter placeholders", async () => {
  const service = createService({
    listByModule: async () => [
      {
        id: "item-1",
        module: "comic",
        title: "Copy Manga Item",
        status: "planned",
        coverUrl: null,
        metadata: {
          chapters: { total: 1, items: [{ title: "開始閱讀" }] }
        },
        updatedAt: new Date("2026-06-05T00:00:00.000Z")
      }
    ],
    listRatings: async () => [],
    listProgress: async () => [
      {
        itemId: "item-1",
        current: 0,
        total: 1,
        unit: "章",
        status: "planned"
      }
    ]
  });

  const cards = await service.getModuleCards("user-1", "comic");

  assert.equal(cards[0].progress, "0 章");
  assert.equal(cards[0].progressTotal, null);
  assert.equal(cards[0].totalEpisodes, null);
});

test("Library comic cards hide progress totals derived from source current", async () => {
  const service = createService({
    listByModule: async () => [
      {
        id: "item-1",
        module: "comic",
        title: "Copy Manga Item",
        status: "in_progress",
        coverUrl: null,
        metadata: {
          chapters: { total: 106, items: [] },
          sourceProgress: { current: 106 }
        },
        updatedAt: new Date("2026-06-05T00:00:00.000Z")
      }
    ],
    listRatings: async () => [],
    listProgress: async () => [
      {
        itemId: "item-1",
        current: 1,
        total: 1,
        unit: "章",
        status: "in_progress"
      }
    ]
  });

  const cards = await service.getModuleCards("user-1", "comic");

  assert.equal(cards[0].progress, "106 章");
  assert.equal(cards[0].progressCurrent, 106);
  assert.equal(cards[0].progressTotal, null);
  assert.equal(cards[0].totalEpisodes, null);
});

test("Library comic cards backfill missing Copy Manga totals from source detail", async () => {
  const patches = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    results: {
      comic: {
        path_word: "haimiya",
        name: "灰宮學姐可怕但又很可愛"
      },
      groups: {
        default: { name: "Default", path_word: "default", count: 22 }
      }
    }
  }), { status: 200 });
  const service = createService({
    listByModule: async () => [
      {
        id: "item-1",
        module: "comic",
        title: "灰宮學姐可怕但又很可愛",
        status: "planned",
        source: "copy-manga",
        sourceItemId: "copy-manga-haimiya",
        coverUrl: null,
        metadata: {
          chapters: { total: 1, items: [{ title: "開始閱讀" }] }
        },
        updatedAt: new Date("2026-06-05T00:00:00.000Z")
      }
    ],
    listRatings: async () => [],
    listProgress: async () => [
      {
        itemId: "item-1",
        current: 0,
        total: 1,
        unit: "章",
        status: "planned"
      }
    ],
    patchItemMetadata: async (_ownerUserId, itemId, patch) => {
      patches.push({ itemId, patch });
    }
  });

  try {
    const cards = await service.getModuleCards("user-1", "comic");

    assert.equal(cards[0].progress, "0/22 章");
    assert.equal(cards[0].progressTotal, 22);
    assert.equal(cards[0].totalEpisodes, 22);
    assert.equal(patches[0].itemId, "item-1");
    assert.equal(patches[0].patch.chapterCount, 22);
    assert.equal(patches[0].patch.totalChapters, 22);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Library folders expose source sync binding metadata", async () => {
  const now = new Date("2026-06-05T00:00:00.000Z");
  const service = createService({
    listFolders: async () => ({
      folders: [
        {
          id: "folder-1",
          module: "comic",
          name: "Reading",
          parentId: null,
          coverItemId: null,
          sourceSyncJson: {
            source: "jm",
            sourceFolderId: "7",
            sourceFolderName: "Reading Remote",
            pageLimit: 5,
            boundAt: "2026-06-05T00:00:00.000Z",
            lastSyncedAt: null,
            syncHistory: [
              {
                syncedAt: "2026-06-05T01:00:00.000Z",
                createdCount: 1,
                existingCount: 2,
                failedCount: 0,
                progressSyncedCount: 1,
                itemCount: 3
              }
            ]
          },
          createdAt: now,
          updatedAt: now
        }
      ],
      counts: [{ folderId: "folder-1", _count: { itemId: 3 } }]
    })
  });

  const folders = await service.listFolders("user-1", "comic");

  assert.deepEqual(folders[0].sourceSync, {
    source: "jm",
    sourceFolderId: "7",
    sourceFolderName: "Reading Remote",
    pageLimit: 5,
    boundAt: "2026-06-05T00:00:00.000Z",
    lastSyncedAt: null,
    syncHistory: [
      {
        syncedAt: "2026-06-05T01:00:00.000Z",
        createdCount: 1,
        existingCount: 2,
        failedCount: 0,
        progressSyncedCount: 1,
        itemCount: 3
      }
    ]
  });
  assert.equal(folders[0].itemCount, 3);
});

test("Library folder source sync binding is normalized before saving", async () => {
  const writes = [];
  const now = new Date("2026-06-05T00:00:00.000Z");
  const service = createService({
    getFolderSourceSync: async () => null,
    updateFolderSourceSync: async (_ownerUserId, _module, folderId, sourceSync) => {
      writes.push({ folderId, sourceSync });
      return {
        id: folderId,
        module: "comic",
        name: "Reading",
        parentId: null,
        coverItemId: null,
        sourceSyncJson: sourceSync,
        createdAt: now,
        updatedAt: now
      };
    }
  });

  const folder = await service.bindFolderSourceSync("user-1", "comic", "folder-1", {
    source: "jm",
    sourceFolderId: "7",
    sourceFolderName: " Reading Remote ",
    pageLimit: 99
  });

  assert.equal(writes[0].folderId, "folder-1");
  assert.equal(writes[0].sourceSync.source, "jm");
  assert.equal(writes[0].sourceSync.sourceFolderId, "7");
  assert.equal(writes[0].sourceSync.sourceFolderName, "Reading Remote");
  assert.equal(writes[0].sourceSync.pageLimit, 20);
  assert.equal(folder.sourceSync.pageLimit, 20);
});

test("Library folder source sync timestamp update keeps original binding time", async () => {
  const writes = [];
  const now = new Date("2026-06-05T00:00:00.000Z");
  const service = createService({
    getFolderSourceSync: async () => ({
      source: "jm",
      sourceFolderId: "7",
      sourceFolderName: "Reading Remote",
      pageLimit: 5,
      boundAt: "2026-06-05T00:00:00.000Z",
      lastSyncedAt: null
    }),
    updateFolderSourceSync: async (_ownerUserId, _module, folderId, sourceSync) => {
      writes.push({ folderId, sourceSync });
      return {
        id: folderId,
        module: "comic",
        name: "Reading",
        parentId: null,
        coverItemId: null,
        sourceSyncJson: sourceSync,
        createdAt: now,
        updatedAt: now
      };
    }
  });

  const folder = await service.bindFolderSourceSync("user-1", "comic", "folder-1", {
    source: "jm",
    sourceFolderId: "7",
    sourceFolderName: "Reading Remote",
    pageLimit: 5,
    lastSyncedAt: "2026-06-05T09:30:00.000Z"
  });

  assert.equal(writes[0].sourceSync.boundAt, "2026-06-05T00:00:00.000Z");
  assert.equal(writes[0].sourceSync.lastSyncedAt, "2026-06-05T09:30:00.000Z");
  assert.equal(folder.sourceSync.boundAt, "2026-06-05T00:00:00.000Z");
  assert.equal(folder.sourceSync.lastSyncedAt, "2026-06-05T09:30:00.000Z");
});

test("Library folder source sync timestamp update appends sync history", async () => {
  const writes = [];
  const now = new Date("2026-06-05T00:00:00.000Z");
  const service = createService({
    getFolderSourceSync: async () => ({
      source: "jm",
      sourceFolderId: "7",
      sourceFolderName: "Reading Remote",
      pageLimit: 5,
      boundAt: "2026-06-05T00:00:00.000Z",
      lastSyncedAt: "2026-06-05T01:00:00.000Z",
      syncHistory: [
        {
          syncedAt: "2026-06-05T01:00:00.000Z",
          createdCount: 1,
          existingCount: 0,
          failedCount: 0,
          progressSyncedCount: 1,
          itemCount: 1
        }
      ]
    }),
    updateFolderSourceSync: async (_ownerUserId, _module, folderId, sourceSync) => {
      writes.push({ folderId, sourceSync });
      return {
        id: folderId,
        module: "comic",
        name: "Reading",
        parentId: null,
        coverItemId: null,
        sourceSyncJson: sourceSync,
        createdAt: now,
        updatedAt: now
      };
    }
  });

  const folder = await service.bindFolderSourceSync("user-1", "comic", "folder-1", {
    source: "jm",
    sourceFolderId: "7",
    sourceFolderName: "Reading Remote",
    pageLimit: 5,
    lastSyncedAt: "2026-06-05T09:30:00.000Z",
    lastSyncSummary: {
      createdCount: 2,
      existingCount: 3,
      failedCount: 1,
      progressSyncedCount: 4,
      itemCount: 6
    }
  });

  assert.equal(writes[0].sourceSync.syncHistory.length, 2);
  assert.deepEqual(writes[0].sourceSync.syncHistory[0], {
    syncedAt: "2026-06-05T09:30:00.000Z",
    createdCount: 2,
    existingCount: 3,
    failedCount: 1,
    progressSyncedCount: 4,
    itemCount: 6
  });
  assert.equal(folder.sourceSync.syncHistory[1].syncedAt, "2026-06-05T01:00:00.000Z");
});
