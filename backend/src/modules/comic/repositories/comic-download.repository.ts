import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "@/infra/prisma/prisma.service";
import { ComicDownloadRepo, DownloadStatus, DownloadTaskRow } from "@/modules/comic/services/comic-download.service";

const ACTIVE_STATUSES = ["queued", "running", "paused"];

type TaskRecord = {
  id: string;
  ownerUserId: string;
  itemId: string;
  chapterId: string;
  chapterTitle: string | null;
  status: string;
  pagesTotal: number;
  pagesDone: number;
  queueOrder: number;
  error: string | null;
};

function toRow(r: TaskRecord): DownloadTaskRow {
  return {
    id: r.id,
    ownerUserId: r.ownerUserId,
    itemId: r.itemId,
    chapterId: r.chapterId,
    chapterTitle: r.chapterTitle ?? null,
    status: r.status as DownloadStatus,
    pagesTotal: r.pagesTotal,
    pagesDone: r.pagesDone,
    queueOrder: r.queueOrder,
    error: r.error ?? null
  };
}

@Injectable()
export class ComicDownloadRepository implements ComicDownloadRepo {
  constructor(private readonly prisma: PrismaService) {}

  async listActiveByItem(ownerUserId: string, itemId: string): Promise<DownloadTaskRow[]> {
    const rows = await this.prisma.comicDownloadTask.findMany({
      where: { ownerUserId, itemId, deletedAt: null, status: { in: ACTIVE_STATUSES } }
    });
    return rows.map(toRow);
  }

  async nextQueueOrder(ownerUserId: string): Promise<number> {
    const top = await this.prisma.comicDownloadTask.findFirst({
      where: { ownerUserId, deletedAt: null },
      orderBy: { queueOrder: "desc" }
    });
    return top ? top.queueOrder + 1 : 0;
  }

  async minActiveQueueOrder(ownerUserId: string): Promise<number | null> {
    const bottom = await this.prisma.comicDownloadTask.findFirst({
      where: { ownerUserId, deletedAt: null, status: { in: ACTIVE_STATUSES } },
      orderBy: { queueOrder: "asc" }
    });
    return bottom ? bottom.queueOrder : null;
  }

  async createTask(input: {
    ownerUserId: string;
    itemId: string;
    chapterId: string;
    chapterTitle: string | null;
    status: DownloadStatus;
    queueOrder: number;
  }): Promise<DownloadTaskRow> {
    const r = await this.prisma.comicDownloadTask.create({
      data: {
        ownerUserId: input.ownerUserId,
        itemId: input.itemId,
        chapterId: input.chapterId,
        chapterTitle: input.chapterTitle,
        status: input.status,
        queueOrder: input.queueOrder
      }
    });
    return toRow(r);
  }

  async getTask(ownerUserId: string, taskId: string): Promise<DownloadTaskRow | null> {
    const r = await this.prisma.comicDownloadTask.findFirst({ where: { id: taskId, ownerUserId, deletedAt: null } });
    return r ? toRow(r) : null;
  }

  async getTaskById(taskId: string): Promise<DownloadTaskRow | null> {
    const r = await this.prisma.comicDownloadTask.findFirst({ where: { id: taskId, deletedAt: null } });
    return r ? toRow(r) : null;
  }

  async updateTask(taskId: string, patch: Partial<DownloadTaskRow>): Promise<DownloadTaskRow> {
    const data: Prisma.ComicDownloadTaskUpdateInput = {};
    if (patch.status !== undefined) data.status = patch.status;
    if (patch.pagesTotal !== undefined) data.pagesTotal = patch.pagesTotal;
    if (patch.pagesDone !== undefined) data.pagesDone = patch.pagesDone;
    if (patch.queueOrder !== undefined) data.queueOrder = patch.queueOrder;
    if (patch.error !== undefined) data.error = patch.error;
    if (patch.chapterTitle !== undefined) data.chapterTitle = patch.chapterTitle;
    const r = await this.prisma.comicDownloadTask.update({ where: { id: taskId }, data });
    return toRow(r);
  }

  async listQueued(limit?: number): Promise<DownloadTaskRow[]> {
    const rows = await this.prisma.comicDownloadTask.findMany({
      where: { status: "queued", deletedAt: null },
      orderBy: { queueOrder: "asc" },
      ...(limit != null ? { take: limit } : {})
    });
    return rows.map(toRow);
  }

  async listRunning(): Promise<DownloadTaskRow[]> {
    const rows = await this.prisma.comicDownloadTask.findMany({ where: { status: "running", deletedAt: null } });
    return rows.map(toRow);
  }

  async getItemSource(ownerUserId: string, itemId: string): Promise<{ source: string | null; sourceItemId: string | null } | null> {
    const item = await this.prisma.contentItem.findFirst({
      where: { id: itemId, ownerUserId, deletedAt: null },
      select: { source: true, sourceItemId: true }
    });
    return item ? { source: item.source, sourceItemId: item.sourceItemId } : null;
  }

  async listCompletedByOwner(ownerUserId: string): Promise<DownloadTaskRow[]> {
    const rows = await this.prisma.comicDownloadTask.findMany({
      where: { ownerUserId, status: "completed", deletedAt: null },
      orderBy: { queueOrder: "asc" }
    });
    return rows.map(toRow);
  }

  async listCompletedByItem(ownerUserId: string, itemId: string): Promise<DownloadTaskRow[]> {
    const rows = await this.prisma.comicDownloadTask.findMany({
      where: { ownerUserId, itemId, status: "completed", deletedAt: null },
      orderBy: { queueOrder: "asc" }
    });
    return rows.map(toRow);
  }

  /** All of an owner's tasks (active + terminal) for the download manager view. */
  async listByOwner(ownerUserId: string): Promise<DownloadTaskRow[]> {
    const rows = await this.prisma.comicDownloadTask.findMany({
      where: { ownerUserId, deletedAt: null },
      orderBy: { queueOrder: "asc" }
    });
    return rows.map(toRow);
  }

  /** Chapter list (chapterId + title) from the item's stored metadata, for enqueue title enrichment / whole-comic. */
  async getItemChapters(ownerUserId: string, itemId: string): Promise<Array<{ chapterId: string; title: string | null }>> {
    const item = await this.prisma.contentItem.findFirst({
      where: { id: itemId, ownerUserId, deletedAt: null },
      select: { metadata: true }
    });
    const meta = item?.metadata;
    const container = meta && typeof meta === "object" ? (meta as Record<string, unknown>).chapters : undefined;
    const list: unknown[] = Array.isArray(container)
      ? container
      : container && typeof container === "object" && Array.isArray((container as Record<string, unknown>).items)
        ? ((container as Record<string, unknown>).items as unknown[])
        : [];
    const result: Array<{ chapterId: string; title: string | null }> = [];
    for (const entry of list) {
      if (!entry || typeof entry !== "object") {
        continue;
      }
      const c = entry as Record<string, unknown>;
      const chapterId = typeof c.chapterId === "string" ? c.chapterId : typeof c.id === "string" ? c.id : "";
      if (!chapterId) {
        continue;
      }
      const title = typeof c.title === "string" ? c.title : typeof c.name === "string" ? c.name : null;
      result.push({ chapterId, title });
    }
    return result;
  }

  async getItemSummaries(
    ownerUserId: string,
    itemIds: string[]
  ): Promise<Array<{ id: string; title: string; coverUrl: string | null }>> {
    if (itemIds.length === 0) {
      return [];
    }
    const rows = await this.prisma.contentItem.findMany({
      where: { id: { in: itemIds }, ownerUserId, deletedAt: null },
      select: { id: true, title: true, coverUrl: true }
    });
    return rows.map((row) => ({ id: row.id, title: row.title, coverUrl: row.coverUrl ?? null }));
  }

  async deleteLocalByItem(ownerUserId: string, itemId: string): Promise<void> {
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.comicPageAsset.updateMany({
        where: { ownerUserId, itemId, deletedAt: null },
        data: { deletedAt: now, localFileDeletedAt: now }
      }),
      this.prisma.comicDownloadTask.updateMany({
        where: { ownerUserId, itemId, deletedAt: null },
        data: { deletedAt: now }
      })
    ]);
  }

  async clearFavoriteAndHistory(ownerUserId: string, itemId: string): Promise<void> {
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.contentItem.updateMany({
        where: { id: itemId, ownerUserId, deletedAt: null },
        data: { favorite: false }
      }),
      this.prisma.progressRecord.updateMany({
        where: { ownerUserId, itemId, deletedAt: null },
        data: { deletedAt: now }
      })
    ]);
  }
}
