import test from "node:test";
import assert from "node:assert/strict";
import { ComicDownloadService } from "../../dist/modules/comic/services/comic-download.service.js";

const ACTIVE = ["queued", "running", "paused"];

function makeTask(over) {
  return {
    id: over.id,
    ownerUserId: over.ownerUserId ?? "u",
    itemId: over.itemId ?? "it",
    chapterId: over.chapterId ?? "c1",
    chapterTitle: over.chapterTitle ?? null,
    status: over.status ?? "queued",
    pagesTotal: over.pagesTotal ?? 0,
    pagesDone: over.pagesDone ?? 0,
    queueOrder: over.queueOrder ?? 0,
    error: over.error ?? null
  };
}

function fakeRepo({ tasks = [], source = { source: "copy-manga", sourceItemId: "copy-manga-x" } } = {}) {
  const map = new Map(tasks.map((t) => [t.id, t]));
  let seq = map.size;
  const calls = { deleteLocal: [], clearCascade: [] };
  const activeOf = (owner, itemId) =>
    [...map.values()].filter((t) => t.ownerUserId === owner && t.itemId === itemId && ACTIVE.includes(t.status));
  return {
    map,
    async listActiveByItem(owner, itemId) {
      return activeOf(owner, itemId);
    },
    async nextQueueOrder(owner) {
      const xs = [...map.values()].filter((t) => t.ownerUserId === owner).map((t) => t.queueOrder);
      return xs.length ? Math.max(...xs) + 1 : 0;
    },
    async minActiveQueueOrder(owner) {
      const xs = [...map.values()].filter((t) => t.ownerUserId === owner && ACTIVE.includes(t.status)).map((t) => t.queueOrder);
      return xs.length ? Math.min(...xs) : null;
    },
    async createTask(input) {
      const t = makeTask({ id: "t" + ++seq, ...input });
      map.set(t.id, t);
      return t;
    },
    async getTask(owner, id) {
      const t = map.get(id);
      return t && t.ownerUserId === owner ? t : null;
    },
    async getTaskById(id) {
      return map.get(id) ?? null;
    },
    async updateTask(id, patch) {
      const t = map.get(id);
      Object.assign(t, patch);
      return t;
    },
    async listQueued(limit) {
      const xs = [...map.values()].filter((t) => t.status === "queued").sort((a, b) => a.queueOrder - b.queueOrder);
      return limit == null ? xs : xs.slice(0, limit);
    },
    async listRunning() {
      return [...map.values()].filter((t) => t.status === "running");
    },
    async getItemSource() {
      return source;
    },
    async listCompletedByOwner(owner) {
      return [...map.values()].filter((t) => t.ownerUserId === owner && t.status === "completed");
    },
    async listCompletedByItem(owner, itemId) {
      return [...map.values()].filter((t) => t.ownerUserId === owner && t.itemId === itemId && t.status === "completed");
    },
    async getItemSummaries(owner, itemIds) {
      return itemIds.map((id) => ({ id, title: "作品 " + id, coverUrl: null }));
    },
    async deleteLocalByItem(owner, itemId) {
      calls.deleteLocal.push(itemId);
    },
    async clearFavoriteAndHistory(owner, itemId) {
      calls.clearCascade.push(itemId);
    },
    calls
  };
}

function fakeStore(prestored = []) {
  const set = new Set(prestored);
  const calls = { store: [] };
  return {
    calls,
    async hasPage(c) {
      return set.has(c.chapterId + "|" + c.pageIndex);
    },
    async storePage(input) {
      calls.store.push(input.chapterId + "|" + input.pageIndex);
      set.add(input.chapterId + "|" + input.pageIndex);
      return { storageKey: "k", hash: "h", skipped: false };
    }
  };
}

function fakeAdapter(pagesByChapter) {
  return {
    source: "copy-manga",
    async loadChapterImages({ chapterId }) {
      const n = pagesByChapter[chapterId] ?? pagesByChapter.default ?? 0;
      return { pages: Array.from({ length: n }, (_, i) => ({ index: i, url: `https://x/${chapterId}/${i}`, headers: { referer: "r" } })) };
    }
  };
}

function fakeFetcher() {
  const calls = [];
  const fn = async (url) => {
    calls.push(url);
    return { bytes: Buffer.from("img-" + url), mimeType: "image/webp" };
  };
  fn.calls = calls;
  return fn;
}

function makeService(over = {}) {
  const repo = over.repo ?? fakeRepo();
  const store = over.store ?? fakeStore();
  const fetcher = over.fetcher ?? fakeFetcher();
  const adapter = over.adapter ?? fakeAdapter({ default: 3 });
  const service = new ComicDownloadService({
    repo,
    adapters: { "copy-manga": adapter },
    pageStore: store,
    pageFetcher: fetcher,
    concurrency: over.concurrency ?? 2
  });
  return { service, repo, store, fetcher, adapter };
}

test("enqueue creates queued tasks with increasing queueOrder and dedups already-active chapters", async () => {
  const repo = fakeRepo({ tasks: [makeTask({ id: "t1", chapterId: "c1", status: "running", queueOrder: 0 })] });
  const { service } = makeService({ repo });

  const created = await service.enqueue("u", "it", [{ chapterId: "c1" }, { chapterId: "c2" }, { chapterId: "c3", title: "Ch3" }]);

  assert.equal(created.length, 2, "c1 already active → skipped");
  assert.deepEqual(created.map((t) => t.chapterId).sort(), ["c2", "c3"]);
  for (const t of created) assert.equal(t.status, "queued");
  assert.ok(created[1].queueOrder > created[0].queueOrder, "queueOrder increments");
});

test("processTask downloads every page, sets pagesTotal/pagesDone, completes", async () => {
  const { service, repo, fetcher } = makeService({ adapter: fakeAdapter({ c1: 3 }) });
  const t = await repo.createTask({ ownerUserId: "u", itemId: "it", chapterId: "c1", status: "running", queueOrder: 0 });

  const done = await service.processTask(t);

  assert.equal(done.status, "completed");
  assert.equal(done.pagesTotal, 3);
  assert.equal(done.pagesDone, 3);
  assert.equal(fetcher.calls.length, 3);
});

test("processTask resumes by skipping already-stored pages (no re-fetch)", async () => {
  const store = fakeStore(["c1|0", "c1|1"]);
  const { service, repo, fetcher } = makeService({ adapter: fakeAdapter({ c1: 3 }), store });
  const t = await repo.createTask({ ownerUserId: "u", itemId: "it", chapterId: "c1", status: "running", queueOrder: 0 });

  const done = await service.processTask(t);

  assert.equal(done.status, "completed");
  assert.equal(done.pagesDone, 3, "all pages counted even when skipped");
  assert.deepEqual(fetcher.calls, ["https://x/c1/2"], "only the missing page is fetched");
});

test("processTask failure marks failed with a user-language reason (no raw codes)", async () => {
  const adapter = { source: "copy-manga", async loadChapterImages() { throw new Error("LOGIN_REQUIRED"); } };
  const { service, repo } = makeService({ adapter });
  const t = await repo.createTask({ ownerUserId: "u", itemId: "it", chapterId: "c1", status: "running", queueOrder: 0 });

  const done = await service.processTask(t);

  assert.equal(done.status, "failed");
  assert.equal(typeof done.error, "string");
  assert.ok(done.error.length > 0);
  assert.ok(!/LOGIN_REQUIRED|Error:|stack/i.test(done.error), "must not leak raw error code");
});

test("processTask aborts mid-chapter when the task is paused/canceled", async () => {
  const repo = fakeRepo();
  const fetcher = fakeFetcher();
  const t = await repo.createTask({ ownerUserId: "u", itemId: "it", chapterId: "c1", status: "running", queueOrder: 0 });
  // Flip to paused after the first page is fetched.
  const origStore = fakeStore();
  const store = {
    calls: origStore.calls,
    async hasPage(c) { return origStore.hasPage(c); },
    async storePage(input) { repo.map.get(t.id).status = "paused"; return origStore.storePage(input); }
  };
  const { service } = makeService({ repo, store, fetcher, adapter: fakeAdapter({ c1: 3 }) });

  const done = await service.processTask(t);

  assert.equal(done.status, "paused", "respects the pause that arrived mid-download");
  assert.ok(fetcher.calls.length < 3, "stopped early instead of finishing the chapter");
});

test("pause then resume preserves pagesDone", async () => {
  const repo = fakeRepo({ tasks: [makeTask({ id: "t1", status: "running", pagesDone: 2, pagesTotal: 5 })] });
  const { service } = makeService({ repo });

  const paused = await service.pause("u", "t1");
  assert.equal(paused.status, "paused");
  assert.equal(paused.pagesDone, 2);

  const resumed = await service.resume("u", "t1");
  assert.equal(resumed.status, "queued");
  assert.equal(resumed.pagesDone, 2);
});

test("invalid transition throws (cannot pause a completed task)", async () => {
  const repo = fakeRepo({ tasks: [makeTask({ id: "t1", status: "completed" })] });
  const { service } = makeService({ repo });
  await assert.rejects(() => service.pause("u", "t1"));
});

test("cancel moves an active task to canceled; retry requeues a failed task preserving pagesDone", async () => {
  const repo = fakeRepo({
    tasks: [makeTask({ id: "q1", status: "queued" }), makeTask({ id: "f1", status: "failed", pagesDone: 4, error: "oops" })]
  });
  const { service } = makeService({ repo });

  const canceled = await service.cancel("u", "q1");
  assert.equal(canceled.status, "canceled");

  const retried = await service.retry("u", "f1");
  assert.equal(retried.status, "queued");
  assert.equal(retried.pagesDone, 4, "resume from where it failed");
  assert.equal(retried.error, null);
});

test("recoverInterrupted requeues running tasks (preserving pagesDone) for crash recovery", async () => {
  const repo = fakeRepo({
    tasks: [makeTask({ id: "r1", status: "running", pagesDone: 1 }), makeTask({ id: "r2", status: "running", pagesDone: 7 })]
  });
  const { service } = makeService({ repo });

  await service.recoverInterrupted();

  assert.equal(repo.map.get("r1").status, "queued");
  assert.equal(repo.map.get("r1").pagesDone, 1);
  assert.equal(repo.map.get("r2").status, "queued");
  assert.equal(repo.map.get("r2").pagesDone, 7);
});

test("nextBatch respects the concurrency cap and queueOrder", async () => {
  const tasks = [0, 1, 2, 3, 4].map((i) => makeTask({ id: "t" + i, status: "queued", queueOrder: i }));
  const repo = fakeRepo({ tasks });
  const { service } = makeService({ repo, concurrency: 2 });

  const batch = await service.nextBatch();
  assert.equal(batch.length, 2);
  assert.deepEqual(batch.map((t) => t.id), ["t0", "t1"]);

  repo.map.get("t0").status = "running";
  const batch2 = await service.nextBatch();
  assert.equal(batch2.length, 1, "one slot left with one already running");
});

test("reorder moveToFront lowers queueOrder below the active minimum", async () => {
  const repo = fakeRepo({
    tasks: [makeTask({ id: "a", status: "queued", queueOrder: 1 }), makeTask({ id: "b", status: "queued", queueOrder: 5 })]
  });
  const { service } = makeService({ repo });

  const moved = await service.reorder("u", "b", { moveToFront: true });
  assert.ok(moved.queueOrder < 1, "now ahead of the previous front");
});

test("processTask fails (not completes) when the chapter yields zero pages", async () => {
  const adapter = { source: "copy-manga", async loadChapterImages() { return { pages: [] }; } };
  const { service, repo } = makeService({ adapter });
  const t = await repo.createTask({ ownerUserId: "u", itemId: "it", chapterId: "c1", status: "running", queueOrder: 0 });

  const done = await service.processTask(t);

  assert.equal(done.status, "failed", "no pages → failed, never a false completed");
  assert.ok(typeof done.error === "string" && done.error.length > 0);
});

test("listLocalComics groups only completed tasks by item; listDownloadedChapters returns an item's completed chapters", async () => {
  const repo = fakeRepo({
    tasks: [
      makeTask({ id: "a1", itemId: "A", chapterId: "c1", status: "completed" }),
      makeTask({ id: "a2", itemId: "A", chapterId: "c2", status: "completed" }),
      makeTask({ id: "a3", itemId: "A", chapterId: "c3", status: "queued" }),
      makeTask({ id: "b1", itemId: "B", chapterId: "c1", status: "completed" })
    ]
  });
  const { service } = makeService({ repo });

  const locals = await service.listLocalComics("u");
  const byId = Object.fromEntries(locals.map((l) => [l.itemId, l]));
  assert.deepEqual(Object.keys(byId).sort(), ["A", "B"]);
  assert.equal(byId.A.chapterCount, 2, "queued chapter excluded");
  assert.deepEqual(byId.A.chapterIds.sort(), ["c1", "c2"]);
  assert.equal(byId.A.title, "作品 A", "shelf is enriched with the item title");
  assert.equal(byId.B.chapterCount, 1);

  const aChapters = await service.listDownloadedChapters("u", "A");
  assert.deepEqual(aChapters.map((t) => t.chapterId).sort(), ["c1", "c2"]);
});

test("deleteLocalComic removes local downloads; cascade to favorites/history is opt-in", async () => {
  const repo = fakeRepo();
  const { service } = makeService({ repo });

  await service.deleteLocalComic("u", "itemX", {});
  assert.deepEqual(repo.calls.deleteLocal, ["itemX"]);
  assert.deepEqual(repo.calls.clearCascade, [], "default keeps favorites and reading history");

  await service.deleteLocalComic("u", "itemY", { cascade: true });
  assert.deepEqual(repo.calls.deleteLocal, ["itemX", "itemY"]);
  assert.deepEqual(repo.calls.clearCascade, ["itemY"], "opt-in cascade clears favorites and history");
});
