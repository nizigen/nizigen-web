import { ChapterImagePage, DiscoverSourceAdapter } from "@/modules/discover/adapters/discover-adapter.types";

export type DownloadStatus = "queued" | "running" | "paused" | "completed" | "failed" | "canceled";

export const ACTIVE_DOWNLOAD_STATUSES: ReadonlySet<DownloadStatus> = new Set(["queued", "running", "paused"]);

export type DownloadTaskRow = {
  id: string;
  ownerUserId: string;
  itemId: string;
  chapterId: string;
  chapterTitle: string | null;
  status: DownloadStatus;
  pagesTotal: number;
  pagesDone: number;
  queueOrder: number;
  error: string | null;
};

export type EnqueueChapter = { chapterId: string; title?: string | null };

export type LocalComicSummary = {
  itemId: string;
  title: string | null;
  coverUrl: string | null;
  chapterCount: number;
  chapterIds: string[];
};

export interface ComicDownloadRepo {
  listActiveByItem(ownerUserId: string, itemId: string): Promise<DownloadTaskRow[]>;
  nextQueueOrder(ownerUserId: string): Promise<number>;
  minActiveQueueOrder(ownerUserId: string): Promise<number | null>;
  createTask(input: {
    ownerUserId: string;
    itemId: string;
    chapterId: string;
    chapterTitle: string | null;
    status: DownloadStatus;
    queueOrder: number;
  }): Promise<DownloadTaskRow>;
  getTask(ownerUserId: string, taskId: string): Promise<DownloadTaskRow | null>;
  getTaskById(taskId: string): Promise<DownloadTaskRow | null>;
  updateTask(taskId: string, patch: Partial<DownloadTaskRow>): Promise<DownloadTaskRow>;
  listQueued(limit?: number): Promise<DownloadTaskRow[]>;
  listRunning(): Promise<DownloadTaskRow[]>;
  getItemSource(ownerUserId: string, itemId: string): Promise<{ source: string | null; sourceItemId: string | null } | null>;
  listCompletedByOwner(ownerUserId: string): Promise<DownloadTaskRow[]>;
  listCompletedByItem(ownerUserId: string, itemId: string): Promise<DownloadTaskRow[]>;
  getItemSummaries(ownerUserId: string, itemIds: string[]): Promise<Array<{ id: string; title: string; coverUrl: string | null }>>;
  deleteLocalByItem(ownerUserId: string, itemId: string): Promise<void>;
  clearFavoriteAndHistory(ownerUserId: string, itemId: string): Promise<void>;
}

export interface DownloadPageStore {
  hasPage(coords: { ownerUserId: string; itemId: string; chapterId: string; pageIndex: number }): Promise<boolean>;
  storePage(input: {
    ownerUserId: string;
    itemId: string;
    chapterId: string;
    pageIndex: number;
    bytes: Buffer;
    mimeType: string;
  }): Promise<{ storageKey: string; skipped: boolean }>;
}

export type DownloadPageFetcher = (
  url: string,
  headers?: Record<string, string>
) => Promise<{ bytes: Buffer; mimeType: string }>;

export type DownloadAdapterRegistry = Record<string, Pick<DiscoverSourceAdapter, "source" | "loadChapterImages">>;

export type ReorderInput = { moveToFront?: boolean; order?: number };

export class DownloadTransitionError extends Error {
  constructor(message = "DOWNLOAD_TRANSITION_INVALID") {
    super(message);
    this.name = "DownloadTransitionError";
  }
}

export class DownloadTaskNotFoundError extends Error {
  constructor(message = "DOWNLOAD_TASK_NOT_FOUND") {
    super(message);
    this.name = "DownloadTaskNotFoundError";
  }
}

/** Maps any download failure to a short user-language reason, never the raw error/code. */
export function friendlyDownloadError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  if (/login|unauthor|登录|forbidden|401|403/i.test(msg)) {
    return "需要重新登录这个来源账号后再重试";
  }
  return "这一章暂时下载失败，请稍后再试";
}

type ComicDownloadServiceDeps = {
  repo: ComicDownloadRepo;
  adapters: DownloadAdapterRegistry;
  pageStore: DownloadPageStore;
  pageFetcher: DownloadPageFetcher;
  concurrency?: number;
  pollMs?: number;
};

/**
 * In-process comic download queue. The DB is the queue; a polling worker pulls the
 * lowest-queueOrder queued tasks (bounded by concurrency), downloads each chapter page
 * by page (skipping already-stored pages for resume/idempotency), and advances status.
 */
export class ComicDownloadService {
  private readonly repo: ComicDownloadRepo;
  private readonly adapters: DownloadAdapterRegistry;
  private readonly pageStore: DownloadPageStore;
  private readonly pageFetcher: DownloadPageFetcher;
  private readonly concurrency: number;
  private readonly pollMs: number;
  private timer: ReturnType<typeof setInterval> | null = null;
  private ticking = false;

  constructor(deps: ComicDownloadServiceDeps) {
    this.repo = deps.repo;
    this.adapters = deps.adapters;
    this.pageStore = deps.pageStore;
    this.pageFetcher = deps.pageFetcher;
    this.concurrency = deps.concurrency ?? 2;
    this.pollMs = deps.pollMs ?? 1500;
  }

  async enqueue(ownerUserId: string, itemId: string, chapters: EnqueueChapter[]): Promise<DownloadTaskRow[]> {
    const active = await this.repo.listActiveByItem(ownerUserId, itemId);
    const seen = new Set(active.map((t) => t.chapterId));
    let order = await this.repo.nextQueueOrder(ownerUserId);
    const created: DownloadTaskRow[] = [];
    for (const chapter of chapters) {
      if (seen.has(chapter.chapterId)) {
        continue;
      }
      seen.add(chapter.chapterId);
      created.push(
        await this.repo.createTask({
          ownerUserId,
          itemId,
          chapterId: chapter.chapterId,
          chapterTitle: chapter.title ?? null,
          status: "queued",
          queueOrder: order
        })
      );
      order += 1;
    }
    return created;
  }

  async pause(ownerUserId: string, taskId: string): Promise<DownloadTaskRow> {
    const task = await this.requireOwned(ownerUserId, taskId);
    if (task.status !== "queued" && task.status !== "running") {
      throw new DownloadTransitionError();
    }
    return this.repo.updateTask(task.id, { status: "paused" });
  }

  async resume(ownerUserId: string, taskId: string): Promise<DownloadTaskRow> {
    const task = await this.requireOwned(ownerUserId, taskId);
    if (task.status !== "paused") {
      throw new DownloadTransitionError();
    }
    return this.repo.updateTask(task.id, { status: "queued", error: null });
  }

  async cancel(ownerUserId: string, taskId: string): Promise<DownloadTaskRow> {
    const task = await this.requireOwned(ownerUserId, taskId);
    if (!ACTIVE_DOWNLOAD_STATUSES.has(task.status)) {
      throw new DownloadTransitionError();
    }
    return this.repo.updateTask(task.id, { status: "canceled" });
  }

  async retry(ownerUserId: string, taskId: string): Promise<DownloadTaskRow> {
    const task = await this.requireOwned(ownerUserId, taskId);
    if (task.status !== "failed" && task.status !== "canceled") {
      throw new DownloadTransitionError();
    }
    return this.repo.updateTask(task.id, { status: "queued", error: null });
  }

  async reorder(ownerUserId: string, taskId: string, input: ReorderInput): Promise<DownloadTaskRow> {
    const task = await this.requireOwned(ownerUserId, taskId);
    if (input.moveToFront) {
      const min = await this.repo.minActiveQueueOrder(ownerUserId);
      return this.repo.updateTask(task.id, { queueOrder: (min ?? 0) - 1 });
    }
    if (typeof input.order === "number") {
      return this.repo.updateTask(task.id, { queueOrder: input.order });
    }
    return task;
  }

  /** Local comics = items with at least one completed download task, enriched with title/cover for the shelf. */
  async listLocalComics(ownerUserId: string): Promise<LocalComicSummary[]> {
    const completed = await this.repo.listCompletedByOwner(ownerUserId);
    const byItem = new Map<string, string[]>();
    for (const task of completed) {
      const list = byItem.get(task.itemId) ?? [];
      list.push(task.chapterId);
      byItem.set(task.itemId, list);
    }
    const itemIds = [...byItem.keys()];
    const summaries = itemIds.length > 0 ? await this.repo.getItemSummaries(ownerUserId, itemIds) : [];
    const summaryById = new Map(summaries.map((summary) => [summary.id, summary]));
    return itemIds.map((itemId) => ({
      itemId,
      title: summaryById.get(itemId)?.title ?? null,
      coverUrl: summaryById.get(itemId)?.coverUrl ?? null,
      chapterCount: (byItem.get(itemId) ?? []).length,
      chapterIds: byItem.get(itemId) ?? []
    }));
  }

  /** Downloaded chapters for one comic (completed tasks). */
  async listDownloadedChapters(ownerUserId: string, itemId: string): Promise<DownloadTaskRow[]> {
    return this.repo.listCompletedByItem(ownerUserId, itemId);
  }

  /**
   * Deletes a comic's local downloads (pages + tasks). Safe by default: favorites and reading
   * history are kept. Only when cascade is explicitly opted in are they also removed.
   */
  async deleteLocalComic(ownerUserId: string, itemId: string, options: { cascade?: boolean } = {}): Promise<void> {
    await this.repo.deleteLocalByItem(ownerUserId, itemId);
    if (options.cascade) {
      await this.repo.clearFavoriteAndHistory(ownerUserId, itemId);
    }
  }

  /** Crash recovery: tasks left "running" from a previous process are requeued (pagesDone kept). */
  async recoverInterrupted(): Promise<void> {
    const running = await this.repo.listRunning();
    for (const task of running) {
      await this.repo.updateTask(task.id, { status: "queued" });
    }
  }

  /** The queued tasks the worker may start now, bounded by remaining concurrency slots. */
  async nextBatch(): Promise<DownloadTaskRow[]> {
    const running = await this.repo.listRunning();
    const slots = Math.max(0, this.concurrency - running.length);
    if (slots === 0) {
      return [];
    }
    return this.repo.listQueued(slots);
  }

  async processTask(task: DownloadTaskRow): Promise<DownloadTaskRow> {
    const source = await this.repo.getItemSource(task.ownerUserId, task.itemId);
    if (!source?.source || !source?.sourceItemId) {
      return this.fail(task, "无法确定作品来源，请重新导入后再试");
    }
    const adapter = this.adapters[source.source];
    if (!adapter || typeof adapter.loadChapterImages !== "function") {
      return this.fail(task, "这个来源暂不支持下载");
    }

    let pages: ChapterImagePage[];
    try {
      const result = await adapter.loadChapterImages({
        ownerUserId: task.ownerUserId,
        module: "comic",
        sourceItemId: source.sourceItemId,
        chapterId: task.chapterId
      });
      pages = [...result.pages].sort((a, b) => a.index - b.index);
    } catch (err) {
      return this.fail(task, friendlyDownloadError(err));
    }

    if (pages.length === 0) {
      return this.fail(task, "这一章没有可下载的页面，可能需要重新登录来源后再试");
    }

    await this.repo.updateTask(task.id, { pagesTotal: pages.length, status: "running", error: null });

    let done = 0;
    for (const page of pages) {
      const fresh = await this.repo.getTaskById(task.id);
      if (!fresh || fresh.status !== "running") {
        return fresh ?? task; // paused / canceled mid-chapter → stop, keep progress
      }
      const coords = { ownerUserId: task.ownerUserId, itemId: task.itemId, chapterId: task.chapterId, pageIndex: page.index };
      if (!(await this.pageStore.hasPage(coords))) {
        let fetched: { bytes: Buffer; mimeType: string };
        try {
          fetched = await this.pageFetcher(page.url, page.headers);
        } catch (err) {
          return this.fail(task, friendlyDownloadError(err));
        }
        await this.pageStore.storePage({ ...coords, bytes: fetched.bytes, mimeType: fetched.mimeType });
      }
      done += 1;
      await this.repo.updateTask(task.id, { pagesDone: done });
    }

    return this.repo.updateTask(task.id, { status: "completed", error: null });
  }

  /** One worker pass: start up to `slots` queued tasks and run each to completion. */
  async tick(): Promise<void> {
    if (this.ticking) {
      return;
    }
    this.ticking = true;
    try {
      const batch = await this.nextBatch();
      await Promise.all(
        batch.map(async (task) => {
          const running = await this.repo.updateTask(task.id, { status: "running" });
          try {
            await this.processTask(running);
          } catch {
            await this.repo.updateTask(task.id, { status: "failed", error: "这一章暂时下载失败，请稍后再试" });
          }
        })
      );
    } finally {
      this.ticking = false;
    }
  }

  start(): void {
    if (this.timer) {
      return;
    }
    this.timer = setInterval(() => {
      void this.tick().catch(() => undefined);
    }, this.pollMs);
    if (typeof this.timer.unref === "function") {
      this.timer.unref();
    }
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private async requireOwned(ownerUserId: string, taskId: string): Promise<DownloadTaskRow> {
    const task = await this.repo.getTask(ownerUserId, taskId);
    if (!task) {
      throw new DownloadTaskNotFoundError();
    }
    return task;
  }

  private async fail(task: DownloadTaskRow, reason: string): Promise<DownloadTaskRow> {
    return this.repo.updateTask(task.id, { status: "failed", error: reason });
  }
}
