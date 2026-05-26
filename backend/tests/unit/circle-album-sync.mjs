import test from "node:test";
import assert from "node:assert/strict";
import { syncCircleAlbumReferences } from "../../dist/modules/circle/services/circle.service.js";

test("syncCircleAlbumReferences links album_ref media into the circle system album", async () => {
  const calls = [];
  const albumRepo = {
    async ensureSystemReference(ownerUserId, assetId, module, itemId) {
      calls.push({ ownerUserId, assetId, module, itemId });
    }
  };

  await syncCircleAlbumReferences({
    ownerUserId: "owner-1",
    postId: "post-1",
    media: [
      { mode: "album_ref", assetId: "asset-1" },
      { mode: "upload", tempUploadKey: "https://img.example/local.jpg" },
      { mode: "album_ref", assetId: "asset-2" }
    ],
    albumRepo
  });

  assert.deepEqual(calls, [
    { ownerUserId: "owner-1", assetId: "asset-1", module: "circle", itemId: "post-1" },
    { ownerUserId: "owner-1", assetId: "asset-2", module: "circle", itemId: "post-1" }
  ]);
});

test("syncCircleAlbumReferences ignores media without reusable album assets", async () => {
  const calls = [];
  const albumRepo = {
    async ensureSystemReference(ownerUserId, assetId, module, itemId) {
      calls.push({ ownerUserId, assetId, module, itemId });
    }
  };

  await syncCircleAlbumReferences({
    ownerUserId: "owner-1",
    postId: "post-1",
    media: [
      { mode: "upload", tempUploadKey: "https://img.example/local.jpg" },
      { mode: "album_ref" }
    ],
    albumRepo
  });

  assert.deepEqual(calls, []);
});
