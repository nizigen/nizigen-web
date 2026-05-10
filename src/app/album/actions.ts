"use server";

import { revalidatePath } from "next/cache";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { createAlbumAsset, createAlbumFolder, createAlbumReference, fetchAlbumFolders, fetchAlbumReferences, purgeAlbumAsset, restoreAlbumAsset, trashAlbumAsset, verifyAlbumCleanup } from "@/modules/album/api/album-api";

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

export async function submitCreateAlbumAssetAction(_prev: AlbumFormState, formData: FormData): Promise<AlbumFormState> {
  if (!shouldUseBackendMainPath()) {
    return ok("mock 模式：未写入后端");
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
    return ok("mock 模式：未写入后端");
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
    return ok("mock 模式：未写入后端");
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

export async function submitRestoreAlbumAssetAction(_prev: AlbumFormState, formData: FormData): Promise<AlbumFormState> {
  if (!shouldUseBackendMainPath()) {
    return ok("mock 模式：未写入后端");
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
    return ok("mock 模式：未写入后端");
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
    return ok("mock 模式：未写入后端");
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
    return ok("mock 模式：未写入后端");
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
    return ok("mock 模式：未写入后端");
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
