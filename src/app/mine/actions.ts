"use server";

import { revalidatePath } from "next/cache";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { patchMineFavorites, patchMineProfile, patchMineScope, patchMineSharePolicy } from "@/modules/mine/api/mine-api";

export type MineFormState = {
  ok: boolean;
  message: string;
};

function success(message: string): MineFormState {
  return { ok: true, message };
}

function failure(message: string): MineFormState {
  return { ok: false, message };
}

function parseCsv(value: FormDataEntryValue | null): string[] {
  if (typeof value !== "string") {
    return [];
  }
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function formatMineActionError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.code ?? error.message;
  }
  return "UNKNOWN_ERROR";
}

export async function submitMineProfileAction(_prev: MineFormState, formData: FormData): Promise<MineFormState> {
  if (!shouldUseBackendMainPath()) {
    return success("mock 模式：未写入后端");
  }

  try {
    const headline = formData.get("headline");
    await patchMineProfile({
      headline: typeof headline === "string" ? headline : undefined
    });
    revalidatePath("/mine");
    return success("Profile 已写入");
  } catch (error) {
    return failure(`Profile 写入失败: ${formatMineActionError(error)}`);
  }
}

export async function submitMineSharePolicyAction(_prev: MineFormState, formData: FormData): Promise<MineFormState> {
  if (!shouldUseBackendMainPath()) {
    return success("mock 模式：未写入后端");
  }

  try {
    const publicSections = parseCsv(formData.get("publicSections"));
    await patchMineSharePolicy({
      enabled: formData.get("enabled") === "on",
      publicSections
    });
    revalidatePath("/mine");
    return success("Share policy 已写入");
  } catch (error) {
    return failure(`Share policy 写入失败: ${formatMineActionError(error)}`);
  }
}

export async function submitMineFavoritesAction(_prev: MineFormState, formData: FormData): Promise<MineFormState> {
  if (!shouldUseBackendMainPath()) {
    return success("mock 模式：未写入后端");
  }

  try {
    const characters = parseCsv(formData.get("characters"));
    const ips = parseCsv(formData.get("ips"));
    const genres = parseCsv(formData.get("genres"));
    await patchMineFavorites({
      favorites: {
        characters,
        ips,
        genres
      }
    });
    revalidatePath("/mine");
    return success("Favorites 已写入");
  } catch (error) {
    return failure(`Favorites 写入失败: ${formatMineActionError(error)}`);
  }
}

export async function submitMineScopeAction(_prev: MineFormState, formData: FormData): Promise<MineFormState> {
  if (!shouldUseBackendMainPath()) {
    return success("mock 模式：未写入后端");
  }

  try {
    const scopeTags = parseCsv(formData.get("scopeTags"));
    await patchMineScope({
      scope: {
        scopeTags
      }
    });
    revalidatePath("/mine");
    return success("Scope 已写入");
  } catch (error) {
    return failure(`Scope 写入失败: ${formatMineActionError(error)}`);
  }
}
