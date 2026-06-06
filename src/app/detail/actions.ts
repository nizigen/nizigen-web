"use server";

import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { ModuleType } from "@/domain/entities/common";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { createAlbumAsset } from "@/modules/album/api/album-api";
import { createCirclePost } from "@/modules/circle/api/circle-api";
import {
  createDetailMoment,
  deleteDetailMoment,
  patchDetailMoment,
  patchDetailProgress,
  patchDetailRating,
  type DetailApiMomentSuggestions
} from "@/modules/detail/shared/api/detail-api";

export type DetailFormState = {
  ok: boolean;
  message: string;
};

type MomentAttachmentDraft = {
  assetId: string;
  thumbnailUrl: string;
  caption?: string;
  ocrText?: string;
};

type LocalUploadDraft = {
  filename?: string;
  mimeType?: string;
  sizeBytes?: number;
  dataUrl?: string;
  caption?: string;
};

const LOCAL_PHOTOS_DIR = path.join(process.cwd(), ".local-photos");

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

function parseOptionalNumber(value: FormDataEntryValue | null): number | undefined {
  if (typeof value !== "string" || !value.trim()) {
    return undefined;
  }
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseRatingDimensions(value: FormDataEntryValue | null): Record<string, number | null> | undefined {
  if (typeof value !== "string" || !value.trim()) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return undefined;
    }
    return Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>).map(([key, score]) => {
        const parsedScore = typeof score === "number" ? score : typeof score === "string" ? Number.parseFloat(score) : Number.NaN;
        return [key, Number.isFinite(parsedScore) ? parsedScore : null];
      })
    );
  } catch {
    return undefined;
  }
}

function parseJsonAttachments(value: FormDataEntryValue | null): MomentAttachmentDraft[] {
  if (typeof value !== "string" || !value.trim()) {
    return [];
  }
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    const normalized: MomentAttachmentDraft[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") {
        continue;
      }
      const row = item as Record<string, unknown>;
      if (typeof row.assetId !== "string" || typeof row.thumbnailUrl !== "string") {
        continue;
      }
      normalized.push({
        assetId: row.assetId,
        thumbnailUrl: row.thumbnailUrl,
        caption: typeof row.caption === "string" ? row.caption : undefined,
        ocrText: typeof row.ocrText === "string" ? row.ocrText : undefined
      });
    }
    return normalized;
  } catch {
    return [];
  }
}

function parseAnchor(value: FormDataEntryValue | null): Record<string, unknown> | undefined {
  if (typeof value !== "string" || !value.trim()) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return undefined;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return undefined;
  }
}

function formatScreenshotOcrFeedback(suggestions?: DetailApiMomentSuggestions): string {
  const ocr = suggestions?.ocr;
  if (!ocr || ocr.status === "no_screenshot") {
    return "";
  }
  if (ocr.status === "text_detected" && ocr.text) {
    const snippet = ocr.text.length > 24 ? `${ocr.text.slice(0, 24)}...` : ocr.text;
    return `截图文字已归档：${snippet}`;
  }
  return "截图已保存；当前环境未接入 OCR，未生成台词文字";
}

function parseLocalUploadDrafts(value: FormDataEntryValue | null): LocalUploadDraft[] {
  if (typeof value !== "string" || !value.trim()) {
    return [];
  }
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map((item) => {
      if (!item || typeof item !== "object") {
        return {};
      }
      const row = item as Record<string, unknown>;
      return {
        filename: typeof row.filename === "string" ? row.filename : undefined,
        mimeType: typeof row.mimeType === "string" ? row.mimeType : undefined,
        sizeBytes: typeof row.sizeBytes === "number" ? row.sizeBytes : undefined,
        dataUrl: typeof row.dataUrl === "string" ? row.dataUrl : undefined,
        caption: typeof row.caption === "string" ? row.caption : undefined
      };
    });
  } catch {
    return [];
  }
}

function sanitizeFilename(name: string): string {
  const safe = name.replace(/[^a-zA-Z0-9._-]/g, "-");
  return safe || `upload-${Date.now()}.jpg`;
}

function guessExtension(filename?: string, mimeType?: string): string {
  const original = filename ? path.extname(filename).toLowerCase() : "";
  if (original) {
    return original;
  }
  if (mimeType === "image/png") return ".png";
  if (mimeType === "image/webp") return ".webp";
  if (mimeType === "image/gif") return ".gif";
  return ".jpg";
}

function decodeDataUrl(dataUrl: string): { mimeType: string; bytes: Buffer } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    return null;
  }
  return {
    mimeType: match[1],
    bytes: Buffer.from(match[2], "base64")
  };
}

async function uploadLocalMomentFiles(module: ModuleType, itemId: string, drafts: LocalUploadDraft[]): Promise<MomentAttachmentDraft[]> {
  const validDrafts = drafts.filter((draft) => typeof draft.dataUrl === "string" && draft.dataUrl.trim());
  if (validDrafts.length === 0) {
    return [];
  }

  await fs.mkdir(path.join(LOCAL_PHOTOS_DIR, "uploads"), { recursive: true });

  const created = await Promise.all(
    validDrafts.map(async (draft, index) => {
      const decoded = draft.dataUrl ? decodeDataUrl(draft.dataUrl) : null;
      if (!decoded) {
        throw new Error("INVALID_DATA_URL");
      }
      const bytes = decoded.bytes;
      const hash = createHash("sha256").update(bytes).digest("hex");
      const originalFilename = draft.filename || `upload-${Date.now()}-${index}.jpg`;
      const ext = guessExtension(originalFilename, draft.mimeType || decoded.mimeType);
      const basename = sanitizeFilename(path.basename(originalFilename, path.extname(originalFilename)));
      const storedFilename = `${Date.now()}-${index}-${basename}${ext}`;
      const storageKey = `uploads/${storedFilename}`;
      const absolutePath = path.join(LOCAL_PHOTOS_DIR, storageKey);
      await fs.mkdir(path.dirname(absolutePath), { recursive: true });
      await fs.writeFile(absolutePath, bytes);

      const result = await createAlbumAsset({
        hash,
        storageKey,
        cloudProvider: "local",
        originalFilename,
        mimeType: draft.mimeType || decoded.mimeType || "image/jpeg",
        sizeBytes: draft.sizeBytes || bytes.byteLength,
        sourceType: "detail_capture",
        module,
        itemId
      });

      return {
        assetId: result.id,
        thumbnailUrl: `/api/v1/storage/${storageKey}/thumbnail`,
        caption: draft.caption?.trim() || undefined
      };
    })
  );

  return created;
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
    const target = parseOptionalNumber(formData.get("target"));
    const expectedUpdatedAt =
      typeof formData.get("expectedUpdatedAt") === "string" && String(formData.get("expectedUpdatedAt")).trim()
        ? String(formData.get("expectedUpdatedAt"))
        : new Date().toISOString();
    await patchDetailProgress(module, id, {
      current: typeof target === "number" ? target : current,
      total: Number.isFinite(totalRaw) ? totalRaw : undefined,
      unit,
      status,
      expectedUpdatedAt
    });
    revalidatePath(`/detail/${module}/${id}`);
    return ok("状态已保存");
  } catch (error) {
    return fail(`状态保存失败: ${formatError(error)}`);
  }
}

export type ComicReadingProgressInput = {
  module: ModuleType;
  id: string;
  current: number;
  page: number;
  maxPage: number;
  chapterId: string;
  unit?: string;
  status?: string;
  expectedUpdatedAt?: string;
};

export async function submitComicReadingProgressAction(input: ComicReadingProgressInput): Promise<DetailFormState> {
  if (!input.module || !input.id) {
    return fail("参数无效");
  }
  if (!shouldUseBackendMainPath()) {
    return ok("当前离线，阅读进度还没有真正写进去。");
  }

  try {
    await patchDetailProgress(input.module, input.id, {
      current: Number.isFinite(input.current) ? input.current : 0,
      unit: input.unit ?? "章",
      status: input.status ?? "in_progress",
      expectedUpdatedAt: input.expectedUpdatedAt?.trim() ? input.expectedUpdatedAt : new Date().toISOString(),
      page: Number.isFinite(input.page) ? input.page : undefined,
      maxPage: Number.isFinite(input.maxPage) ? input.maxPage : undefined,
      readEpisodes: input.chapterId ? [input.chapterId] : undefined
    });
    return ok("阅读进度已保存");
  } catch (error) {
    return fail(`阅读进度保存失败: ${formatError(error)}`);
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
    const expectedUpdatedAt =
      typeof formData.get("expectedUpdatedAt") === "string" && String(formData.get("expectedUpdatedAt")).trim()
        ? String(formData.get("expectedUpdatedAt"))
        : new Date().toISOString();
    await patchDetailRating(module, id, {
      score: Number.isFinite(score) ? score : 7.5,
      dimensions: parseRatingDimensions(formData.get("scoreDimensions")),
      expectedUpdatedAt
    });
    revalidatePath(`/detail/${module}/${id}`);
    return ok("评分已保存");
  } catch (error) {
    return fail(`评分保存失败: ${formatError(error)}`);
  }
}

export async function submitDetailMomentAction(_prev: DetailFormState, formData: FormData): Promise<DetailFormState> {
  const module = parseModule(formData.get("module"));
  const id = parseId(formData.get("id"));
  const itemTitle = typeof formData.get("itemTitle") === "string" ? String(formData.get("itemTitle")).trim() : "";
  if (!module || !id) {
    return fail("参数无效");
  }
  if (!shouldUseBackendMainPath()) {
    return ok("当前离线，这条感想还没有真正写进去。");
  }

  try {
    const contentText = typeof formData.get("contentText") === "string" ? String(formData.get("contentText")) : "";
    const attachments = parseJsonAttachments(formData.get("attachments"));
    const localUploadDrafts = parseLocalUploadDrafts(formData.get("localUploadDrafts"));
    const uploadedAttachments = await uploadLocalMomentFiles(module, id, localUploadDrafts);
    const anchor = parseAnchor(formData.get("anchor"));
    const allAttachments = [...attachments, ...uploadedAttachments];
    const finalContent = contentText || `自动记录于 ${new Date().toLocaleString("zh-CN", { hour12: false })}`;
    const createdMoment = await createDetailMoment(module, id, {
      contentText: finalContent,
      anchor,
      attachments: allAttachments
    });
    const ocrFeedback = formatScreenshotOcrFeedback(createdMoment.suggestions);
    const savedMessage = ocrFeedback ? `感想已保存，${ocrFeedback}` : "感想已保存";
    revalidatePath(`/detail/${module}/${id}`);
    if (formData.get("syncToCircle") === "on") {
      try {
        await createCirclePost({
          contentText: finalContent,
          mood: "calm",
          media: allAttachments.map((attachment) => ({
            mode: "album_ref" as const,
            assetId: attachment.assetId
          })),
          boundItem: itemTitle
            ? {
                module,
                itemId: id,
                title: itemTitle
              }
            : undefined
        });
        revalidatePath("/circle");
        return ok(`${savedMessage}，并已同步到朋友圈`);
      } catch (error) {
        return ok(`${savedMessage}，朋友圈同步失败: ${formatError(error)}`);
      }
    }
    return ok(savedMessage);
  } catch (error) {
    return fail(`感想保存失败: ${formatError(error)}`);
  }
}

export async function updateDetailMomentAction(_prev: DetailFormState, formData: FormData): Promise<DetailFormState> {
  const module = parseModule(formData.get("module"));
  const id = parseId(formData.get("id"));
  const momentId = parseId(formData.get("momentId"));
  if (!module || !id || !momentId) {
    return fail("参数无效");
  }
  if (!shouldUseBackendMainPath()) {
    return ok("当前离线，这条感想修改还没有真正写进去。");
  }

  try {
    const contentText = typeof formData.get("contentText") === "string" ? String(formData.get("contentText")).trim() : "";
    await patchDetailMoment(module, id, momentId, {
      contentText
    });
    revalidatePath(`/detail/${module}/${id}`);
    return ok("感想已更新");
  } catch (error) {
    return fail(`感想更新失败: ${formatError(error)}`);
  }
}

export async function deleteDetailMomentAction(_prev: DetailFormState, formData: FormData): Promise<DetailFormState> {
  const module = parseModule(formData.get("module"));
  const id = parseId(formData.get("id"));
  const momentId = parseId(formData.get("momentId"));
  if (!module || !id || !momentId) {
    return fail("参数无效");
  }
  if (!shouldUseBackendMainPath()) {
    return ok("当前离线，这条感想删除还没有真正写进去。");
  }

  try {
    await deleteDetailMoment(module, id, momentId);
    revalidatePath(`/detail/${module}/${id}`);
    return ok("感想已删除");
  } catch (error) {
    return fail(`感想删除失败: ${formatError(error)}`);
  }
}
