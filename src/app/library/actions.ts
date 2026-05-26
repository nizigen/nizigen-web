"use server";

import { revalidatePath } from "next/cache";
import { ModuleType } from "@/domain/entities/common";
import { ApiClientError } from "@/lib/api/client";
import { importDiscoverItem, resolveDiscoverImportedItem } from "@/modules/discover/api/discover-api";
import { patchDetailFavorite } from "@/modules/detail/shared/api/detail-api";

export type LibraryActionState = {
  ok: boolean;
  message: string;
};

export async function saveCloudFavoriteToLibraryAction(_prev: LibraryActionState, formData: FormData): Promise<LibraryActionState> {
  const module = String(formData.get("module") ?? "") as ModuleType;
  const source = String(formData.get("source") ?? "").trim();
  const sourceItemId = String(formData.get("sourceItemId") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();

  if (!module || !source || !sourceItemId || !title) {
    return { ok: false, message: "保存失败：云端条目信息不完整" };
  }

  const payload = {
    module,
    source,
    sourceItemId,
    payload: {
      title,
      subtitle: String(formData.get("subtitle") ?? "") || undefined,
      coverUrl: String(formData.get("coverUrl") ?? "") || undefined,
      summary: String(formData.get("summary") ?? "") || undefined,
      tags: String(formData.get("tags") ?? "")
        .split("\n")
        .map((tag) => tag.trim())
        .filter(Boolean)
    }
  };

  try {
    const imported = await importDiscoverItem(payload);
    await patchDetailFavorite(module, imported.importedItemId, true);
    revalidatePath(`/library/${module}`);
    return { ok: true, message: "已保存到本地内容库" };
  } catch (error) {
    if (error instanceof ApiClientError && (error.code === "DISCOVER_IMPORT_DUPLICATE" || error.code === "P2002")) {
      const existing = await resolveDiscoverImportedItem({ module, source, sourceItemId });
      if (existing.importedItemId) {
        await patchDetailFavorite(module, existing.importedItemId, true);
        revalidatePath(`/library/${module}`);
        return { ok: true, message: "本地已有，已确认收藏" };
      }
    }
    const message = error instanceof ApiClientError ? (error.code ?? error.message) : "UNKNOWN_ERROR";
    return { ok: false, message: `保存失败：${message}` };
  }
}
