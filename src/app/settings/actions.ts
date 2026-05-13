"use server";

import { revalidatePath } from "next/cache";
import { ApiClientError } from "@/lib/api/client";
import { fetchSettingsPayload, patchSettingsSection } from "@/modules/settings/api/settings-api";
import type { SettingsApiPayload } from "@/modules/settings/api/settings-api";

// ── Helpers ──

export type SettingsFormState = {
  ok: boolean;
  message: string;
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

async function patchSectionField<T extends Record<string, unknown>>(
  section: string,
  merge: (current: Record<string, unknown>) => T
) {
  const full = await fetchSettingsPayload();
  const current = (full[section as keyof SettingsApiPayload] ?? {}) as Record<string, unknown>;
  const next = merge(current);
  await patchSettingsSection({ section: section as never, payload: next as Record<string, unknown> });
  revalidatePath("/settings");
}

// ── General ──

export async function saveLanguageAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  try {
    const lang = (formData.get("language") as string) || "zh-CN";
    await patchSectionField("general", (c) => ({ ...c, language: lang }));
    return ok(`界面语言已保存：${lang}`);
  } catch (error) {
    return fail(`保存失败：${formatError(error)}`);
  }
}

// ── Appearance ──

export async function saveThemeAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  try {
    const theme = (formData.get("theme") as string) || "system";
    await patchSectionField("appearance", (c) => ({ ...c, theme }));
    return ok(`主题已保存：${theme}`);
  } catch (error) {
    return fail(`保存失败：${formatError(error)}`);
  }
}

// ── Notifications ──

export async function saveNotificationToggleAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  try {
    const key = (formData.get("key") as string) || "inAppEnabled";
    const enabled = formData.get("enabled") === "true";
    await patchSectionField("notifications", (c) => ({ ...c, [key]: enabled }));
    return ok(`通知设置已保存`);
  } catch (error) {
    return fail(`保存失败：${formatError(error)}`);
  }
}

// ── Cloud Storage (legacy compatible) ──

export async function submitCloudProviderAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  try {
    const raw = await fetchSettingsPayload();
    const cloudStorage = (raw.cloudStorage && typeof raw.cloudStorage === "object" ? raw.cloudStorage : {}) as Record<string, unknown>;
    const provider = formData.get("provider");
    const nextProvider = typeof provider === "string" && provider.trim() ? provider.trim() : undefined;
    const normalTargetRaw = formData.get("defaultNormalTarget");
    const normalTarget = typeof normalTargetRaw === "string" && ["quark", "baidu"].includes(normalTargetRaw) ? normalTargetRaw : undefined;

    const next = {
      ...cloudStorage,
      nsfwProvider: nextProvider || undefined,
      defaultNsfwTarget: nextProvider || undefined,
      defaultNormalTarget: normalTarget,
      classificationPolicy: "normal_default_manual_nsfw"
    } as Record<string, unknown>;

    await patchSettingsSection({ section: "cloudStorage", payload: next });
    revalidatePath("/settings");
    return ok(`云存储设置已保存`);
  } catch (error) {
    return fail(`保存失败：${formatError(error)}`);
  }
}

// ── Discover Sources (legacy compatible) ──

export async function submitDiscoverSourceAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  try {
    const moduleRaw = formData.get("module");
    const sourceRaw = formData.get("source");
    const modeRaw = formData.get("mode");

    if (typeof moduleRaw !== "string" || typeof sourceRaw !== "string") {
      return fail("Invalid params");
    }

    const source = sourceRaw.trim();
    const mode = modeRaw === "disable" ? "disable" : modeRaw === "enable" ? "enable" : "prefer";

    const raw = await fetchSettingsPayload();
    const current = (raw.discoverSources ?? {}) as Record<string, { priority: string[]; enabled: Record<string, boolean> }>;
    const entry = current[moduleRaw];

    if (!entry || !entry.priority.includes(source)) {
      return fail(`Source ${source} not available for ${moduleRaw}`);
    }

    if (mode === "prefer") {
      entry.priority = [source, ...entry.priority.filter((item) => item !== source)];
      entry.enabled[source] = true;
    } else if (mode === "enable") {
      entry.enabled[source] = true;
    } else if (mode === "disable") {
      entry.enabled[source] = false;
    }

    await patchSettingsSection({ section: "discoverSources", payload: current as Record<string, unknown> });
    revalidatePath("/settings");
    return ok(`发现来源已保存：${moduleRaw}/${source}`);
  } catch (error) {
    return fail(`保存失败：${formatError(error)}`);
  }
}

// ── Account & Security ──

export async function saveAccountSecurityAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  try {
    const update: Record<string, unknown> = {};
    const key = formData.get("key") as string | null;
    const value = formData.get("value") as string | null;
    if (key && value !== null) {
      update[key] = value;
    } else {
      update.lastSessionReset = new Date().toISOString();
    }
    await patchSectionField("accountSecurity", (c) => ({ ...c, ...update }));
    return ok("会话设置已保存");
  } catch (error) {
    return fail(`保存失败：${formatError(error)}`);
  }
}

// ── Data & Backup ──

// Read full settings from backend API and return as JSON string
export async function exportSettingsAction(): Promise<SettingsFormState> {
  try {
    const { fetchSettingsPayload } = await import("@/modules/settings/api/settings-api");
    const full = await fetchSettingsPayload();
    const payload = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      data: full
    };
    return ok(JSON.stringify(payload, null, 2));
  } catch (error) {
    return fail(`导出失败：${formatError(error)}`);
  }
}

// Import: receive parsed JSON and PATCH each section to backend
export async function importSettingsAction(backupJson: string): Promise<SettingsFormState> {
  try {
    const parsed = JSON.parse(backupJson) as Record<string, unknown>;
    if (parsed.schemaVersion !== 1) return fail("不支持这个备份版本");
    const data = parsed.data as Record<string, unknown>;
    if (!data) return fail("备份文件内容不完整");

    const sections = ["general", "appearance", "notifications", "dataBackup", "discoverSources", "accountSecurity", "cloudStorage"];
    for (const section of sections) {
      const payload = data[section];
      if (payload && typeof payload === "object") {
        await patchSettingsSection({ section: section as never, payload: payload as Record<string, unknown> });
      }
    }
    revalidatePath("/settings");
    return ok(`导入完成：恢复了 ${sections.filter((s) => data[s]).length} 个分区`);
  } catch (error) {
    return fail(`导入失败：${formatError(error)}`);
  }
}

export async function clearCacheAction(): Promise<SettingsFormState> {
  try {
    const { clearSettingsCache } = await import("@/modules/settings/services/settings-service");
    clearSettingsCache();
    revalidatePath("/settings");
    return ok("本地缓存已清理");
  } catch (error) {
    return fail(`清理失败：${formatError(error)}`);
  }
}

// Backward-compatible exports for existing client controls
export async function saveLanguage(language: string) {
  await patchSectionField("general", (c) => ({ ...c, language }));
}

export async function saveTheme(theme: string) {
  await patchSectionField("appearance", (c) => ({ ...c, theme }));
}

export async function saveNotificationToggle(key: string, enabled: boolean) {
  await patchSectionField("notifications", (c) => ({ ...c, [key]: enabled }));
}

export async function saveDiscoverSourceEnabled(module: string, source: string, enabled: boolean) {
  await patchSectionField("discoverSources", (current) => {
    const moduleConfig = (current[module] ?? { priority: [], enabled: {} }) as Record<string, unknown>;
    const enabledMap = (moduleConfig.enabled ?? {}) as Record<string, boolean>;
    return {
      ...current,
      [module]: {
        ...moduleConfig,
        enabled: {
          ...enabledMap,
          [source]: enabled
        }
      }
    };
  });
}

export async function saveDiscoverSourcePriority(module: string, priority: string[]) {
  await patchSectionField("discoverSources", (current) => {
    const moduleConfig = (current[module] ?? { priority: [], enabled: {} }) as Record<string, unknown>;
    return {
      ...current,
      [module]: {
        ...moduleConfig,
        priority
      }
    };
  });
}

export async function saveCloudStorageConfig(payload: Record<string, unknown>) {
  await patchSettingsSection({ section: "cloudStorage", payload });
  revalidatePath("/settings");
}

export async function saveAccountSecuritySection(payload: Record<string, unknown>) {
  await patchSectionField("accountSecurity", (c) => ({ ...c, ...payload }));
}

// ── Cloud Provider OAuth (server-side API calls, no CORS) ──

export type ProviderAccountInfo = {
  id: string;
  providerType: string;
  providerLabel: string;
  userName: string | null;
  storageUsed: number | null;
  storageCapacity: number | null;
  isActive: boolean;
  boundAt: string;
  lastUsedAt: string | null;
  tokenExpired: boolean;
};

export async function fetchProviderAccountsAction(): Promise<{ ok: true; data: ProviderAccountInfo[] } | { ok: false; message: string }> {
  try {
    const { apiRequest } = await import("@/lib/api/client");
    const data = await apiRequest<ProviderAccountInfo[]>("/api/v1/providers/accounts");
    return { ok: true, data };
  } catch (e) {
    return { ok: false, message: String(e) };
  }
}

export async function startProviderAuthAction(): Promise<{ ok: true; data: { deviceCode: string; userCode: string; qrcodeUrl: string; verificationUrl: string; expiresIn: number } } | { ok: false; message: string }> {
  try {
    const { apiRequest } = await import("@/lib/api/client");
    const data = await apiRequest<{ deviceCode: string; userCode: string; qrcodeUrl: string; verificationUrl: string; expiresIn: number }>("/api/v1/providers/auth/start", { method: "POST", body: { providerType: "baidu" } });
    return { ok: true, data };
  } catch (e) {
    return { ok: false, message: String(e) };
  }
}

export async function pollProviderTokenAction(deviceCode: string): Promise<{ ok: true; data: { status: string; account?: ProviderAccountInfo } } | { ok: false; message: string }> {
  try {
    const { apiRequest } = await import("@/lib/api/client");
    const data = await apiRequest<{ status: string; account?: ProviderAccountInfo }>("/api/v1/providers/auth/poll", { method: "POST", body: { providerType: "baidu", deviceCode } });
    return { ok: true, data };
  } catch (e) {
    return { ok: false, message: String(e) };
  }
}

export async function unlinkProviderAction(): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const { apiRequest } = await import("@/lib/api/client");
    await apiRequest("/api/v1/providers/accounts/baidu", { method: "DELETE" });
    return { ok: true };
  } catch (e) {
    return { ok: false, message: String(e) };
  }
}

export async function testProviderConnectionAction(): Promise<{ ok: true; data: { connected: boolean; userName: string | null } } | { ok: false; message: string }> {
  try {
    const { apiRequest } = await import("@/lib/api/client");
    const data = await apiRequest<{ connected: boolean; userName: string | null }>("/api/v1/providers/accounts/baidu/test", { method: "POST" });
    return { ok: true, data };
  } catch (e) {
    return { ok: false, message: String(e) };
  }
}
