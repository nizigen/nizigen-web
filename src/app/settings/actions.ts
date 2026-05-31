"use server";

import { revalidatePath } from "next/cache";
import { ApiClientError } from "@/lib/api/client";
import { checkComicSourceSessions, fetchSettingsPayload, loginComicSource, patchSettingsSection } from "@/modules/settings/api/settings-api";
import type { LibraryBackupPayload, LibraryImportResult, SettingsApiPayload } from "@/modules/settings/api/settings-api";
import {
  formatLibraryBackupSummary,
  formatLibraryBackupMetadata,
  formatLibraryBackupJsonParseFailure,
  formatLibraryBackupRemoteAccessFailure,
  formatLibraryBackupValidationFailure,
  formatLibraryRestoreResult,
  summarizeLibraryBackupPayload
} from "@/modules/settings/backup/library-backup-summary";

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

function formatDownloadAccessFailure(error: unknown, sourceLabel: string, fallbackPrefix: string): SettingsFormState {
  const code = error instanceof ApiClientError ? (error.code ?? error.message) : error instanceof Error ? error.message : "UNKNOWN_ERROR";
  const accessMessage = formatLibraryBackupRemoteAccessFailure(code, sourceLabel);
  return fail(accessMessage ?? `${fallbackPrefix}：${formatError(error)}`);
}

type LibraryBackupOperationKind =
  | "local_export"
  | "local_import"
  | "cloud_push"
  | "cloud_pull"
  | "webdav_push"
  | "webdav_pull";

type LibraryBackupAttemptKind = "cloud_pull" | "webdav_pull";

async function rememberLibraryBackupOperation(input: {
  kind: LibraryBackupOperationKind;
  target: string;
  message: string;
  summary?: Record<string, unknown>;
  result?: Record<string, unknown>;
}) {
  try {
    const full = await fetchSettingsPayload();
    const current = (full.dataBackup && typeof full.dataBackup === "object" ? full.dataBackup : {}) as Record<string, unknown>;
    await patchSettingsSection({
      section: "dataBackup",
      payload: {
        ...current,
        lastLibraryBackupOperation: {
          ...input,
          completedAt: new Date().toISOString()
        }
      }
    });
  } catch {
    // Backup work should not fail just because the optional status snapshot could not be recorded.
  }
}

async function rememberLibraryBackupAttempt(input: {
  kind: LibraryBackupAttemptKind;
  target: string;
  message: string;
}) {
  try {
    const full = await fetchSettingsPayload();
    const current = (full.dataBackup && typeof full.dataBackup === "object" ? full.dataBackup : {}) as Record<string, unknown>;
    await patchSettingsSection({
      section: "dataBackup",
      payload: {
        ...current,
        lastLibraryBackupAttempt: {
          ...input,
          completedAt: new Date().toISOString()
        }
      }
    });
  } catch {
    // Failed-attempt visibility is best-effort and should not block the user-facing error.
  }
}

export async function recordLibraryBackupOperationAction(input: {
  kind: "cloud_push" | "cloud_pull";
  target: string;
  message: string;
}): Promise<SettingsFormState> {
  const kind = input.kind === "cloud_push" || input.kind === "cloud_pull" ? input.kind : null;
  const target = typeof input.target === "string" ? input.target.trim().slice(0, 180) : "";
  const message = typeof input.message === "string" ? input.message.trim().slice(0, 500) : "";
  if (!kind || !target || !message) {
    return fail("内容库操作状态不完整");
  }
  await rememberLibraryBackupOperation({ kind, target, message });
  revalidatePath("/settings");
  return ok("内容库操作状态已记录");
}

export async function recordLibraryBackupAttemptAction(input: {
  kind: LibraryBackupAttemptKind;
  target: string;
  message: string;
}): Promise<SettingsFormState> {
  const kind = input.kind === "cloud_pull" || input.kind === "webdav_pull" ? input.kind : null;
  const target = typeof input.target === "string" ? input.target.trim().slice(0, 180) : "";
  const message = typeof input.message === "string" ? input.message.trim().slice(0, 500) : "";
  if (!kind || !target || !message) {
    return fail("内容库失败尝试状态不完整");
  }
  await rememberLibraryBackupAttempt({ kind, target, message });
  revalidatePath("/settings");
  return ok("内容库失败尝试状态已记录");
}

export async function clearLibraryBackupAttemptAction(): Promise<SettingsFormState> {
  try {
    const full = await fetchSettingsPayload();
    const current = (full.dataBackup && typeof full.dataBackup === "object" ? full.dataBackup : {}) as Record<string, unknown>;
    const { lastLibraryBackupAttempt: _removed, ...next } = current;
    await patchSettingsSection({ section: "dataBackup", payload: next });
    revalidatePath("/settings");
    return ok("已清除失败恢复提示");
  } catch (error) {
    return fail(`清除失败恢复提示失败：${formatError(error)}`);
  }
}

async function failLibraryRestoreAttempt(input: {
  kind: LibraryBackupAttemptKind;
  target: string;
  state: SettingsFormState;
}): Promise<SettingsFormState> {
  await rememberLibraryBackupAttempt({
    kind: input.kind,
    target: input.target,
    message: input.state.message
  });
  revalidatePath("/settings");
  return input.state;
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
    const rawEnabled = formData.get("enabled");
    const enabled = rawEnabled === "true" || rawEnabled === "on";
    await patchSectionField("notifications", (c) => ({ ...c, [key]: enabled }));
    return ok(enabled ? "站内通知已开启" : "站内通知已关闭");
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

export async function loginComicSourceAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  try {
    const sourceRaw = formData.get("source");
    const loginModeRaw = formData.get("loginMode");
    const usernameRaw = formData.get("username");
    const secretRaw = formData.get("secret");
    const baseUrlRaw = formData.get("baseUrl");
    if (typeof sourceRaw !== "string" || !sourceRaw.trim()) {
      return fail("Invalid source");
    }
    const loginMode =
      loginModeRaw === "account-password" || loginModeRaw === "webview" || loginModeRaw === "cookies" ? loginModeRaw : "none";
    const source = sourceRaw.trim();
    const username = typeof usernameRaw === "string" && usernameRaw.trim() ? usernameRaw.trim() : undefined;
    const secret = typeof secretRaw === "string" && secretRaw.trim() ? secretRaw.trim() : undefined;
    const baseUrl = typeof baseUrlRaw === "string" && baseUrlRaw.trim() ? baseUrlRaw.trim() : undefined;
    const result = await loginComicSource({ source, loginMode, username, secret, baseUrl });
    revalidatePath("/settings");
    return ok(`${source} 已登录${result.displayName ? `：${result.displayName}` : ""}`);
  } catch (error) {
    return fail(`登录失败: ${formatError(error)}`);
  }
}

export const saveComicSourceAccountAction = loginComicSourceAction;

export async function checkComicSourceSessionsAction(): Promise<SettingsFormState> {
  try {
    const result = await checkComicSourceSessions();
    if (result.checked > 0) {
      revalidatePath("/settings");
    }
    return ok(`已检查 ${result.checked} 个来源，跳过 ${result.skipped} 个仍在有效期内的登录`);
  } catch (error) {
    return fail(`登录探活失败: ${formatError(error)}`);
  }
}

export async function importComicSourceConfigAction(configJson: string): Promise<SettingsFormState> {
  try {
    const parsed = JSON.parse(configJson) as Record<string, unknown>;
    const rawSources = Array.isArray(parsed.sources)
      ? parsed.sources
      : Array.isArray(parsed.comicSources)
        ? parsed.comicSources
        : Array.isArray(parsed)
          ? parsed
          : [];
    if (rawSources.length === 0) {
      return fail("没有找到可导入的漫画源配置");
    }

    const raw = await fetchSettingsPayload();
    const current = (raw.discoverSources ?? {}) as Record<string, Record<string, unknown>>;
    const comic = (current.comic ?? { priority: [], enabled: {} }) as Record<string, unknown>;
    const priority = Array.isArray(comic.priority) ? comic.priority.filter((item): item is string => typeof item === "string") : [];
    const enabled = ((comic.enabled ?? {}) as Record<string, boolean>);
    const sourceConfigs = ((comic.sourceConfigs ?? {}) as Record<string, Record<string, unknown>>);
    const accounts = ((comic.accounts ?? {}) as Record<string, Record<string, unknown>>);

    const imported = rawSources
      .map((entry) => (entry && typeof entry === "object" ? (entry as Record<string, unknown>) : null))
      .filter((entry): entry is Record<string, unknown> => Boolean(entry))
      .map((entry) => {
        const id = String(entry.id ?? entry.source ?? entry.key ?? entry.name ?? "").trim();
        if (!id) return null;
        return {
          id,
          label: typeof entry.label === "string" ? entry.label : typeof entry.name === "string" ? entry.name : id,
          raw: entry
        };
      })
      .filter((entry): entry is { id: string; label: string; raw: Record<string, unknown> } => Boolean(entry));

    if (imported.length === 0) {
      return fail("配置里没有有效 source id");
    }

    const nextPriority = Array.from(new Set([...priority, ...imported.map((entry) => entry.id)]));
    const nextEnabled = {
      ...enabled,
      ...Object.fromEntries(imported.map((entry) => [entry.id, enabled[entry.id] ?? false]))
    };
    const nextSourceConfigs = {
      ...sourceConfigs,
      ...Object.fromEntries(
        imported.map((entry) => [
          entry.id,
          {
            importedFrom: "venera",
            uploadedAt: new Date().toISOString(),
            rawConfig: entry.raw
          }
        ])
      )
    };
    const nextAccounts = {
      ...accounts,
      ...Object.fromEntries(imported.map((entry) => [entry.id, accounts[entry.id] ?? { loginMode: "none", secretSet: false }]))
    };

    const next = {
      ...current,
      comic: {
        ...comic,
        priority: nextPriority,
        enabled: nextEnabled,
        sourceConfigs: nextSourceConfigs,
        accounts: nextAccounts
      }
    };
    await patchSettingsSection({ section: "discoverSources", payload: next as Record<string, unknown> });
    revalidatePath("/settings");
    return ok(`已导入 ${imported.length} 个漫画源配置`);
  } catch (error) {
    return fail(`导入失败: ${formatError(error)}`);
  }
}

export async function exportComicSourceConfigAction(): Promise<SettingsFormState> {
  try {
    const raw = await fetchSettingsPayload();
    const discoverSources = (raw.discoverSources ?? {}) as Record<string, Record<string, unknown>>;
    const comic = (discoverSources.comic ?? {}) as Record<string, unknown>;
    const payload = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      sources: Array.isArray(comic.priority) ? comic.priority : [],
      enabled: comic.enabled ?? {},
      sourceConfigs: comic.sourceConfigs ?? {},
      accounts: comic.accounts ?? {}
    };
    return ok(JSON.stringify(payload, null, 2));
  } catch (error) {
    return fail(`导出漫画源配置失败：${formatError(error)}`);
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

export async function exportLibraryAction(): Promise<SettingsFormState> {
  try {
    const { exportLibraryBackup } = await import("@/modules/settings/api/settings-api");
    const payload = await exportLibraryBackup();
    const summary = summarizeLibraryBackupPayload(payload);
    await rememberLibraryBackupOperation({
      kind: "local_export",
      target: "本机下载",
      message: formatLibraryBackupSummary(summary),
      summary: summary as unknown as Record<string, unknown>
    });
    return ok(JSON.stringify(payload, null, 2));
  } catch (error) {
    return fail(`导出内容库失败：${formatError(error)}`);
  }
}

export async function importLibraryAction(backupJson: string): Promise<SettingsFormState> {
  try {
    const { importLibraryBackup } = await import("@/modules/settings/api/settings-api");
    const parsed = JSON.parse(backupJson);
    const summary = summarizeLibraryBackupPayload(parsed);
    if (!summary.valid) {
      return fail(formatLibraryBackupValidationFailure(summary));
    }
    const result = await importLibraryBackup(parsed as LibraryBackupPayload);
    const message = formatLibraryRestoreResult(summary, result);
    await rememberLibraryBackupOperation({
      kind: "local_import",
      target: "本机文件",
      message,
      summary: summary as unknown as Record<string, unknown>,
      result: result as unknown as Record<string, unknown>
    });
    revalidatePath("/library");
    revalidatePath("/settings");
    return ok(`内容库导入完成：${message}`);
  } catch (error) {
    return fail(`导入内容库失败：${formatError(error)}`);
  }
}

const LIBRARY_SYNC_PATH = "/apps/nizigen/library-backup.json";
type CloudProviderType = "baidu" | "google-drive";

function readCloudProviderType(input?: unknown): CloudProviderType {
  return input === "google-drive" ? "google-drive" : "baidu";
}

function cloudProviderLabel(providerType: CloudProviderType) {
  return providerType === "google-drive" ? "Google Drive" : "Baidu Netdisk";
}

export async function pushLibraryCloudBackupAction(providerInput?: CloudProviderType): Promise<SettingsFormState> {
  try {
    const { exportLibraryBackup, uploadCloudText } = await import("@/modules/settings/api/settings-api");
    const providerType = readCloudProviderType(providerInput);
    const payload = await exportLibraryBackup();
    const uploaded = await uploadCloudText(providerType, LIBRARY_SYNC_PATH, JSON.stringify(payload, null, 2));
    const summary = summarizeLibraryBackupPayload(payload);
    const message = formatLibraryBackupSummary(summary);
    await rememberLibraryBackupOperation({
      kind: "cloud_push",
      target: `${cloudProviderLabel(providerType)}:${uploaded.path}`,
      message,
      summary: summary as unknown as Record<string, unknown>
    });
    return ok(`已同步到 ${cloudProviderLabel(providerType)}：${uploaded.path}（${message}）`);
  } catch (error) {
    return fail(`同步到网盘失败：${formatError(error)}`);
  }
}

export async function pullLibraryCloudBackupAction(providerInput?: CloudProviderType): Promise<SettingsFormState> {
  try {
    const { downloadCloudText, importLibraryBackup } = await import("@/modules/settings/api/settings-api");
    const providerType = readCloudProviderType(providerInput);
    const sourceLabel = `${cloudProviderLabel(providerType)} 中的内容库备份文件`;
    const target = `${cloudProviderLabel(providerType)}:${LIBRARY_SYNC_PATH}`;
    let downloaded: { content: string };
    try {
      downloaded = await downloadCloudText(providerType, LIBRARY_SYNC_PATH);
    } catch (error) {
      return failLibraryRestoreAttempt({
        kind: "cloud_pull",
        target,
        state: formatDownloadAccessFailure(error, sourceLabel, "从网盘恢复失败")
      });
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(downloaded.content);
    } catch {
      return failLibraryRestoreAttempt({
        kind: "cloud_pull",
        target,
        state: fail(formatLibraryBackupJsonParseFailure(sourceLabel))
      });
    }
    const summary = summarizeLibraryBackupPayload(parsed);
    if (!summary.valid) {
      return failLibraryRestoreAttempt({
        kind: "cloud_pull",
        target,
        state: fail(formatLibraryBackupValidationFailure(summary, sourceLabel))
      });
    }
    let result: LibraryImportResult;
    try {
      result = await importLibraryBackup(parsed as LibraryBackupPayload);
    } catch (error) {
      return failLibraryRestoreAttempt({
        kind: "cloud_pull",
        target,
        state: fail(`从网盘恢复失败：${formatError(error)}`)
      });
    }
    const restoreMessage = formatLibraryRestoreResult(summary, result);
    const message = `${restoreMessage}（${formatLibraryBackupMetadata(summary)}）`;
    await rememberLibraryBackupOperation({
      kind: "cloud_pull",
      target,
      message,
      summary: summary as unknown as Record<string, unknown>,
      result: result as unknown as Record<string, unknown>
    });
    revalidatePath("/library");
    revalidatePath("/settings");
    return ok(`已从 ${cloudProviderLabel(providerType)} 恢复：${message}`);
  } catch (error) {
    return fail(`从网盘恢复失败：${formatError(error)}`);
  }
}

export async function pushLibraryWebDavBackupAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  try {
    const endpoint = String(formData.get("endpoint") ?? "").trim();
    const username = String(formData.get("username") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const path = String(formData.get("path") ?? "nizigen/library-backup.json").trim();
    if (!endpoint || !username || !password || !path) {
      return fail("WebDAV 信息不完整");
    }
    const { exportLibraryBackup, uploadWebDavText } = await import("@/modules/settings/api/settings-api");
    const payload = await exportLibraryBackup();
    const uploaded = await uploadWebDavText({
      endpoint,
      username,
      password,
      path,
      content: JSON.stringify(payload, null, 2)
    });
    const summary = summarizeLibraryBackupPayload(payload);
    const message = formatLibraryBackupSummary(summary);
    await rememberLibraryBackupOperation({
      kind: "webdav_push",
      target: `WebDAV:${uploaded.path}`,
      message,
      summary: summary as unknown as Record<string, unknown>
    });
    return ok(`已同步到 WebDAV：${uploaded.path}（${message}）`);
  } catch (error) {
    return fail(`WebDAV 同步失败：${formatError(error)}`);
  }
}

export async function pullLibraryWebDavBackupAction(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  try {
    const endpoint = String(formData.get("endpoint") ?? "").trim();
    const username = String(formData.get("username") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const path = String(formData.get("path") ?? "nizigen/library-backup.json").trim();
    if (!endpoint || !username || !password || !path) {
      return fail("WebDAV 信息不完整");
    }
    const { downloadWebDavText, importLibraryBackup } = await import("@/modules/settings/api/settings-api");
    const sourceLabel = "WebDAV 中的内容库备份文件";
    const target = `WebDAV:${path}`;
    let downloaded: { content: string };
    try {
      downloaded = await downloadWebDavText({ endpoint, username, password, path });
    } catch (error) {
      return failLibraryRestoreAttempt({
        kind: "webdav_pull",
        target,
        state: formatDownloadAccessFailure(error, sourceLabel, "WebDAV 恢复失败")
      });
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(downloaded.content);
    } catch {
      return failLibraryRestoreAttempt({
        kind: "webdav_pull",
        target,
        state: fail(formatLibraryBackupJsonParseFailure(sourceLabel))
      });
    }
    const summary = summarizeLibraryBackupPayload(parsed);
    if (!summary.valid) {
      return failLibraryRestoreAttempt({
        kind: "webdav_pull",
        target,
        state: fail(formatLibraryBackupValidationFailure(summary, sourceLabel))
      });
    }
    let result: LibraryImportResult;
    try {
      result = await importLibraryBackup(parsed as LibraryBackupPayload);
    } catch (error) {
      return failLibraryRestoreAttempt({
        kind: "webdav_pull",
        target,
        state: fail(`WebDAV 恢复失败：${formatError(error)}`)
      });
    }
    const restoreMessage = formatLibraryRestoreResult(summary, result);
    const message = `${restoreMessage}（${formatLibraryBackupMetadata(summary)}）`;
    await rememberLibraryBackupOperation({
      kind: "webdav_pull",
      target,
      message,
      summary: summary as unknown as Record<string, unknown>,
      result: result as unknown as Record<string, unknown>
    });
    revalidatePath("/library");
    revalidatePath("/settings");
    return ok(`已从 WebDAV 恢复：${message}`);
  } catch (error) {
    return fail(`WebDAV 恢复失败：${formatError(error)}`);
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

export async function startProviderAuthAction(providerInput?: CloudProviderType): Promise<{ ok: true; data: { providerType?: string; deviceCode?: string; userCode?: string; qrcodeUrl?: string; verificationUrl?: string; authorizationUrl?: string; expiresIn: number } } | { ok: false; message: string }> {
  try {
    const { apiRequest } = await import("@/lib/api/client");
    const providerType = readCloudProviderType(providerInput);
    const data = await apiRequest<{ providerType?: string; deviceCode?: string; userCode?: string; qrcodeUrl?: string; verificationUrl?: string; authorizationUrl?: string; expiresIn: number }>("/api/v1/providers/auth/start", { method: "POST", body: { providerType } });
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

export async function unlinkProviderAction(providerInput?: CloudProviderType): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const { apiRequest } = await import("@/lib/api/client");
    const providerType = readCloudProviderType(providerInput);
    await apiRequest(`/api/v1/providers/accounts/${providerType}`, { method: "DELETE" });
    return { ok: true };
  } catch (e) {
    return { ok: false, message: String(e) };
  }
}

export async function testProviderConnectionAction(providerInput?: CloudProviderType): Promise<{ ok: true; data: { connected: boolean; userName: string | null } } | { ok: false; message: string }> {
  try {
    const { apiRequest } = await import("@/lib/api/client");
    const providerType = readCloudProviderType(providerInput);
    const data = await apiRequest<{ connected: boolean; userName: string | null }>(`/api/v1/providers/accounts/${providerType}/test`, { method: "POST" });
    return { ok: true, data };
  } catch (e) {
    return { ok: false, message: String(e) };
  }
}
