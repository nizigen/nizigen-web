"use server";

import { revalidatePath } from "next/cache";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { createCirclePost, deleteCirclePost } from "@/modules/circle/api/circle-api";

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
    return ok("mock 模式：未写入后端");
  }

  try {
    const contentText = typeof formData.get("contentText") === "string" ? String(formData.get("contentText")) : "";
    await createCirclePost({
      contentText: contentText || `自动发布于 ${new Date().toLocaleString("zh-CN", { hour12: false })}`,
      mood: "calm",
      tags: ["phase5", "form"],
      media: [{ mode: "upload", tempUploadKey: "https://placehold.co/320x200", mimeType: "image/jpeg" }],
      boundItem: { module: "anime", itemId: "11111111-1111-4111-8111-111111111111", title: "地狱乐 第二季" }
    });
    revalidatePath("/circle");
    return ok("帖子已创建");
  } catch (error) {
    return fail(`创建失败: ${formatError(error)}`);
  }
}

export async function submitDeleteCirclePostAction(_prev: CircleFormState, formData: FormData): Promise<CircleFormState> {
  if (!shouldUseBackendMainPath()) {
    return ok("mock 模式：未写入后端");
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
