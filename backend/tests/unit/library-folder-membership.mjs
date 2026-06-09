import test from "node:test";
import assert from "node:assert/strict";
import { LibraryService } from "../../dist/modules/library/services/library.service.js";

function createService(repo) {
  return new LibraryService(repo, { async getComicSourceAccount() { return null; } });
}

test("Library item folders expose current item membership", async () => {
  const now = new Date("2026-06-05T00:00:00.000Z");
  const service = createService({
    listFolders: async () => ({
      folders: [
        {
          id: "folder-1",
          module: "comic",
          name: "追更",
          parentId: null,
          coverItemId: null,
          sourceSyncJson: null,
          createdAt: now,
          updatedAt: now
        },
        {
          id: "folder-2",
          module: "comic",
          name: "完结",
          parentId: null,
          coverItemId: null,
          sourceSyncJson: null,
          createdAt: now,
          updatedAt: now
        }
      ],
      counts: [
        { folderId: "folder-1", _count: { itemId: 3 } },
        { folderId: "folder-2", _count: { itemId: 1 } }
      ]
    }),
    listItemFolderIds: async (_ownerUserId, _module, itemId) => {
      assert.equal(itemId, "item-1");
      return ["folder-1", "folder-2"];
    }
  });

  const folders = await service.listItemFolders("user-1", "comic", "item-1");

  assert.equal(folders[0].containsItem, true);
  assert.equal(folders[1].containsItem, true);
  assert.equal(folders[0].itemCount, 3);
});

test("Library item folder removal delegates to the repository", async () => {
  const calls = [];
  const service = createService({
    removeItemFromFolder: async (ownerUserId, module, folderId, itemId) => {
      calls.push({ ownerUserId, module, folderId, itemId });
      return { removed: 1 };
    }
  });

  const result = await service.removeItemFromFolder("user-1", "comic", "folder-1", "item-1");

  assert.deepEqual(result, { removed: 1 });
  assert.deepEqual(calls[0], {
    ownerUserId: "user-1",
    module: "comic",
    folderId: "folder-1",
    itemId: "item-1"
  });
});

test("Library adding items to a folder preserves multi-folder membership semantics", async () => {
  const calls = [];
  const service = createService({
    moveItemsToFolder: async (ownerUserId, module, folderId, itemIds) => {
      calls.push({ ownerUserId, module, folderId, itemIds });
      return { moved: itemIds.length };
    }
  });

  const result = await service.moveItemsToFolder("user-1", "comic", "folder-2", ["item-1", "item-2"]);

  assert.deepEqual(result, { moved: 2 });
  assert.deepEqual(calls[0], {
    ownerUserId: "user-1",
    module: "comic",
    folderId: "folder-2",
    itemIds: ["item-1", "item-2"]
  });
});

test("Library folder manual reorder delegates only folder item order", async () => {
  const calls = [];
  const service = createService({
    reorderFolderItems: async (ownerUserId, module, folderId, itemIds) => {
      calls.push({ ownerUserId, module, folderId, itemIds });
      return { updated: itemIds.length, itemIds };
    }
  });

  const result = await service.reorderFolderItems("user-1", "comic", "folder-2", ["item-2", "item-1"]);

  assert.deepEqual(result, { updated: 2, itemIds: ["item-2", "item-1"] });
  assert.deepEqual(calls[0], {
    ownerUserId: "user-1",
    module: "comic",
    folderId: "folder-2",
    itemIds: ["item-2", "item-1"]
  });
});

test("Library folder export creates a single-folder JSON package", async () => {
  const now = new Date("2026-06-06T00:00:00.000Z");
  const service = createService({
    exportFolder: async (_ownerUserId, _module, folderId) => {
      assert.equal(folderId, "folder-1");
      return {
        folder: {
          id: "folder-1",
          module: "comic",
          name: "Reading",
          parentId: null,
          sourceSyncJson: null,
          createdAt: now,
          updatedAt: now
        },
        items: [
          {
            id: "item-1",
            module: "comic",
            title: "Exported Comic",
            subtitle: "Author",
            status: "in_progress",
            source: "copy-manga",
            sourceItemId: "copy-1",
            coverUrl: null,
            notes: null,
            favorite: true,
            metadata: { tags: ["tag-a"] },
            createdAt: now,
            updatedAt: now
          }
        ],
        progressRecords: [
          {
            id: "progress-1",
            itemId: "item-1",
            current: 3,
            total: 10,
            unit: "章",
            status: "in_progress",
            lastProgressAt: now,
            createdAt: now,
            updatedAt: now
          }
        ],
        ratings: [],
        moments: []
      };
    }
  });

  const payload = await service.exportFolder("user-1", "comic", "folder-1");

  assert.equal(payload.kind, "library-folder");
  assert.equal(payload.folder.name, "Reading");
  assert.equal(payload.folder.itemCount, 1);
  assert.equal(payload.data.items[0].title, "Exported Comic");
  assert.equal(payload.data.progressRecords[0].current, 3);
});

test("Library folder import restores items then adds them to the target folder", async () => {
  const calls = [];
  const service = createService({
    importAll: async (_ownerUserId, payload) => {
      calls.push({ type: "importAll", payload });
      return {
        itemCount: payload.items.length,
        progressCount: payload.progressRecords.length,
        ratingCount: payload.ratings.length,
        momentCount: payload.moments.length,
        skippedItemCount: 0,
        skippedProgressCount: 0,
        skippedRatingCount: 0,
        skippedMomentCount: 0
      };
    },
    moveItemsToFolder: async (_ownerUserId, module, folderId, itemIds) => {
      calls.push({ type: "moveItemsToFolder", module, folderId, itemIds });
      return { moved: itemIds.length };
    }
  });
  const payload = {
    schemaVersion: 1,
    kind: "library-folder",
    data: {
      items: [
        { id: "comic-1", module: "comic", title: "Imported Comic" },
        { id: "anime-1", module: "anime", title: "Wrong Module" }
      ],
      progressRecords: [
        { id: "progress-1", itemId: "comic-1", current: 5 },
        { id: "progress-2", itemId: "anime-1", current: 2 }
      ],
      ratings: [{ id: "rating-1", itemId: "comic-1", score: 9 }],
      moments: [
        { id: "moment-1", itemId: "comic-1", module: "comic", contentText: "Nice" },
        { id: "moment-2", itemId: "comic-1", module: "anime", contentText: "Wrong Module" }
      ]
    }
  };

  const result = await service.importFolder("user-1", "comic", "folder-target", payload);

  assert.equal(result.folderItemCount, 1);
  assert.equal(calls[0].payload.items.length, 1);
  assert.equal(calls[0].payload.progressRecords.length, 1);
  assert.equal(calls[0].payload.ratings.length, 1);
  assert.equal(calls[0].payload.moments.length, 1);
  assert.deepEqual(calls[1], {
    type: "moveItemsToFolder",
    module: "comic",
    folderId: "folder-target",
    itemIds: ["comic-1"]
  });
});
