import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { deriveAnimeCollectionState } from "@/modules/detail/services/anime-collection-state";
import { readAnimeTotalEpisodes } from "@/modules/detail/services/anime-metadata";
import { hasGenericComicChapterPlaceholder, readComicSourceProgressCurrent, readComicTotalChapters } from "@/modules/detail/services/comic-metadata";
import { DiscoverHit } from "@/modules/discover/adapters/discover-adapter.types";
import { createVeneraComicSearchAdapters } from "@/modules/discover/adapters/venera-comic-search-adapter";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";
import { readCalendarScheduleMeta } from "@/modules/discover/services/calendar-schedule-meta";
import { LibraryRepository } from "@/modules/library/repositories/library.repository";

type LibraryCardRow = {
  id: string;
  module: string;
  title: string;
  subtitle: string | null;
  status: string;
  score?: number;
  progress: string;
  coverUrl: string | null;
  tags: string[];
  aliases: string[];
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

type LibraryItemRow = {
  id: string;
  module: string;
  title: string;
  subtitle: string | null;
  status: string;
  source: string | null;
  sourceItemId: string | null;
  coverUrl: string | null;
  metadata: unknown;
  updatedAt: Date;
};

type LibraryFolderSourceSync = {
  source: string;
  sourceFolderId: string;
  sourceFolderName: string | null;
  pageLimit: number;
  boundAt: string;
  lastSyncedAt: string | null;
  syncHistory: LibraryFolderSourceSyncHistory[];
};

type LibraryFolderSourceSyncHistory = {
  syncedAt: string;
  createdCount: number;
  existingCount: number;
  failedCount: number;
  progressSyncedCount: number;
  itemCount: number;
};

type LibrarySourceRefreshFailure = {
  title: string;
  reason: string;
};

type SourceRefreshResult = {
  status: "refreshed" | "skipped" | "failed";
  failure?: LibrarySourceRefreshFailure;
};

function isRecord(input: unknown): input is Record<string, unknown> {
  return Boolean(input && typeof input === "object" && !Array.isArray(input));
}

function text(input: unknown): string | null {
  return typeof input === "string" && input.trim() ? input.trim() : null;
}

function uniqueText(values: unknown[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const normalized = text(value);
    if (!normalized) {
      continue;
    }
    const key = normalized.toLocaleLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(normalized);
  }
  return result;
}

function readTextList(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input.flatMap((entry) => {
      if (typeof entry === "string") {
        return text(entry) ? [text(entry) as string] : [];
      }
      if (isRecord(entry)) {
        return uniqueText([entry.name, entry.title, entry.label]);
      }
      return [];
    });
  }
  if (typeof input === "string") {
    return uniqueText(input.split(/[,，/、]/u));
  }
  return [];
}

function readTitleCandidateValues(input: unknown): string[] {
  if (!isRecord(input)) {
    return [];
  }
  return uniqueText(Object.values(input).map((value) => (typeof value === "string" ? value : null)));
}

function readLibraryCardTags(metadata: unknown): string[] {
  if (!isRecord(metadata)) {
    return [];
  }
  return uniqueText([
    ...readTextList(metadata.tags),
    ...readTextList(metadata.categories),
    ...readTextList(metadata.genres)
  ]);
}

function readLibraryCardAliases(metadata: unknown, subtitle: unknown): string[] {
  if (!isRecord(metadata)) {
    return uniqueText([subtitle]);
  }
  return uniqueText([
    subtitle,
    metadata.author,
    metadata.artist,
    metadata.creator,
    ...readTextList(metadata.authors),
    ...readTextList(metadata.aliases),
    ...readTextList(metadata.titleAliases),
    ...readTitleCandidateValues(metadata.titleCandidates)
  ]);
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

function mapLibraryCard(
  item: { id: string; module: string; title: string; subtitle?: string | null; status: string; coverUrl: string | null; metadata: unknown; updatedAt: Date },
  module: ModuleType,
  ratingMap: Map<string, number>,
  progressMap: Map<string, { current: number; total: number | null; unit: string; status: string }>
): LibraryCardRow {
  const progressRow = progressMap.get(item.id);
  const sourceProgressCurrent = module === "comic" ? readComicSourceProgressCurrent(item.metadata) : null;
  const current =
    module === "comic" && sourceProgressCurrent !== null
      ? Math.max(progressRow?.current ?? 0, sourceProgressCurrent)
      : progressRow?.current ?? 0;
  const hasGenericChapterPlaceholder = module === "comic" && hasGenericComicChapterPlaceholder(item.metadata);
  const rawProgressTotal = typeof progressRow?.total === "number" && progressRow.total > 0 ? progressRow.total : null;
  const totalEpisodes =
    module === "anime"
      ? readAnimeTotalEpisodes(item.metadata)
      : module === "comic"
        ? readComicTotalChapters(item.metadata)
        : null;
  const hasSourceProgressOnlyProgressTotal =
    module === "comic" &&
    totalEpisodes === null &&
    sourceProgressCurrent !== null &&
    rawProgressTotal !== null &&
    rawProgressTotal <= sourceProgressCurrent;
  const progressTotal = (hasGenericChapterPlaceholder && rawProgressTotal === 1) || hasSourceProgressOnlyProgressTotal
    ? null
    : rawProgressTotal;
  const effectiveProgressTotal =
    module === "comic" && progressTotal !== null && totalEpisodes !== null
      ? Math.max(progressTotal, totalEpisodes)
      : progressTotal;
  const displayProgressTotal = effectiveProgressTotal ?? totalEpisodes;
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
    subtitle: item.subtitle ?? null,
    status: item.status,
    score: ratingMap.get(item.id),
    progress: progressRow || current > 0 ? `${current}${displayProgressTotal ? `/${displayProgressTotal}` : ""} ${progressRow?.unit ?? "章"}` : "未开始",
    coverUrl: item.coverUrl,
    tags: readLibraryCardTags(item.metadata),
    aliases: readLibraryCardAliases(item.metadata, item.subtitle),
    progressCurrent: current,
    progressTotal: displayProgressTotal,
    totalEpisodes,
    nextAiringEpisode,
    collectionStateKey: collectionState?.key ?? null,
    collectionStateLabel: collectionState?.label ?? null,
    updatedAt: item.updatedAt.toISOString()
  };
}

function mergeMetadata(current: unknown, next: unknown): Record<string, unknown> {
  return {
    ...(isRecord(current) ? current : {}),
    ...(isRecord(next) ? next : {})
  };
}

function mergeSourceHitMetadata(current: unknown, hit: DiscoverHit): Record<string, unknown> {
  const merged = mergeMetadata(current, hit.meta);
  if (hit.tags && hit.tags.length > 0) {
    merged.tags = uniqueText([
      ...readTextList(merged.tags),
      ...hit.tags
    ]);
  }
  if (hit.summary) {
    merged.summary = hit.summary;
  }
  return merged;
}

function readNonNegativeInt(input: unknown): number {
  const value = typeof input === "number" ? input : Number.parseInt(String(input ?? ""), 10);
  return Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
}

function normalizeFolderSourceSyncHistoryEntry(input: unknown): LibraryFolderSourceSyncHistory | null {
  if (!isRecord(input)) {
    return null;
  }
  const syncedAt = typeof input.syncedAt === "string" && input.syncedAt.trim() ? input.syncedAt.trim() : "";
  if (!syncedAt) {
    return null;
  }
  const createdCount = readNonNegativeInt(input.createdCount);
  const existingCount = readNonNegativeInt(input.existingCount);
  const failedCount = readNonNegativeInt(input.failedCount);
  const progressSyncedCount = readNonNegativeInt(input.progressSyncedCount);
  const itemCount = readNonNegativeInt(input.itemCount) || createdCount + existingCount + failedCount;
  return {
    syncedAt,
    createdCount,
    existingCount,
    failedCount,
    progressSyncedCount,
    itemCount
  };
}

function normalizeFolderSourceSyncHistory(input: unknown): LibraryFolderSourceSyncHistory[] {
  return Array.isArray(input)
    ? input
        .map(normalizeFolderSourceSyncHistoryEntry)
        .filter((entry): entry is LibraryFolderSourceSyncHistory => Boolean(entry))
        .slice(0, 5)
    : [];
}

function normalizeFolderSourceSync(input: unknown): LibraryFolderSourceSync | null {
  if (!isRecord(input)) {
    return null;
  }
  const source = typeof input.source === "string" ? input.source.trim() : "";
  const sourceFolderId = typeof input.sourceFolderId === "string" ? input.sourceFolderId.trim() : "";
  const pageLimit = typeof input.pageLimit === "number" ? input.pageLimit : Number.parseInt(String(input.pageLimit ?? ""), 10);
  if (!source || !sourceFolderId || !Number.isFinite(pageLimit) || pageLimit < 1) {
    return null;
  }
  const sourceFolderName = typeof input.sourceFolderName === "string" && input.sourceFolderName.trim() ? input.sourceFolderName.trim() : null;
  const boundAt = typeof input.boundAt === "string" && input.boundAt.trim() ? input.boundAt.trim() : new Date().toISOString();
  const lastSyncedAt = typeof input.lastSyncedAt === "string" && input.lastSyncedAt.trim() ? input.lastSyncedAt.trim() : null;
  return {
    source,
    sourceFolderId,
    sourceFolderName,
    pageLimit: Math.max(1, Math.min(20, Math.floor(pageLimit))),
    boundAt,
    lastSyncedAt,
    syncHistory: normalizeFolderSourceSyncHistory(input.syncHistory)
  };
}

async function mapBounded<T, R>(items: T[], limit: number, mapper: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  let index = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const currentIndex = index;
      index += 1;
      results[currentIndex] = await mapper(items[currentIndex]);
    }
  });
  await Promise.all(workers);
  return results;
}

@Injectable()
export class LibraryService {
  private readonly comicDetailAdapters: Record<string, { getBySourceItemId(input: { ownerUserId: string; module: ModuleType; sourceItemId: string }): Promise<DiscoverHit | null> }>;

  constructor(
    private readonly repo: LibraryRepository,
    discoverRepo: DiscoverRepository
  ) {
    this.comicDetailAdapters = Object.fromEntries(
      createVeneraComicSearchAdapters(discoverRepo)
        .filter((adapter) => adapter.getBySourceItemId)
        .map((adapter) => [adapter.source, adapter])
    );
  }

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

  async exportFolder(ownerUserId: string, module: ModuleType, folderId: string) {
    const data = await this.repo.exportFolder(ownerUserId, module, folderId);
    if (!data) {
      return null;
    }
    return {
      schemaVersion: 1,
      kind: "library-folder",
      exportedAt: new Date().toISOString(),
      folder: {
        id: data.folder.id,
        module: data.folder.module,
        name: data.folder.name,
        parentId: data.folder.parentId,
        sourceSync: normalizeFolderSourceSync(data.folder.sourceSyncJson),
        itemCount: data.items.length,
        createdAt: data.folder.createdAt.toISOString(),
        updatedAt: data.folder.updatedAt.toISOString()
      },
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

  async importFolder(ownerUserId: string, module: ModuleType, folderId: string, payload: unknown) {
    const parsed = this.parseLibraryFolderBackup(module, payload);
    const sourceItemIds = parsed.items.map((item) => String(item.id ?? "")).filter(Boolean);
    const allocator = createLibraryItemIdAllocator(sourceItemIds);
    const result = await this.repo.importAll(ownerUserId, parsed, allocator.allocateItemId, allocator.remapItemId);
    const importedItemIds = sourceItemIds
      .map((itemId) => allocator.readItemId(itemId))
      .filter((itemId): itemId is string => Boolean(itemId));
    const folderMoveResult = importedItemIds.length > 0
      ? await this.repo.moveItemsToFolder(ownerUserId, module, folderId, importedItemIds)
      : { moved: 0 };

    return {
      importedAt: new Date().toISOString(),
      folderItemCount: folderMoveResult.moved,
      ...result
    };
  }

  async getModuleCards(ownerUserId: string, module: ModuleType) {
    const [rawItems, ratings, progress] = await Promise.all([
      this.repo.listByModule(ownerUserId, module),
      this.repo.listRatings(ownerUserId),
      this.repo.listProgress(ownerUserId)
    ]);
    const items = module === "comic"
      ? await this.enrichMissingComicTotals(ownerUserId, rawItems as LibraryItemRow[])
      : rawItems;

    const ratingMap = new Map(ratings.map((r: { itemId: string; score: unknown }) => [r.itemId, Number(r.score)]));
    const progressMap = new Map(progress.map((p: { itemId: string; current: number; total: number | null; unit: string; status: string }) => [p.itemId, p]));

    return items.map((item) => mapLibraryCard(item, module, ratingMap, progressMap));
  }

  private async enrichMissingComicTotals(ownerUserId: string, items: LibraryItemRow[]) {
    const missing = items.filter((item) => {
      if (!item.source || !item.sourceItemId || readComicTotalChapters(item.metadata) !== null) {
        return false;
      }
      return Boolean(this.comicDetailAdapters[item.source]);
    });
    if (missing.length === 0) {
      return items;
    }

    const enriched = new Map<string, Record<string, unknown>>();
    await mapBounded(missing, 4, async (item) => {
      const adapter = item.source ? this.comicDetailAdapters[item.source] : null;
      if (!adapter || !item.sourceItemId) {
        return;
      }
      const hit = await adapter.getBySourceItemId({ ownerUserId, module: "comic", sourceItemId: item.sourceItemId }).catch(() => null);
      const nextMetadata = mergeMetadata(item.metadata, hit?.meta);
      const total = readComicTotalChapters(nextMetadata);
      if (total === null) {
        return;
      }
      enriched.set(item.id, nextMetadata);
      await this.repo.patchItemMetadata(ownerUserId, item.id, nextMetadata);
    });

    return items.map((item) => {
      const metadata = enriched.get(item.id);
      return metadata ? { ...item, metadata } : item;
    });
  }

  async listFolders(ownerUserId: string, module: ModuleType) {
    const { folders, counts } = await this.repo.listFolders(ownerUserId, module);
    const countMap = new Map(counts.map((row) => [row.folderId, row._count.itemId]));
    return folders.map((folder) => ({
      id: folder.id,
      module: folder.module,
      name: folder.name,
      parentId: folder.parentId,
      coverItemId: folder.coverItemId,
      sourceSync: normalizeFolderSourceSync(folder.sourceSyncJson),
      itemCount: countMap.get(folder.id) ?? 0,
      createdAt: folder.createdAt.toISOString(),
      updatedAt: folder.updatedAt.toISOString()
    }));
  }

  async createFolder(ownerUserId: string, module: ModuleType, input: { name: string; parentId?: string }) {
    const folder = await this.repo.createFolder(ownerUserId, module, input);
    return {
      id: folder.id,
      module: folder.module,
      name: folder.name,
      parentId: folder.parentId,
      sourceSync: normalizeFolderSourceSync(folder.sourceSyncJson),
      itemCount: 0,
      createdAt: folder.createdAt.toISOString(),
      updatedAt: folder.updatedAt.toISOString()
    };
  }

  async listItemFolders(ownerUserId: string, module: ModuleType, itemId: string) {
    const [folders, folderIds] = await Promise.all([
      this.listFolders(ownerUserId, module),
      this.repo.listItemFolderIds(ownerUserId, module, itemId)
    ]);
    const activeFolderIds = new Set(folderIds);
    return folders.map((folder) => ({
      ...folder,
      containsItem: activeFolderIds.has(folder.id)
    }));
  }

  async bindFolderSourceSync(
    ownerUserId: string,
    module: ModuleType,
    folderId: string,
    input: {
      source: string;
      sourceFolderId: string;
      sourceFolderName?: string;
      pageLimit: number;
      lastSyncedAt?: string | null;
      lastSyncSummary?: Omit<LibraryFolderSourceSyncHistory, "syncedAt">;
    }
  ) {
    const requestedLastSyncedAt = typeof input.lastSyncedAt === "string" && input.lastSyncedAt.trim()
      ? input.lastSyncedAt.trim()
      : null;
    const previousSourceSync = normalizeFolderSourceSync(await this.repo.getFolderSourceSync(ownerUserId, module, folderId));
    const nextSourceSync = normalizeFolderSourceSync({
      source: input.source,
      sourceFolderId: input.sourceFolderId,
      sourceFolderName: input.sourceFolderName,
      pageLimit: input.pageLimit,
      boundAt: new Date().toISOString(),
      lastSyncedAt: requestedLastSyncedAt
    });
    if (!nextSourceSync) {
      return null;
    }
    const isSameSourceFolder = Boolean(
      previousSourceSync &&
      previousSourceSync.source === nextSourceSync.source &&
      previousSourceSync.sourceFolderId === nextSourceSync.sourceFolderId
    );
    const historyEntry = input.lastSyncSummary
      ? normalizeFolderSourceSyncHistoryEntry({
          ...input.lastSyncSummary,
          syncedAt: requestedLastSyncedAt ?? new Date().toISOString()
        })
      : null;
    const previousHistory = isSameSourceFolder && previousSourceSync ? previousSourceSync.syncHistory : [];
    const sourceSync = {
      ...nextSourceSync,
      boundAt: isSameSourceFolder && previousSourceSync ? previousSourceSync.boundAt : nextSourceSync.boundAt,
      lastSyncedAt: requestedLastSyncedAt ?? (isSameSourceFolder && previousSourceSync ? previousSourceSync.lastSyncedAt : null),
      syncHistory: historyEntry ? [historyEntry, ...previousHistory].slice(0, 5) : previousHistory
    };
    const folder = await this.repo.updateFolderSourceSync(ownerUserId, module, folderId, sourceSync);
    if (!folder) {
      return null;
    }
    return {
      id: folder.id,
      module: folder.module,
      name: folder.name,
      parentId: folder.parentId,
      coverItemId: folder.coverItemId,
      sourceSync: normalizeFolderSourceSync(folder.sourceSyncJson),
      itemCount: 0,
      createdAt: folder.createdAt.toISOString(),
      updatedAt: folder.updatedAt.toISOString()
    };
  }

  async deleteFolder(ownerUserId: string, module: ModuleType, folderId: string, cleanupReferences = true) {
    const result = await this.repo.deleteFolder(ownerUserId, module, folderId, cleanupReferences);
    return { id: folderId, deleted: result.deleted };
  }

  async moveItemsToFolder(ownerUserId: string, module: ModuleType, folderId: string, itemIds: string[]) {
    return this.repo.moveItemsToFolder(ownerUserId, module, folderId, itemIds);
  }

  async reorderFolderItems(ownerUserId: string, module: ModuleType, folderId: string, itemIds: string[]) {
    return this.repo.reorderFolderItems(ownerUserId, module, folderId, itemIds);
  }

  async removeItemFromFolder(ownerUserId: string, module: ModuleType, folderId: string, itemId: string) {
    return this.repo.removeItemFromFolder(ownerUserId, module, folderId, itemId);
  }

  async getFolderCards(ownerUserId: string, module: ModuleType, folderId: string, input?: { page?: number; pageSize?: number; sort?: string }) {
    const page = Math.max(1, input?.page ?? 1);
    const pageSize = Math.max(1, Math.min(100, input?.pageSize ?? 60));
    const [{ items, total }, ratings, progress] = await Promise.all([
      this.repo.listFolderItems(ownerUserId, module, folderId, { page, pageSize, sort: input?.sort }),
      this.repo.listRatings(ownerUserId),
      this.repo.listProgress(ownerUserId)
    ]);
    const ratingMap = new Map(ratings.map((r: { itemId: string; score: unknown }) => [r.itemId, Number(r.score)]));
    const progressMap = new Map(progress.map((p: { itemId: string; current: number; total: number | null; unit: string; status: string }) => [p.itemId, p]));
    return {
      items: items.map((item) => mapLibraryCard(item, module, ratingMap, progressMap)),
      page,
      pageSize,
      total,
      hasMore: page * pageSize < total
    };
  }

  private async refreshItemSourceMetadata(
    ownerUserId: string,
    module: ModuleType,
    item: LibraryItemRow
  ): Promise<SourceRefreshResult> {
    if (!item.source || !item.sourceItemId) {
      return { status: "skipped" };
    }
    const adapter = module === "comic" ? this.comicDetailAdapters[item.source] : null;
    if (!adapter) {
      return { status: "skipped" };
    }
    const hit = await adapter.getBySourceItemId({ ownerUserId, module, sourceItemId: item.sourceItemId }).catch(() => null);
    if (!hit) {
      return { status: "failed", failure: { title: item.title, reason: "来源详情暂时拉不到" } };
    }
    await this.repo.patchItemSourceMetadata(ownerUserId, item.id, {
      title: hit.title,
      subtitle: hit.subtitle ?? null,
      coverUrl: hit.coverUrl ?? null,
      metadata: mergeSourceHitMetadata(item.metadata, hit)
    });
    return { status: "refreshed" };
  }

  private tallySourceRefresh(results: SourceRefreshResult[]) {
    let refreshedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;
    const failures: LibrarySourceRefreshFailure[] = [];
    for (const result of results) {
      if (result.status === "refreshed") {
        refreshedCount += 1;
      } else if (result.status === "failed") {
        failedCount += 1;
        if (result.failure) {
          failures.push(result.failure);
        }
      } else {
        skippedCount += 1;
      }
    }
    return { refreshedCount, skippedCount, failedCount, failures: failures.slice(0, 5) };
  }

  async refreshFolderSourceMetadata(ownerUserId: string, module: ModuleType, folderId: string) {
    const pageSize = 100;
    const { items, total } = await this.repo.listFolderItems(ownerUserId, module, folderId, { page: 1, pageSize });
    const results = await mapBounded(items as LibraryItemRow[], 4, (item) =>
      this.refreshItemSourceMetadata(ownerUserId, module, item)
    );
    return {
      itemCount: items.length,
      total,
      ...this.tallySourceRefresh(results)
    };
  }

  async refreshItemsSourceMetadata(ownerUserId: string, module: ModuleType, itemIds: string[]) {
    const uniqueIds = Array.from(
      new Set(
        itemIds
          .filter((id): id is string => typeof id === "string" && id.trim().length > 0)
          .map((id) => id.trim())
      )
    ).slice(0, 100);
    const items =
      uniqueIds.length > 0
        ? ((await this.repo.listItemsByIds(ownerUserId, module, uniqueIds)) as LibraryItemRow[])
        : [];
    const results = await mapBounded(items, 4, (item) => this.refreshItemSourceMetadata(ownerUserId, module, item));
    return {
      requestedCount: uniqueIds.length,
      itemCount: items.length,
      ...this.tallySourceRefresh(results)
    };
  }

  private parseLibraryBackup(payload: unknown): {
    items: Array<Record<string, unknown>>;
    progressRecords: Array<Record<string, unknown>>;
    ratings: Array<Record<string, unknown>>;
    moments: Array<Record<string, unknown>>;
    albumAssets: Array<Record<string, unknown>>;
    albumFolders: Array<Record<string, unknown>>;
    albumReferences: Array<Record<string, unknown>>;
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
      moments: this.readRecordArray(data.moments),
      albumAssets: this.readRecordArray(data.albumAssets),
      albumFolders: this.readRecordArray(data.albumFolders),
      albumReferences: this.readRecordArray(data.albumReferences)
    };
  }

  private parseLibraryFolderBackup(module: ModuleType, payload: unknown): {
    items: Array<Record<string, unknown>>;
    progressRecords: Array<Record<string, unknown>>;
    ratings: Array<Record<string, unknown>>;
    moments: Array<Record<string, unknown>>;
    albumAssets: Array<Record<string, unknown>>;
    albumFolders: Array<Record<string, unknown>>;
    albumReferences: Array<Record<string, unknown>>;
  } {
    if (!isRecord(payload) || payload.schemaVersion !== 1 || payload.kind !== "library-folder" || !isRecord(payload.data)) {
      throw new Error("UNSUPPORTED_LIBRARY_FOLDER_BACKUP");
    }
    const data = payload.data;
    const itemIds = new Set<string>();
    const items = this.readRecordArray(data.items).filter((item) => {
      if (!this.isValidLibraryItem(item) || item.module !== module) {
        return false;
      }
      itemIds.add(String(item.id));
      return true;
    });
    const belongsToFolderItem = (record: Record<string, unknown>) => typeof record.itemId === "string" && itemIds.has(record.itemId);
    return {
      items,
      progressRecords: this.readRecordArray(data.progressRecords).filter(belongsToFolderItem),
      ratings: this.readRecordArray(data.ratings).filter(belongsToFolderItem),
      moments: this.readRecordArray(data.moments).filter((moment) => belongsToFolderItem(moment) && moment.module === module),
      albumAssets: [],
      albumFolders: [],
      albumReferences: []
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
