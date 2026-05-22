"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { createAlbumAsset, createAlbumFolder, createAlbumReference, deleteAlbumFolder, fetchAlbumFolders, fetchAlbumReferences, purgeAlbumAsset, restoreAlbumAsset, trashAlbumAsset, verifyAlbumCleanup } from "@/modules/album/api/album-api";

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

function getId(formData: FormData): string {
  return typeof formData.get("id") === "string" ? String(formData.get("id")) : "";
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

export async function submitCreateAlbumAssetAction(_prev: AlbumFormState, formData: FormData): Promise<AlbumFormState> {
  if (!shouldUseBackendMainPath()) {
    return fail("无法连接后端");
  }
  try {
    const filenameRaw = typeof formData.get("filename") === "string" ? String(formData.get("filename")).trim() : "";
    const filename = filenameRaw || `form-${Date.now()}.jpg`;
    const hash = `sha256:form-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const created = await createAlbumAsset({
      hash,
      storageKey: `uploads/${filename}`,
      cloudProvider: "quark",
      originalFilename: filename,
      mimeType: "image/jpeg",
      sizeBytes: 1024,
      width: 300,
      height: 300,
      sourceType: "album_local_upload"
    });
    revalidatePath("/album");
    return ok(`资产已创建: ${created.id}`);
  } catch (error) {
    return fail(`创建失败: ${formatError(error)}`);
  }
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

export async function submitTrashAlbumAssetAction(_prev: AlbumFormState, formData: FormData): Promise<AlbumFormState> {
  if (!shouldUseBackendMainPath()) {
    return fail("无法连接后端");
  }
  try {
    const id = getId(formData);
    if (!id) return fail("参数无效");
    await trashAlbumAsset(id);
    revalidatePath("/album");
    return ok(`已移入回收站: ${id}`);
  } catch (error) {
    return fail(`操作失败: ${formatError(error)}`);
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

export async function submitRestoreAlbumAssetAction(_prev: AlbumFormState, formData: FormData): Promise<AlbumFormState> {
  if (!shouldUseBackendMainPath()) {
    return fail("无法连接后端");
  }
  try {
    const id = getId(formData);
    if (!id) return fail("参数无效");
    await restoreAlbumAsset(id);
    revalidatePath("/album");
    return ok(`已恢复资产: ${id}`);
  } catch (error) {
    return fail(`操作失败: ${formatError(error)}`);
  }
}

export async function submitPurgeAlbumAssetAction(_prev: AlbumFormState, formData: FormData): Promise<AlbumFormState> {
  if (!shouldUseBackendMainPath()) {
    return fail("无法连接后端");
  }
  try {
    const id = getId(formData);
    if (!id) return fail("参数无效");
    await purgeAlbumAsset(id);
    revalidatePath("/album");
    return ok(`已永久删除资产: ${id}`);
  } catch (error) {
    return fail(`操作失败: ${formatError(error)}`);
  }
}

export async function submitCreateAlbumReferenceAction(_prev: AlbumFormState, formData: FormData): Promise<AlbumFormState> {
  if (!shouldUseBackendMainPath()) {
    return fail("无法连接后端");
  }
  try {
    const id = getId(formData);
    if (!id) return fail("参数无效");
    const folders = await fetchAlbumFolders();
    const folder = folders.find((entry) => entry.folderType === "custom") ?? folders[0];
    if (!folder) return fail("NO_FOLDER_AVAILABLE");
    const created = await createAlbumReference(id, folder.id);
    revalidatePath("/album");
    return ok(`已创建引用: ${created.id}`);
  } catch (error) {
    return fail(`操作失败: ${formatError(error)}`);
  }
}

export async function submitVerifyAlbumCleanupAction(_prev: AlbumFormState, formData: FormData): Promise<AlbumFormState> {
  if (!shouldUseBackendMainPath()) {
    return fail("无法连接后端");
  }
  try {
    const id = getId(formData);
    if (!id) return fail("参数无效");
    const summary = await verifyAlbumCleanup(id, true);
    revalidatePath("/album");
    return ok(`清理校验: canPurge=${summary.canPurge} refs=${summary.referenceCount} cleaned=${summary.cleanedReferences}`);
  } catch (error) {
    return fail(`操作失败: ${formatError(error)}`);
  }
}

export async function submitShowAlbumReferencesAction(_prev: AlbumFormState, formData: FormData): Promise<AlbumFormState> {
  if (!shouldUseBackendMainPath()) {
    return fail("无法连接后端");
  }
  try {
    const id = getId(formData);
    if (!id) return fail("参数无效");
    const refs = await fetchAlbumReferences(id);
    return ok(`引用列表已读取: ${refs.length} 条`);
  } catch (error) {
    return fail(`操作失败: ${formatError(error)}`);
  }
}
