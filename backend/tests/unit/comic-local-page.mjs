import test from "node:test";
import assert from "node:assert/strict";
import { ComicService } from "../../dist/modules/comic/services/comic.service.js";

function registry() {
  return {}; // no source adapters needed for local-page resolution
}

function fakeRepo(asset) {
  const calls = { get: 0 };
  return {
    calls,
    async getLocalPage() {
      calls.get += 1;
      return asset;
    }
  };
}

function fakeStore(bytesByKey) {
  return {
    async readPage(storageKey) {
      return bytesByKey[storageKey] ?? null;
    }
  };
}

test("resolveLocalPage returns bytes + mimeType when a downloaded page exists on disk", async () => {
  const repo = fakeRepo({ storageKey: "ab/cd/hash.webp", mimeType: "image/webp" });
  const store = fakeStore({ "ab/cd/hash.webp": Buffer.from("page-bytes") });
  const service = new ComicService(registry(), repo, store);

  const local = await service.resolveLocalPage("user-1", { itemId: "item-1", chapterId: "ep-1", page: 0 });

  assert.ok(local, "expected a local page");
  assert.equal(local.mimeType, "image/webp");
  assert.deepEqual(local.bytes, Buffer.from("page-bytes"));
  assert.equal(repo.calls.get, 1);
});

test("resolveLocalPage returns null when no asset row exists (not downloaded)", async () => {
  const service = new ComicService(registry(), fakeRepo(null), fakeStore({}));

  const local = await service.resolveLocalPage("user-1", { itemId: "item-1", chapterId: "ep-1", page: 3 });

  assert.equal(local, null);
});

test("resolveLocalPage returns null when the asset row exists but the local file is missing", async () => {
  const repo = fakeRepo({ storageKey: "ab/cd/gone.webp", mimeType: "image/webp" });
  const service = new ComicService(registry(), repo, fakeStore({})); // store has no bytes for the key

  const local = await service.resolveLocalPage("user-1", { itemId: "item-1", chapterId: "ep-1", page: 0 });

  assert.equal(local, null, "missing local file is treated as not downloaded");
});

test("resolveLocalPage returns null when the service has no local page deps (online-only mode)", async () => {
  const service = new ComicService(registry()); // back-compat: constructed without local deps

  const local = await service.resolveLocalPage("user-1", { itemId: "item-1", chapterId: "ep-1", page: 0 });

  assert.equal(local, null);
});
