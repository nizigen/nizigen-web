"use server";

import { revalidatePath } from "next/cache";
import { ModuleType } from "@/domain/entities/common";
import { ApiClientError } from "@/lib/api/client";
import { fetchDiscoverPreviewItem, importDiscoverItem, resolveDiscoverImportedItem } from "@/modules/discover/api/discover-api";
import { patchDetailFavorite, patchDetailProgress, syncDetailChapters } from "@/modules/detail/shared/api/detail-api";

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

export async function saveCloudFavoriteToLibraryAction(_prev: LibraryActionState, formData: FormData): Promise<LibraryActionState> {
  const module = String(formData.get("module") ?? "") as ModuleType;
  const source = String(formData.get("source") ?? "").trim();
  const sourceItemId = String(formData.get("sourceItemId") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();

  if (!module || !source || !sourceItemId || !title) {
    return { ok: false, message: "保存失败：云端条目信息不完整" };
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
