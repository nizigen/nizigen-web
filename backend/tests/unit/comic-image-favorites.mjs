import test from "node:test";
import assert from "node:assert/strict";
import { ComicImageFavoriteService } from "../../dist/modules/comic/services/comic-image-favorite.service.js";

function createRepo({ owned = true } = {}) {
  const rows = new Map();
  const calls = [];
  return {
    calls,
    async itemBelongsToOwner(ownerUserId, itemId) {
      calls.push(["itemBelongsToOwner", ownerUserId, itemId]);
      return owned;
    },
    async upsert(input) {
      calls.push(["upsert", { ...input }]);
      const key = `${input.ownerUserId}|${input.itemId}|${input.chapterId}|${input.pageIndex}`;
      const row = {
        id: rows.get(key)?.id ?? `fav-${rows.size + 1}`,
        itemId: input.itemId,
        chapterId: input.chapterId,
        chapterNumber: input.chapterNumber ?? null,
        pageIndex: input.pageIndex,
        imageUrl: input.imageUrl,
        source: input.source ?? null,
        sourceItemId: input.sourceItemId ?? null,
        createdAt: rows.get(key)?.createdAt ?? "2026-06-09T00:00:00.000Z"
      };
      rows.set(key, row);
      return row;
    },
    async list(ownerUserId, input) {
      calls.push(["list", ownerUserId, { ...input }]);
      return [...rows.values()].filter((row) => row.itemId === input.itemId && (!input.chapterId || row.chapterId === input.chapterId));
    },
    async softDelete(ownerUserId, id) {
      calls.push(["softDelete", ownerUserId, id]);
      for (const [key, row] of rows) {
        if (row.id === id) {
          rows.delete(key);
          return true;
        }
      }
      return false;
    }
  };
}

test("comic image favorite add is owner-scoped and idempotent by item/chapter/page", async () => {
  const repo = createRepo();
  const service = new ComicImageFavoriteService(repo);
  const input = {
    itemId: "11111111-1111-4111-8111-111111111111",
    chapterId: "ep-1",
    chapterNumber: 7,
    pageIndex: 2,
    imageUrl: "/api/v1/comic/image?itemId=11111111-1111-4111-8111-111111111111&chapterId=ep-1&page=2",
    source: "copy-manga",
    sourceItemId: "copy-demo"
  };

  const first = await service.add("user-1", input);
  const second = await service.add("user-1", { ...input, imageUrl: "/api/v1/comic/image?fresh=1" });

  assert.equal(first.id, second.id);
  assert.equal(second.pageIndex, 2);
  assert.equal(second.imageUrl, "/api/v1/comic/image?fresh=1");
  assert.deepEqual(
    repo.calls.filter((call) => call[0] === "itemBelongsToOwner").map((call) => call.slice(1)),
    [
      ["user-1", input.itemId],
      ["user-1", input.itemId]
    ]
  );
});

test("comic image favorite list can be scoped to one chapter", async () => {
  const repo = createRepo();
  const service = new ComicImageFavoriteService(repo);
  await service.add("user-1", { itemId: "11111111-1111-4111-8111-111111111111", chapterId: "ep-1", pageIndex: 0, imageUrl: "/p0" });
  await service.add("user-1", { itemId: "11111111-1111-4111-8111-111111111111", chapterId: "ep-2", pageIndex: 0, imageUrl: "/p1" });

  const rows = await service.list("user-1", { itemId: "11111111-1111-4111-8111-111111111111", chapterId: "ep-1" });

  assert.equal(rows.length, 1);
  assert.equal(rows[0].chapterId, "ep-1");
});

test("comic image favorite rejects items outside the current owner", async () => {
  const service = new ComicImageFavoriteService(createRepo({ owned: false }));

  await assert.rejects(
    service.add("user-1", { itemId: "11111111-1111-4111-8111-111111111111", chapterId: "ep-1", pageIndex: 0, imageUrl: "/p0" }),
    (error) => {
      assert.equal(error.getStatus?.(), 404);
      assert.equal(error.message, "COMIC_ITEM_NOT_FOUND");
      return true;
    }
  );
});

test("comic image favorite removal is soft-delete and owner-scoped", async () => {
  const repo = createRepo();
  const service = new ComicImageFavoriteService(repo);
  const row = await service.add("user-1", { itemId: "11111111-1111-4111-8111-111111111111", chapterId: "ep-1", pageIndex: 0, imageUrl: "/p0" });

  await service.remove("user-1", row.id);
  const rows = await service.list("user-1", { itemId: "11111111-1111-4111-8111-111111111111", chapterId: "ep-1" });

  assert.equal(rows.length, 0);
  await assert.rejects(service.remove("user-1", "missing"), /COMIC_IMAGE_FAVORITE_NOT_FOUND/);
});
