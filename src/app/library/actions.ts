"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ModuleType } from "@/domain/entities/common";
import { ApiClientError } from "@/lib/api/client";
import { fetchDiscoverPreviewItem, importDiscoverItem, resolveDiscoverImportedItem } from "@/modules/discover/api/discover-api";
import { patchDetailFavorite, patchDetailProgress, syncDetailChapters } from "@/modules/detail/shared/api/detail-api";
import { createLibraryFolder, deleteLibraryFolder, moveLibraryItemsToFolder } from "@/modules/library/api/library-api";

export type LibraryActionState = {
  ok: boolean;
  message: string;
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
};

function readFallbackPayload(formData: FormData, title: string): SourcePayload {
  return {
    title,
    subtitle: String(formData.get("subtitle") ?? "") || undefined,
    coverUrl: String(formData.get("coverUrl") ?? "") || undefined,
    summary: String(formData.get("summary") ?? "") || undefined,
    tags: String(formData.get("tags") ?? "")
      .split("\n")
      .map((tag) => tag.trim())
      .filter(Boolean)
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
    meta: detail.meta
  };
}

async function syncCloudFavoriteDetail(module: ModuleType, itemId: string): Promise<{ total: number } | null> {
  if (module !== "comic") {
    return null;
  }

  const synced = await syncDetailChapters(module, itemId).catch(() => null);
  if (!synced) {
    return null;
  }

  await patchDetailProgress(module, itemId, {
    current: 0,
    total: synced.total,
    unit: "章",
    status: "planned",
    expectedUpdatedAt: new Date().toISOString()
  }).catch(() => null);

  return { total: synced.total };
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
        tags: Array.isArray(item.tags) ? item.tags.filter((tag): tag is string => typeof tag === "string") : undefined
      }))
      .filter((item) => item.source && item.sourceItemId && item.title);
  } catch {
    return [];
  }
}

async function importCloudFavorite(module: ModuleType, item: CloudFavoriteInput): Promise<string> {
  const fallback: SourcePayload = {
    title: item.title,
    subtitle: item.subtitle,
    coverUrl: item.coverUrl,
    summary: item.summary,
    tags: item.tags ?? []
  };
  const sourcePayload = await readSourcePayload(module, item.source, item.sourceItemId, fallback);
  const imported = await importDiscoverItem({
    module,
    source: item.source,
    sourceItemId: item.sourceItemId,
    payload: sourcePayload
  });
  await patchDetailFavorite(module, imported.importedItemId, true);
  await syncCloudFavoriteDetail(module, imported.importedItemId);
  revalidatePath(`/detail/${module}/${imported.importedItemId}`);
  return imported.importedItemId;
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
  const payload = {
    module,
    source,
    sourceItemId,
    payload: sourcePayload
  };

  try {
    const imported = await importDiscoverItem(payload);
    await patchDetailFavorite(module, imported.importedItemId, true);
    const synced = await syncCloudFavoriteDetail(module, imported.importedItemId);
    revalidatePath(`/library/${module}`);
    revalidatePath(`/detail/${module}/${imported.importedItemId}`);
    return { ok: true, message: synced ? `已保存到本地内容库，同步 ${synced.total} 章` : "已保存到本地内容库" };
  } catch (error) {
    if (error instanceof ApiClientError && (error.code === "DISCOVER_IMPORT_DUPLICATE" || error.code === "P2002")) {
      const existing = await resolveDiscoverImportedItem({ module, source, sourceItemId });
      if (existing.importedItemId) {
        await patchDetailFavorite(module, existing.importedItemId, true);
        const synced = await syncCloudFavoriteDetail(module, existing.importedItemId);
        revalidatePath(`/library/${module}`);
        revalidatePath(`/detail/${module}/${existing.importedItemId}`);
        return { ok: true, message: synced ? `本地已有，已补同步 ${synced.total} 章` : "本地已有，已确认收藏" };
      }
    }
    const message = error instanceof ApiClientError ? (error.code ?? error.message) : "UNKNOWN_ERROR";
    return { ok: false, message: `保存失败：${message}` };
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

export async function bulkImportCloudFavoritesAction(formData: FormData): Promise<void> {
  const module = String(formData.get("module") ?? "") as ModuleType;
  const folderId = String(formData.get("folderId") ?? "").trim();
  const items = parseCloudItems(formData);
  if (!module || items.length === 0) {
    return;
  }

  const importedIds: string[] = [];
  for (const item of items) {
    const itemId = await importCloudFavorite(module, item);
    importedIds.push(itemId);
  }
  if (folderId && importedIds.length > 0) {
    await moveLibraryItemsToFolder(module, folderId, importedIds);
  }
  await revalidateLibrary(module);
}
