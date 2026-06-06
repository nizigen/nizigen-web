import test from "node:test";
import assert from "node:assert/strict";
import { LibraryService } from "../../dist/modules/library/services/library.service.js";

function createService(repo, discoverRepo = { async getComicSourceAccount() { return null; } }) {
  return new LibraryService(repo, discoverRepo);
}

test("Library batch source refresh updates selected items and preserves reading progress", async () => {
  const patches = [];
  let progressTouched = false;
  const service = createService({
    listItemsByIds: async (_owner, _module, ids) =>
      ids.map((id) => ({
        id,
        module: "comic",
        title: `Old ${id}`,
        source: "copy-manga",
        sourceItemId: `cm-${id}`,
        metadata: { tags: ["旧标签"] }
      })),
    patchItemSourceMetadata: async (_owner, itemId, input) => {
      patches.push({ itemId, input });
    },
    // Progress writers must never be touched by a metadata refresh.
    upsertProgress: async () => {
      progressTouched = true;
    },
    patchProgress: async () => {
      progressTouched = true;
    }
  });
  service.comicDetailAdapters = {
    "copy-manga": {
      getBySourceItemId: async ({ sourceItemId }) => ({
        module: "comic",
        source: "copy-manga",
        sourceItemId,
        title: `新标题 ${sourceItemId}`,
        subtitle: "新作者",
        coverUrl: `${sourceItemId}.jpg`,
        tags: ["新标签"],
        meta: { author: "新作者" }
      })
    }
  };

  const summary = await service.refreshItemsSourceMetadata("user-1", "comic", ["id-1", "id-2"]);

  assert.equal(summary.requestedCount, 2);
  assert.equal(summary.itemCount, 2);
  assert.equal(summary.refreshedCount, 2);
  assert.equal(summary.skippedCount, 0);
  assert.equal(summary.failedCount, 0);
  assert.equal(patches.length, 2);
  assert.equal(patches[0].input.title, "新标题 cm-id-1");
  assert.equal(patches[0].input.coverUrl, "cm-id-1.jpg");
  assert.deepEqual(patches[0].input.metadata.tags, ["旧标签", "新标签"]);
  assert.equal(progressTouched, false);
  // The source-metadata patch must not carry any progress fields.
  assert.equal("current" in patches[0].input, false);
  assert.equal("status" in patches[0].input, false);
});

test("Library batch source refresh skips items without a usable comic source adapter", async () => {
  const patches = [];
  const service = createService({
    listItemsByIds: async () => [
      { id: "id-1", module: "comic", title: "A", source: "copy-manga", sourceItemId: "cm-1", metadata: {} },
      { id: "id-2", module: "comic", title: "B", source: null, sourceItemId: null, metadata: {} },
      { id: "id-3", module: "comic", title: "C", source: "no-adapter-src", sourceItemId: "x", metadata: {} }
    ],
    patchItemSourceMetadata: async (_owner, itemId, input) => {
      patches.push({ itemId, input });
    }
  });
  service.comicDetailAdapters = {
    "copy-manga": {
      getBySourceItemId: async ({ sourceItemId }) => ({ module: "comic", source: "copy-manga", sourceItemId, title: "新A" })
    }
  };

  const summary = await service.refreshItemsSourceMetadata("user-1", "comic", ["id-1", "id-2", "id-3"]);

  assert.equal(summary.refreshedCount, 1);
  assert.equal(summary.skippedCount, 2);
  assert.equal(summary.failedCount, 0);
  assert.equal(patches.length, 1);
  assert.equal(patches[0].itemId, "id-1");
});

test("Library batch source refresh reports failures in user language without raw error codes", async () => {
  const service = createService({
    listItemsByIds: async () => [
      { id: "id-1", module: "comic", title: "拉不到的作品", source: "copy-manga", sourceItemId: "cm-1", metadata: {} }
    ],
    patchItemSourceMetadata: async () => {
      throw new Error("patch should not run when the source detail is missing");
    }
  });
  service.comicDetailAdapters = {
    "copy-manga": {
      getBySourceItemId: async () => {
        throw new Error("HTTP_500 upstream blew up");
      }
    }
  };

  const summary = await service.refreshItemsSourceMetadata("user-1", "comic", ["id-1"]);

  assert.equal(summary.refreshedCount, 0);
  assert.equal(summary.failedCount, 1);
  assert.equal(summary.failures[0].title, "拉不到的作品");
  assert.equal(summary.failures[0].reason, "来源详情暂时拉不到");
  assert.equal(/HTTP|500|error/i.test(summary.failures[0].reason), false);
});

test("Library batch source refresh dedupes and trims ids before loading items", async () => {
  let receivedIds = null;
  const service = createService({
    listItemsByIds: async (_owner, _module, ids) => {
      receivedIds = ids;
      return [];
    }
  });

  const summary = await service.refreshItemsSourceMetadata("user-1", "comic", ["id-1", "id-1", "id-2", " ", ""]);

  assert.deepEqual(receivedIds, ["id-1", "id-2"]);
  assert.equal(summary.requestedCount, 2);
  assert.equal(summary.itemCount, 0);
  assert.equal(summary.refreshedCount, 0);
});

test("Library batch source refresh skips non-comic modules", async () => {
  const patches = [];
  const service = createService({
    listItemsByIds: async (_owner, _module, ids) =>
      ids.map((id) => ({ id, module: "novel", title: id, source: "copy-manga", sourceItemId: `n-${id}`, metadata: {} })),
    patchItemSourceMetadata: async (_owner, itemId, input) => {
      patches.push({ itemId, input });
    }
  });
  service.comicDetailAdapters = {
    "copy-manga": { getBySourceItemId: async () => ({ title: "x" }) }
  };

  const summary = await service.refreshItemsSourceMetadata("user-1", "novel", ["id-1", "id-2"]);

  assert.equal(summary.refreshedCount, 0);
  assert.equal(summary.skippedCount, 2);
  assert.equal(patches.length, 0);
});
