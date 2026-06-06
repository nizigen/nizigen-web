import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, access } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ComicPageStore } from "../../dist/modules/comic/services/comic-page-store.js";

function keyOf(o) {
  return `${o.ownerUserId}|${o.itemId}|${o.chapterId}|${o.pageIndex}`;
}

// Minimal in-memory stand-in for the Prisma-backed ComicPageAsset repo.
function createFakeRepo(seed = []) {
  const rows = new Map();
  const calls = { find: 0, save: 0 };
  for (const r of seed) rows.set(keyOf(r), { localFileDeletedAt: null, ...r });
  return {
    rows,
    calls,
    async findPageAsset(input) {
      calls.find += 1;
      return rows.get(keyOf(input)) ?? null;
    },
    async savePageAsset(input) {
      calls.save += 1;
      rows.set(keyOf(input), { ...input, localFileDeletedAt: null });
    }
  };
}

async function withTmp(run) {
  const dir = await mkdtemp(join(tmpdir(), "comic-page-store-"));
  try {
    return await run(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const COORDS = { ownerUserId: "user-1", itemId: "item-1", chapterId: "ep-1", pageIndex: 0 };

test("stores a new page: writes bytes to a content-addressed path, registers once, returns storageKey", async () => {
  await withTmp(async (root) => {
    const repo = createFakeRepo();
    const store = new ComicPageStore(repo, root);
    const bytes = Buffer.from("hello-page-bytes");

    const res = await store.storePage({ ...COORDS, bytes, mimeType: "image/webp" });

    assert.equal(res.skipped, false);
    assert.match(res.storageKey, /^[0-9a-f]{2}\/[0-9a-f]{2}\/[0-9a-f]{64}\.webp$/);
    assert.equal(repo.calls.save, 1);
    const onDisk = await readFile(join(root, res.storageKey));
    assert.deepEqual(onDisk, bytes);
  });
});

test("re-storing the same page is idempotent: skips, does not register again", async () => {
  await withTmp(async (root) => {
    const repo = createFakeRepo();
    const store = new ComicPageStore(repo, root);
    const bytes = Buffer.from("same-page");

    const first = await store.storePage({ ...COORDS, bytes, mimeType: "image/jpeg" });
    const second = await store.storePage({ ...COORDS, bytes, mimeType: "image/jpeg" });

    assert.equal(first.skipped, false);
    assert.equal(second.skipped, true);
    assert.equal(second.storageKey, first.storageKey);
    assert.equal(repo.calls.save, 1, "only the first store registers the asset");
  });
});

test("unique-key hit skips even when bytes differ (already downloaded → resume-skip)", async () => {
  await withTmp(async (root) => {
    const repo = createFakeRepo([
      { ...COORDS, hash: "deadbeef", storageKey: "de/ad/deadbeef.jpg", mimeType: "image/jpeg", sizeBytes: 10, localFileDeletedAt: null }
    ]);
    const store = new ComicPageStore(repo, root);

    const res = await store.storePage({ ...COORDS, bytes: Buffer.from("different"), mimeType: "image/jpeg" });

    assert.equal(res.skipped, true);
    assert.equal(res.storageKey, "de/ad/deadbeef.jpg");
    assert.equal(repo.calls.save, 0, "existing active asset is not overwritten");
  });
});

test("content-addressed dedup: two pages with identical bytes share one file but register separately", async () => {
  await withTmp(async (root) => {
    const repo = createFakeRepo();
    const store = new ComicPageStore(repo, root);
    const bytes = Buffer.from("shared-bytes");

    const p0 = await store.storePage({ ...COORDS, pageIndex: 0, bytes, mimeType: "image/png" });
    const p1 = await store.storePage({ ...COORDS, pageIndex: 1, bytes, mimeType: "image/png" });

    assert.equal(p0.storageKey, p1.storageKey, "identical bytes → identical content-addressed key");
    assert.equal(p0.skipped, false);
    assert.equal(p1.skipped, false);
    assert.equal(repo.calls.save, 2, "each page index registers its own asset row");
    await access(join(root, p0.storageKey));
  });
});

test("revives a soft-deleted page asset on re-download", async () => {
  await withTmp(async (root) => {
    const repo = createFakeRepo([
      { ...COORDS, hash: "old", storageKey: "old/key.jpg", mimeType: "image/jpeg", sizeBytes: 3, localFileDeletedAt: new Date("2026-01-01T00:00:00Z") }
    ]);
    const store = new ComicPageStore(repo, root);

    const res = await store.storePage({ ...COORDS, bytes: Buffer.from("fresh"), mimeType: "image/webp" });

    assert.equal(res.skipped, false, "soft-deleted asset is re-downloaded, not skipped");
    assert.equal(repo.calls.save, 1, "re-download re-registers the asset");
    const row = repo.rows.get(keyOf(COORDS));
    assert.equal(row.localFileDeletedAt, null);
  });
});

test("hasPage reports active assets and ignores missing / soft-deleted ones", async () => {
  await withTmp(async (root) => {
    const repo = createFakeRepo([
      { ...COORDS, pageIndex: 0, hash: "x", storageKey: "x/y.jpg", mimeType: "image/jpeg", sizeBytes: 3, localFileDeletedAt: null },
      { ...COORDS, pageIndex: 1, hash: "y", storageKey: "y/z.jpg", mimeType: "image/jpeg", sizeBytes: 3, localFileDeletedAt: new Date("2026-01-01T00:00:00Z") }
    ]);
    const store = new ComicPageStore(repo, root);
    assert.equal(await store.hasPage({ ...COORDS, pageIndex: 0 }), true);
    assert.equal(await store.hasPage({ ...COORDS, pageIndex: 1 }), false, "soft-deleted → not present");
    assert.equal(await store.hasPage({ ...COORDS, pageIndex: 2 }), false, "no row → not present");
  });
});
