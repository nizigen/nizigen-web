import test from "node:test";
import assert from "node:assert/strict";
import { createLibraryItemIdAllocator, LibraryService } from "../../dist/modules/library/services/library.service.js";
import { shouldApplyImportedEntity } from "../../dist/modules/library/services/library-import-merge.js";

test("library backup id allocator remaps an imported item id after owner conflict", () => {
  const allocator = createLibraryItemIdAllocator(["foreign-item"]);
  assert.equal(allocator.allocateItemId("foreign-item"), "foreign-item");

  allocator.remapItemId("foreign-item", "new-owned-item");

  assert.equal(allocator.allocateItemId("foreign-item"), "new-owned-item");
  assert.equal(allocator.readItemId("foreign-item"), "new-owned-item");
});

test("library backup entity merge applies only fresh imported entities over existing records", () => {
  assert.equal(
    shouldApplyImportedEntity(new Date("2026-06-01T00:00:00.000Z"), "2026-06-01T00:00:00.000Z"),
    true
  );
  assert.equal(
    shouldApplyImportedEntity(new Date("2026-06-01T00:00:00.000Z"), "2026-06-02T00:00:00.000Z"),
    true
  );
  assert.equal(
    shouldApplyImportedEntity(new Date("2026-06-02T00:00:00.000Z"), "2026-06-01T00:00:00.000Z"),
    false
  );
  assert.equal(shouldApplyImportedEntity(new Date("2026-06-02T00:00:00.000Z"), undefined), false);
  assert.equal(shouldApplyImportedEntity(null, undefined), true);
});

test("library backup export carries album metadata alongside content library data", async () => {
  const service = new LibraryService({
    async exportAll() {
      const now = new Date("2026-05-25T00:00:00.000Z");
      return {
        items: [],
        progressRecords: [],
        ratings: [],
        moments: [],
        albumAssets: [{
          id: "asset-1",
          hash: "hash-1",
          storageKey: "uploads/a.svg",
          cloudProvider: "local",
          originalFilename: "a.svg",
          mimeType: "image/svg+xml",
          sizeBytes: 12,
          width: null,
          height: null,
          caption: null,
          sourceType: "detail_capture",
          importedAt: now,
          localFileDeletedAt: null,
          deletedAt: null,
          createdAt: now,
          updatedAt: now
        }],
        albumFolders: [{
          id: "folder-1",
          name: "anime/item",
          folderType: "system",
          parentId: null,
          module: "anime",
          itemId: "item-1",
          coverAssetId: null,
          deletedAt: null,
          createdAt: now,
          updatedAt: now
        }],
        albumReferences: [{
          id: "ref-1",
          assetId: "asset-1",
          folderId: "folder-1",
          refType: "system",
          module: "anime",
          itemId: "item-1",
          deletedAt: null,
          createdAt: now,
          updatedAt: now
        }]
      };
    }
  });

  const exported = await service.exportLibrary("user-1");

  assert.equal(exported.data.albumAssets[0].storageKey, "uploads/a.svg");
  assert.equal(exported.data.albumFolders[0].folderType, "system");
  assert.equal(exported.data.albumReferences[0].assetId, "asset-1");
});
