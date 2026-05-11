"use server";

import { revalidatePath } from "next/cache";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { fetchSettingsPayload, patchSettingsSection } from "@/modules/settings/api/settings-api";

export type SettingsFormState = {
  ok: boolean;
  message: string;
};

type DiscoverModule = "anime" | "comic" | "novel" | "game" | "goods";
type DiscoverSourcesPayload = Record<DiscoverModule, { priority: string[]; enabled: Record<string, boolean> }>;

const DEFAULT_DISCOVER_SOURCES: Record<DiscoverModule, string[]> = {
  anime: ["bangumi", "anilist"],
  comic: ["bangumi", "anilist"],
  novel: ["bangumi", "vndb"],
  game: ["steam", "igdb"],
  goods: ["bangumi", "image_search"]
};

function ok(message: string): SettingsFormState {
  return { ok: true, message };
}

function fail(message: string): SettingsFormState {
  return { ok: false, message };
}

function formatError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.code ?? error.message;
  }
  return "UNKNOWN_ERROR";
}

function isDiscoverModule(value: string): value is DiscoverModule {
  return value === "anime" || value === "comic" || value === "novel" || value === "game" || value === "goods";
}

function normalizeDiscoverSources(input: unknown): DiscoverSourcesPayload {
  const seed: DiscoverSourcesPayload = {
    anime: { priority: [...DEFAULT_DISCOVER_SOURCES.anime], enabled: { bangumi: true, anilist: true } },
    comic: { priority: [...DEFAULT_DISCOVER_SOURCES.comic], enabled: { bangumi: true, anilist: true } },
    novel: { priority: [...DEFAULT_DISCOVER_SOURCES.novel], enabled: { bangumi: true, vndb: true } },
    game: { priority: [...DEFAULT_DISCOVER_SOURCES.game], enabled: { steam: true, igdb: true } },
    goods: { priority: [...DEFAULT_DISCOVER_SOURCES.goods], enabled: { bangumi: true, image_search: true } }
  };

  if (!input || typeof input !== "object") {
    return seed;
  }

  const raw = input as Record<string, unknown>;
  const modules: DiscoverModule[] = ["anime", "comic", "novel", "game", "goods"];
  for (const module of modules) {
    const payload = raw[module];
    if (!payload || typeof payload !== "object") {
      continue;
    }
    const typed = payload as Record<string, unknown>;
    const priorityRaw = Array.isArray(typed.priority) ? typed.priority.filter((entry): entry is string => typeof entry === "string") : [];
    const enabledRaw = typed.enabled && typeof typed.enabled === "object" ? (typed.enabled as Record<string, unknown>) : {};
    const defaults = DEFAULT_DISCOVER_SOURCES[module];
    const normalizedPriority = [...new Set([...priorityRaw.filter((item) => defaults.includes(item)), ...defaults])];
    seed[module] = {
      priority: normalizedPriority,
      enabled: Object.fromEntries(normalizedPriority.map((entry) => [entry, enabledRaw[entry] === undefined ? true : Boolean(enabledRaw[entry])]))
    };
  }
  return seed;
}

export async function submitCloudProviderAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  if (!shouldUseBackendMainPath()) {
    return ok("mock 模式：未写入后端");
  }

  try {
    const raw = await fetchSettingsPayload();
    const cloudStorage = (raw.cloudStorage && typeof raw.cloudStorage === "object" ? raw.cloudStorage : {}) as Record<string, unknown>;
    const provider = formData.get("provider");
    const nextProvider = typeof provider === "string" && provider.trim() ? provider.trim() : undefined;

    const next = {
      ...cloudStorage,
      nsfwProvider: nextProvider,
      defaultNsfwTarget: nextProvider,
      classificationPolicy: "normal_default_manual_nsfw"
    } as Record<string, unknown>;

    await patchSettingsSection({
      section: "cloudStorage",
      payload: next
    });
    revalidatePath("/settings");
    return ok(nextProvider ? `NSFW provider 已写入: ${nextProvider}` : "NSFW provider 已清空");
  } catch (error) {
    return fail(`写入失败: ${formatError(error)}`);
  }
}

export async function submitDiscoverSourceAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  if (!shouldUseBackendMainPath()) {
    return ok("mock 模式：未写入后端");
  }

  try {
    const moduleRaw = formData.get("module");
    const sourceRaw = formData.get("source");
    const modeRaw = formData.get("mode");
    if (typeof moduleRaw !== "string" || !isDiscoverModule(moduleRaw) || typeof sourceRaw !== "string" || !sourceRaw.trim()) {
      return fail("参数无效");
    }
    const source = sourceRaw.trim();
    const mode = modeRaw === "disable" ? "disable" : modeRaw === "enable" ? "enable" : "prefer";

    const raw = await fetchSettingsPayload();
    const current = normalizeDiscoverSources(raw.discoverSources);
    const entry = current[moduleRaw];

    if (!entry.priority.includes(source)) {
      entry.priority = [source, ...entry.priority];
    }
    if (mode === "prefer") {
      entry.priority = [source, ...entry.priority.filter((item) => item !== source)];
      entry.enabled[source] = true;
    }
    if (mode === "enable") {
      entry.enabled[source] = true;
    }
    if (mode === "disable") {
      entry.enabled[source] = false;
    }

    await patchSettingsSection({
      section: "discoverSources",
      payload: current as unknown as Record<string, unknown>
    });
    revalidatePath("/settings");
    return ok(`Discover source 已写入: ${moduleRaw}/${source} (${mode})`);
  } catch (error) {
    return fail(`写入失败: ${formatError(error)}`);
  }
}
