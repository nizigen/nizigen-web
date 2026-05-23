"use server";

import { revalidatePath } from "next/cache";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { createCirclePost, deleteCirclePost, patchCirclePost } from "@/modules/circle/api/circle-api";

export type CircleFormState = {
  ok: boolean;
  message: string;
};

function ok(message: string): CircleFormState {
  return { ok: true, message };
}

function fail(message: string): CircleFormState {
  return { ok: false, message };
}

function formatError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.code ?? error.message;
  }
  return "UNKNOWN_ERROR";
}

export async function submitCreateCirclePostAction(_prev: CircleFormState, formData: FormData): Promise<CircleFormState> {
  if (!shouldUseBackendMainPath()) {
    return ok("当前离线，这条动态还没有真正发出去。");
  }

  try {
    const contentText = typeof formData.get("contentText") === "string" ? String(formData.get("contentText")).trim() : "";
    const assetIds = formData
      .getAll("assetIds")
      .map((value) => (typeof value === "string" ? value : ""))
      .filter(Boolean);
    const boundModule = typeof formData.get("boundModule") === "string" ? String(formData.get("boundModule")).trim() : "";
    const boundItemId = typeof formData.get("boundItemId") === "string" ? String(formData.get("boundItemId")).trim() : "";
    const boundTitle = typeof formData.get("boundTitle") === "string" ? String(formData.get("boundTitle")).trim() : "";
    if (!contentText && assetIds.length === 0) {
      return fail("请先输入内容或选择至少一张图片");
    }
    await createCirclePost({
      contentText: contentText || undefined,
      mood: "calm",
      media: assetIds.map((assetId) => ({
        mode: "album_ref" as const,
        assetId
      })),
      boundItem: boundModule && boundItemId && boundTitle
        ? {
            module: boundModule as "anime" | "comic" | "novel" | "game" | "goods" | "circle",
            itemId: boundItemId,
            title: boundTitle
          }
        : undefined
    });
    revalidatePath("/circle");
    return ok("帖子已创建");
  } catch (error) {
    return fail(`创建失败: ${formatError(error)}`);
  }
}

export async function submitDeleteCirclePostAction(_prev: CircleFormState, formData: FormData): Promise<CircleFormState> {
  if (!shouldUseBackendMainPath()) {
    return ok("当前离线，这次删除还没有真正写进去。");
  }

  try {
    const id = typeof formData.get("id") === "string" ? String(formData.get("id")) : "";
    if (!id) {
      return fail("参数无效");
    }
    await deleteCirclePost(id);
    revalidatePath("/circle");
    return ok(`帖子已删除: ${id}`);
  } catch (error) {
    return fail(`删除失败: ${formatError(error)}`);
  }
}

export async function submitUpdateCirclePostAction(_prev: CircleFormState, formData: FormData): Promise<CircleFormState> {
  if (!shouldUseBackendMainPath()) {
    return ok("当前离线，这条动态修改还没有真正写进去。");
  }

  try {
    const id = typeof formData.get("id") === "string" ? String(formData.get("id")) : "";
    const contentText = typeof formData.get("contentText") === "string" ? String(formData.get("contentText")).trim() : "";
    if (!id) {
      return fail("参数无效");
    }
    await patchCirclePost(id, {
      contentText
    });
    revalidatePath("/circle");
    return ok("动态已更新");
  } catch (error) {
    return fail(`更新失败: ${formatError(error)}`);
  }
}
