"use server";

import { revalidatePath } from "next/cache";
import { ModuleType } from "@/domain/entities/common";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { createDetailMoment, patchDetailProgress, patchDetailRating } from "@/modules/detail/shared/api/detail-api";

export type DetailFormState = {
  ok: boolean;
  message: string;
};

function ok(message: string): DetailFormState {
  return { ok: true, message };
}

function fail(message: string): DetailFormState {
  return { ok: false, message };
}

function formatError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.code ?? error.message;
  }
  return "UNKNOWN_ERROR";
}

function parseModule(value: FormDataEntryValue | null): ModuleType | null {
  if (typeof value !== "string") {
    return null;
  }
  if (value === "anime" || value === "comic" || value === "novel" || value === "game" || value === "goods") {
    return value;
  }
  return null;
}

function parseId(value: FormDataEntryValue | null): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export async function submitDetailProgressAction(_prev: DetailFormState, formData: FormData): Promise<DetailFormState> {
  const module = parseModule(formData.get("module"));
  const id = parseId(formData.get("id"));
  if (!module || !id) {
    return fail("参数无效");
  }
  if (!shouldUseBackendMainPath()) {
    return ok("当前离线，进度修改还没有真正写进去。");
  }

  try {
    const status = typeof formData.get("status") === "string" ? String(formData.get("status")) : "watching";
    const unit = typeof formData.get("unit") === "string" ? String(formData.get("unit")) : "episode";
    const current = Number.parseInt(String(formData.get("current") ?? "0"), 10) || 0;
    const totalRaw = Number.parseInt(String(formData.get("total") ?? ""), 10);
    await patchDetailProgress(module, id, {
      current,
      total: Number.isFinite(totalRaw) ? totalRaw : undefined,
      unit,
      status,
      expectedUpdatedAt: new Date().toISOString()
    });
    revalidatePath(`/detail/${module}/${id}`);
    return ok("Progress 已写入");
  } catch (error) {
    return fail(`Progress 写入失败: ${formatError(error)}`);
  }
}

export async function submitDetailRatingAction(_prev: DetailFormState, formData: FormData): Promise<DetailFormState> {
  const module = parseModule(formData.get("module"));
  const id = parseId(formData.get("id"));
  if (!module || !id) {
    return fail("参数无效");
  }
  if (!shouldUseBackendMainPath()) {
    return ok("当前离线，评分修改还没有真正写进去。");
  }

  try {
    const score = Number.parseFloat(String(formData.get("score") ?? "7.5"));
    await patchDetailRating(module, id, {
      score: Number.isFinite(score) ? score : 7.5,
      expectedUpdatedAt: new Date().toISOString()
    });
    revalidatePath(`/detail/${module}/${id}`);
    return ok("Rating 已写入");
  } catch (error) {
    return fail(`Rating 写入失败: ${formatError(error)}`);
  }
}

export async function submitDetailMomentAction(_prev: DetailFormState, formData: FormData): Promise<DetailFormState> {
  const module = parseModule(formData.get("module"));
  const id = parseId(formData.get("id"));
  if (!module || !id) {
    return fail("参数无效");
  }
  if (!shouldUseBackendMainPath()) {
    return ok("当前离线，这条感想还没有真正写进去。");
  }

  try {
    const contentText = typeof formData.get("contentText") === "string" ? String(formData.get("contentText")) : "";
    await createDetailMoment(module, id, {
      contentText: contentText || `自动记录于 ${new Date().toLocaleString("zh-CN", { hour12: false })}`,
      anchor: { type: "phase5-form" }
    });
    revalidatePath(`/detail/${module}/${id}`);
    return ok("Moment 已写入");
  } catch (error) {
    return fail(`Moment 写入失败: ${formatError(error)}`);
  }
}
