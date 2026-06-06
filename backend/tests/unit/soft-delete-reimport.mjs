import test from "node:test";
import assert from "node:assert/strict";
import { DetailRepository } from "../../dist/modules/detail/repositories/detail.repository.js";
import { DiscoverRepository } from "../../dist/modules/discover/repositories/discover.repository.js";

test("DetailRepository.createProgress restores a soft-deleted progress row", async () => {
  const calls = [];
  const repo = new DetailRepository({
    progressRecord: {
      findUnique: async () => ({ id: "progress-1" }),
      update: async (input) => {
        calls.push(input);
        return { id: "progress-1", updatedAt: new Date("2026-06-05T09:00:00Z") };
      },
      create: async () => {
        throw new Error("create should not be called");
      }
    }
  });

  const result = await repo.createProgress("user-1", "item-1", {
    current: 7,
    total: 12,
    unit: "章",
    status: "in_progress"
  });

  assert.equal(result.id, "progress-1");
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].where, { ownerUserId_itemId: { ownerUserId: "user-1", itemId: "item-1" } });
  assert.equal(calls[0].data.deletedAt, null);
  assert.equal(calls[0].data.current, 7);
});

test("DiscoverRepository.refreshImportedItem restores soft-deleted import records and content items", async () => {
  const contentUpdates = [];
  const recordUpdates = [];
  const repo = new DiscoverRepository({
    $transaction: async (fn) => fn({
      contentItem: {
        findFirst: async () => ({
          metadata: { stale: true },
          deletedAt: new Date("2026-06-01T00:00:00Z")
        }),
        updateMany: async (input) => {
          contentUpdates.push(input);
          return { count: 1 };
        }
      },
      discoverImportRecord: {
        updateMany: async (input) => {
          recordUpdates.push(input);
          return { count: 1 };
        }
      }
    })
  });

  await repo.refreshImportedItem("user-1", {
    itemId: "item-1",
    recordId: "record-1",
    module: "comic",
    payload: {
      title: "Restored Comic",
      meta: { sourceProgress: { current: 7 } }
    }
  });

  assert.equal(contentUpdates.length, 1);
  assert.equal(contentUpdates[0].data.deletedAt, null);
  assert.equal(contentUpdates[0].data.status, "planned");
  assert.deepEqual(contentUpdates[0].data.metadata, {
    stale: true,
    sourceProgress: { current: 7 }
  });
  assert.equal(recordUpdates.length, 1);
  assert.equal(recordUpdates[0].data.deletedAt, null);
  assert.equal(recordUpdates[0].data.importedItemId, "item-1");
});
