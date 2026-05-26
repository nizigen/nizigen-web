import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { deriveAnimeCollectionState } from "@/modules/detail/services/anime-collection-state";
import { readCalendarScheduleMeta } from "@/modules/discover/services/calendar-schedule-meta";
import { LibraryRepository } from "@/modules/library/repositories/library.repository";

type LibraryCardRow = {
  id: string;
  module: string;
  title: string;
  status: string;
  score?: number;
  progress: string;
  coverUrl: string | null;
  progressCurrent: number | null;
  progressTotal: number | null;
  totalEpisodes: number | null;
  nextAiringEpisode: {
    occurAt: string;
    episodeNumber?: number;
    episodeLabel?: string;
    provider?: string;
    recurrence?: string;
  } | null;
  collectionStateKey: string | null;
  collectionStateLabel: string | null;
  updatedAt: string;
};

function isRecord(input: unknown): input is Record<string, unknown> {
  return Boolean(input && typeof input === "object" && !Array.isArray(input));
}

function readBangumiTotalEpisodes(metadata: unknown): number | null {
  if (!isRecord(metadata)) {
    return null;
  }
  const bangumi = metadata.bangumi;
  if (!isRecord(bangumi)) {
    return null;
  }
  const totalEpisodes = bangumi.totalEpisodes;
  return typeof totalEpisodes === "number" && Number.isFinite(totalEpisodes) ? totalEpisodes : null;
}

function getNextAiringEpisode(metadata: unknown) {
  if (!isRecord(metadata)) {
    return null;
  }
  return readCalendarScheduleMeta(metadata);
}

function deriveAnimeCollectionFields(row: {
  status: string;
  progressCurrent: number;
  totalEpisodes: number | null;
  nextAiringEpisode: ReturnType<typeof getNextAiringEpisode>;
}): { key: string; label: string } {
  return deriveAnimeCollectionState({
    status: row.status,
    progressCurrent: row.progressCurrent,
    totalEpisodes: row.totalEpisodes,
    hasFutureAiring: Boolean(row.nextAiringEpisode)
  });
}

@Injectable()
export class LibraryService {
  constructor(private readonly repo: LibraryRepository) {}

  async exportLibrary(ownerUserId: string) {
    const data = await this.repo.exportAll(ownerUserId);
    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      data: {
        items: data.items.map((item) => ({
          id: item.id,
          module: item.module,
          title: item.title,
          subtitle: item.subtitle,
          status: item.status,
          source: item.source,
          sourceItemId: item.sourceItemId,
          coverUrl: item.coverUrl,
          notes: item.notes,
          favorite: item.favorite,
          metadata: item.metadata,
          createdAt: item.createdAt.toISOString(),
          updatedAt: item.updatedAt.toISOString()
        })),
        progressRecords: data.progressRecords.map((progress) => ({
          id: progress.id,
          itemId: progress.itemId,
          current: progress.current,
          total: progress.total,
          unit: progress.unit,
          status: progress.status,
          lastProgressAt: progress.lastProgressAt?.toISOString() ?? null,
          createdAt: progress.createdAt.toISOString(),
          updatedAt: progress.updatedAt.toISOString()
        })),
        ratings: data.ratings.map((rating) => ({
          id: rating.id,
          itemId: rating.itemId,
          score: Number(rating.score),
          createdAt: rating.createdAt.toISOString(),
          updatedAt: rating.updatedAt.toISOString()
        })),
        moments: data.moments.map((moment) => ({
          id: moment.id,
          itemId: moment.itemId,
          module: moment.module,
          contentText: moment.contentText,
          moodTag: moment.moodTag,
          anchorJson: moment.anchorJson,
          createdAt: moment.createdAt.toISOString(),
          updatedAt: moment.updatedAt.toISOString()
        })),
        albumAssets: data.albumAssets.map((asset) => ({
          id: asset.id,
          hash: asset.hash,
          storageKey: asset.storageKey,
          cloudProvider: asset.cloudProvider,
          originalFilename: asset.originalFilename,
          mimeType: asset.mimeType,
          sizeBytes: asset.sizeBytes,
          width: asset.width,
          height: asset.height,
          caption: asset.caption,
          sourceType: asset.sourceType,
          importedAt: asset.importedAt.toISOString(),
          localFileDeletedAt: asset.localFileDeletedAt?.toISOString() ?? null,
          deletedAt: asset.deletedAt?.toISOString() ?? null,
          createdAt: asset.createdAt.toISOString(),
          updatedAt: asset.updatedAt.toISOString()
        })),
        albumFolders: data.albumFolders.map((folder) => ({
          id: folder.id,
          name: folder.name,
          folderType: folder.folderType,
          parentId: folder.parentId,
          module: folder.module,
          itemId: folder.itemId,
          coverAssetId: folder.coverAssetId,
          deletedAt: folder.deletedAt?.toISOString() ?? null,
          createdAt: folder.createdAt.toISOString(),
          updatedAt: folder.updatedAt.toISOString()
        })),
        albumReferences: data.albumReferences.map((reference) => ({
          id: reference.id,
          assetId: reference.assetId,
          folderId: reference.folderId,
          refType: reference.refType,
          module: reference.module,
          itemId: reference.itemId,
          deletedAt: reference.deletedAt?.toISOString() ?? null,
          createdAt: reference.createdAt.toISOString(),
          updatedAt: reference.updatedAt.toISOString()
        }))
      }
    };
  }

  async importLibrary(ownerUserId: string, payload: unknown) {
    const parsed = this.parseLibraryBackup(payload);
    const allocator = createLibraryItemIdAllocator(parsed.items.map((item) => String(item.id ?? "")));
    const result = await this.repo.importAll(ownerUserId, parsed, allocator.allocateItemId, allocator.remapItemId);

    return {
      importedAt: new Date().toISOString(),
      ...result
    };
  }

  async getModuleCards(ownerUserId: string, module: ModuleType) {
    const [items, ratings, progress] = await Promise.all([
      this.repo.listByModule(ownerUserId, module),
      this.repo.listRatings(ownerUserId),
      this.repo.listProgress(ownerUserId)
    ]);

    const ratingMap = new Map(ratings.map((r: { itemId: string; score: unknown }) => [r.itemId, Number(r.score)]));
    const progressMap = new Map(progress.map((p: { itemId: string; current: number; total: number | null; unit: string; status: string }) => [p.itemId, p]));

    return items.map((item: { id: string; module: string; title: string; status: string; coverUrl: string | null; metadata: unknown; updatedAt: Date }) => {
      const progressRow = progressMap.get(item.id);
      const current = progressRow?.current ?? 0;
      const totalEpisodes = module === "anime" ? readBangumiTotalEpisodes(item.metadata) : null;
      const nextAiringEpisode = module === "anime" ? getNextAiringEpisode(item.metadata) : null;
      const collectionState = module === "anime"
        ? deriveAnimeCollectionFields({
            status: item.status,
            progressCurrent: current,
            totalEpisodes,
            nextAiringEpisode
          })
        : null;

      return {
        id: item.id,
        module: item.module,
        title: item.title,
        status: item.status,
        score: ratingMap.get(item.id),
        progress: progressRow ? `${progressRow.current}${progressRow.total ? `/${progressRow.total}` : ""} ${progressRow.unit}` : "未开始",
        coverUrl: item.coverUrl,
        progressCurrent: current,
        progressTotal: progressRow?.total ?? totalEpisodes,
        totalEpisodes,
        nextAiringEpisode,
        collectionStateKey: collectionState?.key ?? null,
        collectionStateLabel: collectionState?.label ?? null,
        updatedAt: item.updatedAt.toISOString()
      } satisfies LibraryCardRow;
    });
  }

  private parseLibraryBackup(payload: unknown): {
    items: Array<Record<string, unknown>>;
    progressRecords: Array<Record<string, unknown>>;
    ratings: Array<Record<string, unknown>>;
    moments: Array<Record<string, unknown>>;
  } {
    if (!isRecord(payload) || payload.schemaVersion !== 1 || !isRecord(payload.data)) {
      throw new Error("UNSUPPORTED_LIBRARY_BACKUP");
    }
    const data = payload.data;
    const items = this.readRecordArray(data.items).filter((item) => this.isValidLibraryItem(item));
    return {
      items,
      progressRecords: this.readRecordArray(data.progressRecords),
      ratings: this.readRecordArray(data.ratings),
      moments: this.readRecordArray(data.moments)
    };
  }

  private readRecordArray(input: unknown): Array<Record<string, unknown>> {
    return Array.isArray(input) ? input.filter((item): item is Record<string, unknown> => isRecord(item)) : [];
  }

  private isValidLibraryItem(item: Record<string, unknown>): boolean {
    return (
      typeof item.id === "string" &&
      typeof item.title === "string" &&
      ["anime", "comic", "novel", "game", "goods"].includes(String(item.module))
    );
  }
}

export function createLibraryItemIdAllocator(seedIds: string[] = []) {
  const itemIdMap = new Map(seedIds.filter(Boolean).map((id) => [id, id]));
  const allocateItemId = (inputId: string) => {
    if (!inputId) return "";
    const existing = itemIdMap.get(inputId);
    if (existing) return existing;
    const next = randomUUID();
    itemIdMap.set(inputId, next);
    return next;
  };
  const remapItemId = (inputId: string, nextId: string) => {
    if (inputId && nextId) {
      itemIdMap.set(inputId, nextId);
    }
  };
  const readItemId = (inputId: string) => itemIdMap.get(inputId);
  return { allocateItemId, remapItemId, readItemId };
}
