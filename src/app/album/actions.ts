"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { createAlbumFolder, createAlbumReference, deleteAlbumFolder, purgeAlbumAsset, restoreAlbumAsset, trashAlbumAsset } from "@/modules/album/api/album-api";

export type AlbumFormState = {
  ok: boolean;
  message: string;
};

function ok(message: string): AlbumFormState {
  return { ok: true, message };
}

function fail(message: string): AlbumFormState {
  return { ok: false, message };
}

function formatError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.code ?? error.message;
  }
  return "UNKNOWN_ERROR";
}

function getReturnPath(formData: FormData): string | null {
  const value = formData.get("returnPath");
  if (typeof value !== "string" || !value.startsWith("/album")) {
    return null;
  }
  return value;
}

function parseIds(formData: FormData): string[] {
  const raw = formData.get("ids");
  if (typeof raw !== "string" || !raw.trim()) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((entry): entry is string => typeof entry === "string" && entry.length > 0);
  } catch {
    return [];
  }
}

async function finishAlbumMutation(returnPath: string | null) {
  revalidatePath("/album");
  revalidatePath("/album/trash");
  if (returnPath) {
    revalidatePath(returnPath);
    redirect(returnPath);
  }
}

export async function bulkDeleteAlbumFoldersAction(formData: FormData): Promise<void> {
  if (!shouldUseBackendMainPath()) {
    return;
  }
  const ids = parseIds(formData);
  if (ids.length === 0) {
    return;
  }
  await Promise.all(ids.map((id) => deleteAlbumFolder(id)));
  const returnPath = getReturnPath(formData);
  await finishAlbumMutation(returnPath);
}

export async function submitCreateAlbumFolderAction(_prev: AlbumFormState, formData: FormData): Promise<AlbumFormState> {
  if (!shouldUseBackendMainPath()) {
    return fail("无法连接后端");
  }
  try {
    const nameRaw = typeof formData.get("name") === "string" ? String(formData.get("name")).trim() : "";
    const name = nameRaw || `form-folder-${Date.now().toString().slice(-6)}`;
    const created = await createAlbumFolder(name);
    revalidatePath("/album");
    return ok(`目录已创建: ${created.id}`);
  } catch (error) {
    return fail(`创建失败: ${formatError(error)}`);
  }
}

export async function bulkTrashAlbumAssetsAction(formData: FormData): Promise<void> {
  if (!shouldUseBackendMainPath()) {
    return;
  }
  const ids = parseIds(formData);
  if (ids.length === 0) {
    return;
  }
  await Promise.all(ids.map((id) => trashAlbumAsset(id)));
  const returnPath = getReturnPath(formData);
  await finishAlbumMutation(returnPath);
}

export async function bulkRestoreAlbumAssetsAction(formData: FormData): Promise<void> {
  if (!shouldUseBackendMainPath()) {
    return;
  }
  const ids = parseIds(formData);
  if (ids.length === 0) {
    return;
  }
  await Promise.all(ids.map((id) => restoreAlbumAsset(id)));
  const returnPath = getReturnPath(formData);
  await finishAlbumMutation(returnPath);
}

export async function bulkPurgeAlbumAssetsAction(formData: FormData): Promise<void> {
  if (!shouldUseBackendMainPath()) {
    return;
  }
  const ids = parseIds(formData);
  if (ids.length === 0) {
    return;
  }
  await Promise.all(ids.map((id) => purgeAlbumAsset(id)));
  const returnPath = getReturnPath(formData);
  await finishAlbumMutation(returnPath);
}

export async function bulkAddAlbumReferencesAction(formData: FormData): Promise<void> {
  if (!shouldUseBackendMainPath()) {
    return;
  }
  const ids = parseIds(formData);
  const folderId = typeof formData.get("folderId") === "string" ? String(formData.get("folderId")) : "";
  if (ids.length === 0 || !folderId) {
    return;
  }
  await Promise.all(
    ids.map(async (id) => {
      try {
        await createAlbumReference(id, folderId);
      } catch (error) {
        if (error instanceof ApiClientError && error.status === 409) {
          return;
        }
        throw error;
      }
    })
  );
  const returnPath = getReturnPath(formData);
  await finishAlbumMutation(returnPath);
}
