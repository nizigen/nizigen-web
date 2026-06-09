"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ModuleType } from "@/domain/entities/common";
import { ApiClientError } from "@/lib/api/client";
import {
  createDiscoverSourceFavoriteFolder,
  deleteDiscoverSourceFavoriteFolder,
  fetchDiscoverSourceFavorites,
  fetchDiscoverPreviewItem,
  importDiscoverItem,
  removeDiscoverSourceFavorite,
  resolveDiscoverImportedItem
} from "@/modules/discover/api/discover-api";
import { fetchDetailVm, patchDetailFavorite, patchDetailProgress, syncDetailChapters } from "@/modules/detail/shared/api/detail-api";
import { bindLibraryFolderSourceSync, createLibraryFolder, deleteLibraryFolder, importLibraryFolderBackup, moveLibraryItemsToFolder, refreshLibraryItemsSource, reorderLibraryFolderItems } from "@/modules/library/api/library-api";
import { formatSourceFavoriteErrorMessage } from "@/modules/library/services/source-favorite-errors";

export type LibraryActionState = {
  ok: boolean;
  message: string;
  details?: string[];
};

type SourcePayload = {
  title: string;
  subtitle?: string;
  coverUrl?: string;
  summary?: string;
  tags?: string[];
  meta?: Record<string, unknown>;
};

type CloudFavoriteInput = {
  source: string;
  sourceItemId: string;
  title: string;
  subtitle?: string;
  coverUrl?: string;
  summary?: string;
  tags?: string[];
  meta?: Record<string, unknown>;
};

type SourceProgress = {
  current: number;
  unit: string;
  chapterTitle?: string;
  chapterId?: string;
  updatedAt?: string;
};

type CloudFavoriteImportResult = {
  itemId: string;
  importStatus: "created" | "existing";
  progressSynced: boolean;
  currentProgress?: number;
};

type SourceFolderSyncInput = {
  source: string;
  sourceFolderId: string;
  sourceFolderName?: string;
  pageLimit: number;
};

type SourceFolderSyncFailure = {
  title: string;
  reason: string;
};

function readJsonObject(input: unknown): Record<string, unknown> | undefined {
  if (input && typeof input === "object" && !Array.isArray(input)) {
    return input as Record<string, unknown>;
  }
  if (typeof input !== "string" || !input.trim()) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(input) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : undefined;
  } catch {
    return undefined;
  }
}

function readSourceProgress(meta?: Record<string, unknown>): SourceProgress | null {
  const raw = readJsonObject(meta?.sourceProgress);
  if (!raw) {
    return null;
  }
  const current = typeof raw.current === "number" ? raw.current : Number.parseInt(String(raw.current ?? ""), 10);
  if (!Number.isFinite(current) || current <= 0) {
    return null;
  }
  return {
    current: Math.floor(current),
    unit: typeof raw.unit === "string" && raw.unit.trim() ? raw.unit : "章",
    chapterTitle: typeof raw.chapterTitle === "string" ? raw.chapterTitle : undefined,
    chapterId: typeof raw.chapterId === "string" ? raw.chapterId : undefined,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : undefined
  };
}

function readFallbackPayload(formData: FormData, title: string): SourcePayload {
  return {
    title,
    subtitle: String(formData.get("subtitle") ?? "") || undefined,
    coverUrl: String(formData.get("coverUrl") ?? "") || undefined,
    summary: String(formData.get("summary") ?? "") || undefined,
    tags: String(formData.get("tags") ?? "")
      .split("\n")
      .map((tag) => tag.trim())
      .filter(Boolean),
    meta: readJsonObject(formData.get("meta"))
  };
}

async function readSourcePayload(module: ModuleType, source: string, sourceItemId: string, fallback: SourcePayload): Promise<SourcePayload> {
  const detail = await fetchDiscoverPreviewItem({ module, source, sourceItemId }).catch(() => null);
  if (!detail) {
    return fallback;
  }
  return {
    title: detail.title,
    subtitle: detail.subtitle ?? undefined,
    coverUrl: detail.coverUrl ?? undefined,
    summary: detail.summary ?? undefined,
    tags: detail.tags ?? fallback.tags,
    meta: {
      ...(fallback.meta ?? {}),
      ...(detail.meta ?? {})
    }
  };
}

async function syncCloudFavoriteDetail(module: ModuleType, itemId: string, progress?: SourceProgress | null): Promise<{ total: number | null; currentProgress?: number } | null> {
  if (module !== "comic") {
    return null;
  }

  const synced = await syncDetailChapters(module, itemId).catch(() => null);
  if (!synced && !progress) {
    return null;
  }

  const progressVm = progress ? await fetchDetailVm(module, itemId).catch(() => null) : null;
  const hasKnownTotal = Boolean(synced && synced.total > 0 && (!progress || synced.total >= progress.current));
  const total = hasKnownTotal ? synced?.total ?? null : null;
  const current = progress ? progress.current : 0;
  await patchDetailProgress(module, itemId, {
    current,
    ...(total !== null ? { total } : {}),
    unit: progress?.unit ?? "章",
    status: current > 0 ? (total !== null && current >= total ? "completed" : "in_progress") : "planned",
    expectedUpdatedAt: progressVm?.progressUpdatedAt ?? new Date().toISOString()
  }).catch(() => null);

  return { total, ...(progress ? { currentProgress: progress.current } : {}) };
}

async function importOrResolveCloudFavorite(
  module: ModuleType,
  item: CloudFavoriteInput,
  sourcePayload: SourcePayload
): Promise<{ itemId: string; importStatus: "created" | "existing" }> {
  try {
    const imported = await importDiscoverItem({
      module,
      source: item.source,
      sourceItemId: item.sourceItemId,
      payload: sourcePayload
    });
    return {
      itemId: imported.importedItemId,
      importStatus: imported.updatedExisting ? "existing" : "created"
    };
  } catch (error) {
    if (error instanceof ApiClientError && (error.code === "DISCOVER_IMPORT_DUPLICATE" || error.code === "P2002")) {
      const existing = await resolveDiscoverImportedItem({
        module,
        source: item.source,
        sourceItemId: item.sourceItemId
      });
      if (existing.importedItemId) {
        return { itemId: existing.importedItemId, importStatus: "existing" };
      }
    }
    throw error;
  }
}

function parseIds(formData: FormData): string[] {
  const raw = formData.get("ids");
  if (typeof raw !== "string" || !raw.trim()) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === "string" && entry.length > 0) : [];
  } catch {
    return [];
  }
}

function parseCloudItems(formData: FormData): CloudFavoriteInput[] {
  const raw = formData.get("items");
  if (typeof raw !== "string" || !raw.trim()) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .map((item) => (item && typeof item === "object" && !Array.isArray(item) ? item as Record<string, unknown> : null))
      .filter((item): item is Record<string, unknown> => Boolean(item))
      .map((item) => ({
        source: String(item.source ?? "").trim(),
        sourceItemId: String(item.sourceItemId ?? "").trim(),
        title: String(item.title ?? "").trim(),
        subtitle: typeof item.subtitle === "string" ? item.subtitle : undefined,
        coverUrl: typeof item.coverUrl === "string" ? item.coverUrl : undefined,
        summary: typeof item.summary === "string" ? item.summary : undefined,
        tags: Array.isArray(item.tags) ? item.tags.filter((tag): tag is string => typeof tag === "string") : undefined,
        meta: readJsonObject(item.meta)
      }))
      .filter((item) => item.source && item.sourceItemId && item.title);
  } catch {
    return [];
  }
}

function parseSourceFolderSyncInput(formData: FormData): SourceFolderSyncInput | null {
  if (String(formData.get("bindSourceFolder") ?? "") !== "1") {
    return null;
  }
  const source = String(formData.get("sourceSyncSource") ?? "").trim();
  const sourceFolderId = String(formData.get("sourceSyncFolderId") ?? "").trim();
  const sourceFolderName = String(formData.get("sourceSyncFolderName") ?? "").trim();
  const pageLimit = Number.parseInt(String(formData.get("sourceSyncPageLimit") ?? ""), 10);
  if (!source || !sourceFolderId || !Number.isFinite(pageLimit) || pageLimit < 1) {
    return null;
  }
  return {
    source,
    sourceFolderId,
    ...(sourceFolderName ? { sourceFolderName } : {}),
    pageLimit: Math.max(1, Math.min(20, Math.floor(pageLimit)))
  };
}

function toCloudFavoriteInput(item: {
  source: string;
  sourceItemId: string;
  title: string;
  subtitle?: string | null;
  coverUrl?: string | null;
  summary?: string | null;
  tags?: string[];
  meta?: Record<string, unknown>;
}): CloudFavoriteInput {
  return {
    source: item.source,
    sourceItemId: item.sourceItemId,
    title: item.title,
    subtitle: item.subtitle ?? undefined,
    coverUrl: item.coverUrl ?? undefined,
    summary: item.summary ?? undefined,
    tags: item.tags,
    meta: item.meta
  };
}

function formatCloudFavoriteImportFailure(error: unknown): string {
  const message = error instanceof ApiClientError ? (error.code ?? error.message) : error instanceof Error ? error.message : "UNKNOWN_ERROR";
  if (message.includes("LOGIN_REQUIRED") || message.includes("HTTP_401") || message.includes("HTTP_403")) {
    return "需要重新登录这个来源账号";
  }
  if (message.includes("DISCOVER_IMPORT_DUPLICATE") || message.includes("P2002")) {
    return "已存在但本地记录没有解析成功";
  }
  if (message.includes("SOURCE_FAVORITE_ITEM_REQUIRED")) {
    return "来源条目信息不完整";
  }
  return "来源详情或导入失败";
}

async function importCloudFavorite(module: ModuleType, item: CloudFavoriteInput): Promise<CloudFavoriteImportResult> {
  const fallback: SourcePayload = {
    title: item.title,
    subtitle: item.subtitle,
    coverUrl: item.coverUrl,
    summary: item.summary,
    tags: item.tags ?? [],
    meta: item.meta
  };
  const sourcePayload = await readSourcePayload(module, item.source, item.sourceItemId, fallback);
  const imported = await importOrResolveCloudFavorite(module, item, sourcePayload);
  const importedItemId = imported.itemId;
  await patchDetailFavorite(module, importedItemId, true);
  const synced = await syncCloudFavoriteDetail(module, importedItemId, readSourceProgress(sourcePayload.meta));
  revalidatePath(`/detail/${module}/${importedItemId}`);
  return {
    itemId: importedItemId,
    importStatus: imported.importStatus,
    progressSynced: Boolean(synced?.currentProgress),
    currentProgress: synced?.currentProgress
  };
}

async function revalidateLibrary(module: ModuleType) {
  revalidatePath("/library");
  revalidatePath(`/library/${module}`);
}

export async function saveCloudFavoriteToLibraryAction(_prev: LibraryActionState, formData: FormData): Promise<LibraryActionState> {
  const module = String(formData.get("module") ?? "") as ModuleType;
  const source = String(formData.get("source") ?? "").trim();
  const sourceItemId = String(formData.get("sourceItemId") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();

  if (!module || !source || !sourceItemId || !title) {
    return { ok: false, message: "保存失败：来源条目信息不完整" };
  }

  const fallback = readFallbackPayload(formData, title);
  const sourcePayload = await readSourcePayload(module, source, sourceItemId, fallback);

  try {
    const imported = await importOrResolveCloudFavorite(module, { source, sourceItemId, title }, sourcePayload);
    const importedItemId = imported.itemId;
    await patchDetailFavorite(module, importedItemId, true);
    const synced = await syncCloudFavoriteDetail(module, importedItemId, readSourceProgress(sourcePayload.meta));
    revalidatePath(`/library/${module}`);
    revalidatePath(`/detail/${module}/${importedItemId}`);
    if (synced?.currentProgress) {
      return {
        ok: true,
        message: synced.total !== null
          ? `已保存到本地内容库，同步到第 ${synced.currentProgress} 章 / 共 ${synced.total} 章`
          : `已保存到本地内容库，同步到第 ${synced.currentProgress} 章`
      };
    }
    return { ok: true, message: synced && synced.total !== null ? `已保存到本地内容库，同步 ${synced.total} 章` : "已保存到本地内容库" };
  } catch (error) {
    return { ok: false, message: `保存失败：${formatSourceFavoriteErrorMessage(error)}` };
  }
}

export async function createLibraryFolderAction(_prev: LibraryActionState, formData: FormData): Promise<LibraryActionState> {
  const module = String(formData.get("module") ?? "") as ModuleType;
  const name = String(formData.get("name") ?? "").trim();
  if (!module || !name) {
    return { ok: false, message: "创建失败：目录名不能为空" };
  }
  try {
    await createLibraryFolder(module, name);
    await revalidateLibrary(module);
    return { ok: true, message: `目录已创建：${name}` };
  } catch (error) {
    const message = error instanceof ApiClientError ? (error.code ?? error.message) : "UNKNOWN_ERROR";
    return { ok: false, message: `创建失败：${message}` };
  }
}

export async function deleteLibraryFolderAction(_prev: LibraryActionState, formData: FormData): Promise<LibraryActionState> {
  const module = String(formData.get("module") ?? "") as ModuleType;
  const folderId = String(formData.get("folderId") ?? "").trim();
  const returnTo = String(formData.get("returnTo") ?? "").trim();
  if (!module || !folderId) {
    return { ok: false, message: "删除失败：目录信息不完整" };
  }

  try {
    const result = await deleteLibraryFolder(module, folderId);
    if (!result.deleted) {
      return { ok: false, message: "删除失败：目录不存在或已经删除" };
    }
    await revalidateLibrary(module);
  } catch (error) {
    const message = error instanceof ApiClientError ? (error.code ?? error.message) : "UNKNOWN_ERROR";
    return { ok: false, message: `删除失败：${message}` };
  }

  const fallbackPath = `/library/${module}`;
  redirect(returnTo === fallbackPath ? returnTo : fallbackPath);
}

export async function moveLibraryItemsAction(formData: FormData): Promise<void> {
  const module = String(formData.get("module") ?? "") as ModuleType;
  const folderId = String(formData.get("folderId") ?? "").trim();
  const ids = parseIds(formData);
  if (!module || !folderId || ids.length === 0) {
    return;
  }
  await moveLibraryItemsToFolder(module, folderId, ids);
  await revalidateLibrary(module);
}

export async function submitMoveLibraryItemsAction(_prev: LibraryActionState, formData: FormData): Promise<LibraryActionState> {
  const ids = parseIds(formData);
  if (ids.length === 0) {
    return { ok: false, message: "加入失败：还没有选择条目" };
  }
  try {
    await moveLibraryItemsAction(formData);
    return { ok: true, message: `已加入 ${ids.length} 项到目录` };
  } catch (error) {
    const message = error instanceof ApiClientError ? (error.code ?? error.message) : "UNKNOWN_ERROR";
    return { ok: false, message: `加入失败：${message}` };
  }
}

export async function submitRefreshLibraryItemsSourceAction(_prev: LibraryActionState, formData: FormData): Promise<LibraryActionState> {
  const module = String(formData.get("module") ?? "") as ModuleType;
  const ids = parseIds(formData);
  if (!module || ids.length === 0) {
    return { ok: false, message: "刷新失败：还没有选择条目" };
  }
  try {
    const summary = await refreshLibraryItemsSource(module, ids);
    await revalidateLibrary(module);
    if (summary.refreshedCount > 0) {
      const extra: string[] = [];
      if (summary.skippedCount > 0) {
        extra.push(`${summary.skippedCount} 项暂不支持来源刷新`);
      }
      if (summary.failedCount > 0) {
        extra.push(`${summary.failedCount} 项暂时拉不到`);
      }
      const suffix = extra.length > 0 ? `，${extra.join("，")}` : "";
      return { ok: true, message: `已刷新 ${summary.refreshedCount} 项来源信息，保留阅读进度${suffix}` };
    }
    if (summary.failedCount > 0) {
      return { ok: false, message: `刷新失败：${summary.failedCount} 项来源详情暂时拉不到` };
    }
    return { ok: false, message: "选中的条目暂不支持来源刷新" };
  } catch (error) {
    return { ok: false, message: `刷新失败：${formatSourceFavoriteErrorMessage(error)}` };
  }
}

export async function submitReorderLibraryFolderItemsAction(_prev: LibraryActionState, formData: FormData): Promise<LibraryActionState> {
  const module = String(formData.get("module") ?? "") as ModuleType;
  const folderId = String(formData.get("folderId") ?? "").trim();
  const ids = parseIds(formData);
  if (!module || !folderId || ids.length === 0) {
    return { ok: false, message: "保存失败：目录顺序信息不完整" };
  }
  try {
    const result = await reorderLibraryFolderItems(module, folderId, ids);
    await revalidateLibrary(module);
    revalidatePath(`/library/${module}/folder/${folderId}`);
    return { ok: true, message: `已保存 ${result.updated} 项的目录顺序` };
  } catch (error) {
    const message = error instanceof ApiClientError ? (error.code ?? error.message) : "UNKNOWN_ERROR";
    return { ok: false, message: `保存失败：${message}` };
  }
}

export async function importLibraryFolderBackupAction(_prev: LibraryActionState, formData: FormData): Promise<LibraryActionState> {
  const module = String(formData.get("module") ?? "") as ModuleType;
  const folderId = String(formData.get("folderId") ?? "").trim();
  const file = formData.get("backupFile");
  if (!module || !folderId || !(file instanceof File) || file.size === 0) {
    return { ok: false, message: "导入失败：请选择目录 JSON 文件" };
  }

  try {
    const parsed = JSON.parse(await file.text()) as unknown;
    const result = await importLibraryFolderBackup(module, folderId, parsed as Parameters<typeof importLibraryFolderBackup>[2]);
    await revalidateLibrary(module);
    return {
      ok: true,
      message: `已导入目录 JSON：${result.folderItemCount} 项已加入这个目录`
    };
  } catch (error) {
    const message = error instanceof SyntaxError
      ? "JSON 文件无法解析"
      : error instanceof ApiClientError
        ? (error.code ?? error.message)
        : error instanceof Error
          ? error.message
          : "UNKNOWN_ERROR";
    return { ok: false, message: `导入失败：${message}` };
  }
}

export async function bulkImportCloudFavoritesAction(formData: FormData): Promise<CloudFavoriteImportResult[]> {
  const module = String(formData.get("module") ?? "") as ModuleType;
  const folderId = String(formData.get("folderId") ?? "").trim();
  const items = parseCloudItems(formData);
  if (!module || items.length === 0) {
    return [];
  }

  const importedResults: CloudFavoriteImportResult[] = [];
  for (const item of items) {
    importedResults.push(await importCloudFavorite(module, item));
  }
  const importedIds = importedResults.map((result) => result.itemId);
  if (folderId && importedIds.length > 0) {
    await moveLibraryItemsToFolder(module, folderId, importedIds);
    const sourceFolderSync = parseSourceFolderSyncInput(formData);
    if (sourceFolderSync) {
      await bindLibraryFolderSourceSync(module, folderId, sourceFolderSync);
    }
  }
  await revalidateLibrary(module);
  return importedResults;
}

export async function submitBulkImportCloudFavoritesAction(_prev: LibraryActionState, formData: FormData): Promise<LibraryActionState> {
  const items = parseCloudItems(formData);
  if (items.length === 0) {
    return { ok: false, message: "导入失败：还没有选择来源收藏" };
  }
  try {
    const results = await bulkImportCloudFavoritesAction(formData);
    const progressSyncedCount = results.filter((result) => result.progressSynced).length;
    return {
      ok: true,
      message: `${progressSyncedCount > 0
        ? `已导入 ${items.length} 项到本地记录，同步 ${progressSyncedCount} 项来源进度`
        : `已导入 ${items.length} 项到本地记录`}${parseSourceFolderSyncInput(formData) ? "，已绑定来源目录" : ""}`
    };
  } catch (error) {
    return { ok: false, message: `导入失败：${formatSourceFavoriteErrorMessage(error)}` };
  }
}

export async function syncBoundSourceFolderAction(_prev: LibraryActionState, formData: FormData): Promise<LibraryActionState> {
  const module = String(formData.get("module") ?? "") as ModuleType;
  const folderId = String(formData.get("folderId") ?? "").trim();
  const source = String(formData.get("source") ?? "").trim();
  const sourceFolderId = String(formData.get("sourceFolderId") ?? "").trim();
  const sourceFolderName = String(formData.get("sourceFolderName") ?? "").trim();
  const pageLimit = Number.parseInt(String(formData.get("pageLimit") ?? ""), 10);
  if (!module || !folderId || !source || !sourceFolderId || !Number.isFinite(pageLimit) || pageLimit < 1) {
    return { ok: false, message: "同步失败：来源目录绑定信息不完整" };
  }

  try {
    const importedResults: CloudFavoriteImportResult[] = [];
    const failures: SourceFolderSyncFailure[] = [];
    let failedCount = 0;
    const maxPages = Math.max(1, Math.min(20, Math.floor(pageLimit)));
    for (let page = 1; page <= maxPages; page += 1) {
      const items = await fetchDiscoverSourceFavorites({
        module,
        source,
        folderId: sourceFolderId,
        page,
        pageSize: 30,
        sort: "recent_updated"
      });
      if (items.length === 0) {
        break;
      }
      for (const item of items) {
        try {
          importedResults.push(await importCloudFavorite(module, toCloudFavoriteInput(item)));
        } catch (error) {
          failedCount += 1;
          failures.push({
            title: item.title,
            reason: formatCloudFavoriteImportFailure(error)
          });
        }
      }
    }

    const importedIds = importedResults.map((result) => result.itemId);
    if (importedIds.length > 0) {
      await moveLibraryItemsToFolder(module, folderId, importedIds);
    }
    const progressSyncedCount = importedResults.filter((result) => result.progressSynced).length;
    const createdCount = importedResults.filter((result) => result.importStatus === "created").length;
    const existingCount = importedResults.filter((result) => result.importStatus === "existing").length;
    const itemCount = importedResults.length + failedCount;
    const lastSyncedAt = new Date().toISOString();
    await bindLibraryFolderSourceSync(module, folderId, {
      source,
      sourceFolderId,
      ...(sourceFolderName ? { sourceFolderName } : {}),
      pageLimit: maxPages,
      lastSyncedAt,
      lastSyncSummary: {
        createdCount,
        existingCount,
        failedCount,
        progressSyncedCount,
        itemCount
      }
    });
    await revalidateLibrary(module);
    const label = sourceFolderName || sourceFolderId;
    const detailText = `新增 ${createdCount} 项，已存在 ${existingCount} 项，失败 ${failedCount} 项`;
    return {
      ok: true,
      message: progressSyncedCount > 0
        ? `已同步来源目录「${label}」：${detailText}，同步 ${progressSyncedCount} 项来源进度`
        : `已同步来源目录「${label}」：${detailText}`,
      ...(failures.length > 0 ? { details: failures.slice(0, 5).map((failure) => `${failure.title}：${failure.reason}`) } : {})
    };
  } catch (error) {
    return { ok: false, message: `同步失败：${formatSourceFavoriteErrorMessage(error)}` };
  }
}

function formatSourceFavoriteMutationError(error: unknown): string {
  const message = error instanceof ApiClientError ? (error.code ?? error.message) : "UNKNOWN_ERROR";
  if (message.includes("LOGIN_REQUIRED")) {
    return "需要重新登录这个来源账号";
  }
  if (message.includes("SOURCE_FAVORITE_MUTATION_NOT_SUPPORTED")) {
    return "这个来源还不能远端移除收藏";
  }
  if (message.includes("SOURCE_FAVORITE_ITEM_REQUIRED")) {
    return "来源条目信息不完整";
  }
  return formatSourceFavoriteErrorMessage(error);
}

function formatSourceFavoriteFolderMutationError(error: unknown): string {
  const message = error instanceof ApiClientError ? (error.code ?? error.message) : "UNKNOWN_ERROR";
  if (message.includes("LOGIN_REQUIRED")) {
    return "需要重新登录这个来源账号";
  }
  if (message.includes("SOURCE_FAVORITE_FOLDER_MUTATION_NOT_SUPPORTED")) {
    return "这个来源还不能远端管理收藏夹";
  }
  if (message.includes("SOURCE_FAVORITE_FOLDER_NAME_REQUIRED")) {
    return "远端目录名不能为空";
  }
  if (message.includes("SOURCE_FAVORITE_FOLDER_REQUIRED")) {
    return "远端目录信息不完整";
  }
  return formatSourceFavoriteErrorMessage(error);
}

export async function removeSourceFavoriteAction(_prev: LibraryActionState, formData: FormData): Promise<LibraryActionState> {
  const module = String(formData.get("module") ?? "") as ModuleType;
  const source = String(formData.get("source") ?? "").trim();
  const sourceItemId = String(formData.get("sourceItemId") ?? "").trim();
  const folderId = String(formData.get("folderId") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  if (!module || !source || !sourceItemId) {
    return { ok: false, message: "移除失败：来源条目信息不完整" };
  }

  try {
    await removeDiscoverSourceFavorite({
      module,
      source,
      sourceItemId,
      folderId: folderId || undefined
    });
    await revalidateLibrary(module);
    return { ok: true, message: title ? `已从来源收藏移除：${title}` : "已从来源收藏移除" };
  } catch (error) {
    return { ok: false, message: `移除失败：${formatSourceFavoriteMutationError(error)}` };
  }
}

export async function createSourceFavoriteFolderAction(_prev: LibraryActionState, formData: FormData): Promise<LibraryActionState> {
  const module = String(formData.get("module") ?? "") as ModuleType;
  const source = String(formData.get("source") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  if (!module || !source || !name) {
    return { ok: false, message: "创建失败：远端目录名不能为空" };
  }

  try {
    await createDiscoverSourceFavoriteFolder({ module, source, name });
    await revalidateLibrary(module);
    return { ok: true, message: `远端目录已创建：${name}` };
  } catch (error) {
    return { ok: false, message: `创建失败：${formatSourceFavoriteFolderMutationError(error)}` };
  }
}

export async function deleteSourceFavoriteFolderAction(_prev: LibraryActionState, formData: FormData): Promise<LibraryActionState> {
  const module = String(formData.get("module") ?? "") as ModuleType;
  const source = String(formData.get("source") ?? "").trim();
  const folderId = String(formData.get("folderId") ?? "").trim();
  const folderName = String(formData.get("folderName") ?? "").trim();
  if (!module || !source || !folderId) {
    return { ok: false, message: "删除失败：远端目录信息不完整" };
  }

  try {
    await deleteDiscoverSourceFavoriteFolder({ module, source, folderId });
    await revalidateLibrary(module);
    return { ok: true, message: folderName ? `远端目录已删除：${folderName}` : "远端目录已删除" };
  } catch (error) {
    return { ok: false, message: `删除失败：${formatSourceFavoriteFolderMutationError(error)}` };
  }
}
