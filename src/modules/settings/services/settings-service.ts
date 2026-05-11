import { ModuleType } from "@/domain/entities/common";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { fetchHealthMetrics, fetchHealthStatus, fetchSettingsPayload, patchSettingsSection, type HealthMetricsApi, type HealthStatusApi } from "@/modules/settings/api/settings-api";
import { getLocalStoreSnapshot, getLocalValue, removeLocalValue, setLocalValue } from "@/storage/local/local-store";

export type SettingsCategory =
  | "general"
  | "appearance"
  | "notifications"
  | "data-backup"
  | "discover-sources"
  | "account-security"
  | "cloud-storage";

type DiscoverModule = Extract<ModuleType, "anime" | "comic" | "novel" | "game" | "goods">;
type CloudNormalProvider = "quark" | "baidu";
type BackupSchemaVersion = 1;

export const SETTINGS_DISCOVER_SOURCES_KEY = "settings.discover.sources";
export const SETTINGS_CLOUD_STORAGE_KEY = "settings.cloud.storage";
const SETTINGS_BACKUP_SCHEMA_VERSION: BackupSchemaVersion = 1;

const DEFAULT_DISCOVER_SOURCES: Record<DiscoverModule, string[]> = {
  anime: ["bangumi", "anilist"],
  comic: ["bangumi", "anilist"],
  novel: ["bangumi", "vndb"],
  game: ["steam", "igdb"],
  goods: ["bangumi", "image_search"]
};

type ModuleSourceConfig = {
  priority: string[];
  enabled: Record<string, boolean>;
};

export type DiscoverSourceSettings = Record<DiscoverModule, ModuleSourceConfig>;

export type CloudStorageConfig = {
  normalProviders: CloudNormalProvider[];
  nsfwProvider?: string;
  defaultNormalTarget?: CloudNormalProvider;
  defaultNsfwTarget?: string;
  classificationPolicy: "normal_default_manual_nsfw";
};

type SettingsBackupPayload = {
  schemaVersion: BackupSchemaVersion;
  exportedAt: string;
  data: {
    discoverSources: DiscoverSourceSettings;
    cloudStorage: CloudStorageConfig;
  };
};

export type BackupImportSummary = {
  schemaVersion: number;
  created: number;
  updated: number;
  skipped: number;
};

export type SettingsVm = {
  categories: Array<{ key: SettingsCategory; label: string; summary: string }>;
  discoverSourcePriority: Record<"anime" | "comic" | "novel" | "game" | "goods", string[]>;
  cloudStorage: CloudStorageConfig;
  general: Record<string, unknown>;
  appearance: Record<string, unknown>;
  notifications: Record<string, unknown>;
};

export type SettingsHealthVm = {
  status: string;
  timestamp: string;
};

export type SettingsMetricsVm = {
  counters: Record<string, number>;
  alerts: Record<string, boolean>;
};

export type SettingsPageVm = {
  vm: SettingsVm;
  health: SettingsHealthVm | null;
  metrics: SettingsMetricsVm | null;
};

function buildDefaultDiscoverSourceSettings(): DiscoverSourceSettings {
  return {
    anime: { priority: [...DEFAULT_DISCOVER_SOURCES.anime], enabled: { bangumi: true, anilist: true } },
    comic: { priority: [...DEFAULT_DISCOVER_SOURCES.comic], enabled: { bangumi: true, anilist: true } },
    novel: { priority: [...DEFAULT_DISCOVER_SOURCES.novel], enabled: { bangumi: true, vndb: true } },
    game: { priority: [...DEFAULT_DISCOVER_SOURCES.game], enabled: { steam: true, igdb: true } },
    goods: { priority: [...DEFAULT_DISCOVER_SOURCES.goods], enabled: { bangumi: true, image_search: true } }
  };
}

function defaultCloudStorageConfig(): CloudStorageConfig {
  return {
    normalProviders: ["quark", "baidu"],
    nsfwProvider: "nsfw-dedicated",
    defaultNormalTarget: "quark",
    defaultNsfwTarget: "nsfw-dedicated",
    classificationPolicy: "normal_default_manual_nsfw"
  };
}

function uniq<T extends string>(items: T[]): T[] {
  return Array.from(new Set(items));
}

function normalizePriority(module: DiscoverModule, requested: string[]): string[] {
  const defaults = DEFAULT_DISCOVER_SOURCES[module];
  const kept = requested.filter((source) => defaults.includes(source));
  const merged = [...kept, ...defaults.filter((source) => !kept.includes(source))];
  return uniq(merged);
}

export function getDiscoverSourceSettings(): DiscoverSourceSettings {
  return getLocalValue<DiscoverSourceSettings>(SETTINGS_DISCOVER_SOURCES_KEY, buildDefaultDiscoverSourceSettings());
}

export function updateDiscoverSourcePriority(module: DiscoverModule, requested: string[]): void {
  const current = getDiscoverSourceSettings();
  const nextPriority = normalizePriority(module, requested);
  const next: DiscoverSourceSettings = {
    ...current,
    [module]: {
      priority: nextPriority,
      enabled: {
        ...current[module].enabled,
        ...Object.fromEntries(nextPriority.map((source) => [source, current[module].enabled[source] ?? true]))
      }
    }
  };
  setLocalValue(SETTINGS_DISCOVER_SOURCES_KEY, next);
}

export function setDiscoverSourceEnabled(module: DiscoverModule, source: string, enabled: boolean): void {
  const current = getDiscoverSourceSettings();
  const validSources = DEFAULT_DISCOVER_SOURCES[module];
  if (!validSources.includes(source)) {
    return;
  }
  const next: DiscoverSourceSettings = {
    ...current,
    [module]: {
      ...current[module],
      enabled: {
        ...current[module].enabled,
        [source]: enabled
      }
    }
  };
  setLocalValue(SETTINGS_DISCOVER_SOURCES_KEY, next);
}

export function getDiscoverAvailableSources(module: DiscoverModule): string[] {
  const settings = getDiscoverSourceSettings()[module];
  const enabled = settings.priority.filter((source) => settings.enabled[source]);
  return enabled.length > 0 ? enabled : [...DEFAULT_DISCOVER_SOURCES[module]];
}

export function getDiscoverPreferredSource(module: DiscoverModule, requested?: string): string {
  const available = getDiscoverAvailableSources(module);
  if (requested && available.includes(requested)) {
    return requested;
  }
  return available[0];
}

export function getCloudStorageConfig(): CloudStorageConfig {
  return getLocalValue<CloudStorageConfig>(SETTINGS_CLOUD_STORAGE_KEY, defaultCloudStorageConfig());
}

export function setCloudStorageConfig(config: CloudStorageConfig): void {
  const normalizedNormal = uniq(config.normalProviders.filter((provider): provider is CloudNormalProvider => provider === "quark" || provider === "baidu"));
  const defaultNormalTarget =
    config.defaultNormalTarget && normalizedNormal.includes(config.defaultNormalTarget) ? config.defaultNormalTarget : normalizedNormal[0];
  const defaultNsfwTarget = config.nsfwProvider ? config.defaultNsfwTarget ?? config.nsfwProvider : undefined;
  const next: CloudStorageConfig = {
    normalProviders: normalizedNormal.length > 0 ? normalizedNormal : ["quark"],
    nsfwProvider: config.nsfwProvider,
    defaultNormalTarget,
    defaultNsfwTarget,
    classificationPolicy: "normal_default_manual_nsfw"
  };
  setLocalValue(SETTINGS_CLOUD_STORAGE_KEY, next);
}

export function setCloudNsfwProvider(provider?: string): void {
  const current = getCloudStorageConfig();
  setCloudStorageConfig({
    ...current,
    nsfwProvider: provider,
    defaultNsfwTarget: provider ? provider : undefined
  });
}

export function resolveCloudProviderByLane(lane: "normal" | "nsfw"): string | null {
  const config = getCloudStorageConfig();
  if (lane === "nsfw") {
    return config.defaultNsfwTarget ?? config.nsfwProvider ?? null;
  }
  return config.defaultNormalTarget ?? config.normalProviders[0] ?? null;
}

export function exportSettingsBackupJson(): string {
  const payload: SettingsBackupPayload = {
    schemaVersion: SETTINGS_BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      discoverSources: getDiscoverSourceSettings(),
      cloudStorage: getCloudStorageConfig()
    }
  };
  return JSON.stringify(payload, null, 2);
}

export function importSettingsBackupJson(raw: string): BackupImportSummary {
  const parsed = JSON.parse(raw) as Partial<SettingsBackupPayload>;
  if (parsed.schemaVersion !== SETTINGS_BACKUP_SCHEMA_VERSION) {
    throw new Error("UNSUPPORTED_BACKUP_SCHEMA_VERSION");
  }
  if (!parsed.data?.discoverSources || !parsed.data?.cloudStorage) {
    throw new Error("INVALID_BACKUP_PAYLOAD");
  }

  const snapshot = getLocalStoreSnapshot();
  let created = 0;
  let updated = 0;

  if (snapshot[SETTINGS_DISCOVER_SOURCES_KEY] === undefined) {
    created += 1;
  } else {
    updated += 1;
  }
  setLocalValue(SETTINGS_DISCOVER_SOURCES_KEY, parsed.data.discoverSources);

  if (snapshot[SETTINGS_CLOUD_STORAGE_KEY] === undefined) {
    created += 1;
  } else {
    updated += 1;
  }
  setCloudStorageConfig(parsed.data.cloudStorage);

  return {
    schemaVersion: parsed.schemaVersion,
    created,
    updated,
    skipped: 0
  };
}

export function clearSettingsCache(): void {
  removeLocalValue(SETTINGS_DISCOVER_SOURCES_KEY);
  removeLocalValue(SETTINGS_CLOUD_STORAGE_KEY);
}

export function getSettingsVm(): SettingsVm {
  const discoverSources = getDiscoverSourceSettings();
  const discoverSourcePriority: Record<DiscoverModule, string[]> = {
    anime: [...discoverSources.anime.priority],
    comic: [...discoverSources.comic.priority],
    novel: [...discoverSources.novel.priority],
    game: [...discoverSources.game.priority],
    goods: [...discoverSources.goods.priority]
  };

  return {
    categories: [
      { key: "general", label: "General", summary: "通用偏好与基础行为" },
      { key: "appearance", label: "Appearance", summary: "外观与布局密度" },
      { key: "notifications", label: "Notifications", summary: "站内通知与免打扰" },
      { key: "data-backup", label: "Data & Backup", summary: "导入导出与缓存清理" },
      { key: "discover-sources", label: "Discover Sources", summary: "来源优先级与可用性" },
      { key: "account-security", label: "Account & Security", summary: "会话与设备管理" },
      { key: "cloud-storage", label: "Cloud Storage", summary: "普通/NSFW 存储车道" }
    ],
    discoverSourcePriority,
    cloudStorage: getCloudStorageConfig(),
    general: {},
    appearance: {},
    notifications: {}
  };
}

function mapHealthVm(raw: HealthStatusApi): SettingsHealthVm {
  return {
    status: raw.status,
    timestamp: raw.timestamp
  };
}

function mapMetricsVm(raw: HealthMetricsApi): SettingsMetricsVm {
  return {
    counters: raw.counters ?? {},
    alerts: raw.alerts ?? {}
  };
}

function normalizeRemoteDiscoverSources(raw: unknown): DiscoverSourceSettings | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const defaults = buildDefaultDiscoverSourceSettings();
  const modules: DiscoverModule[] = ["anime", "comic", "novel", "game", "goods"];
  const typed = raw as Record<string, unknown>;

  const next: DiscoverSourceSettings = {
    anime: { ...defaults.anime },
    comic: { ...defaults.comic },
    novel: { ...defaults.novel },
    game: { ...defaults.game },
    goods: { ...defaults.goods }
  };

  for (const module of modules) {
    const modulePayload = typed[module];
    if (!modulePayload || typeof modulePayload !== "object") {
      continue;
    }
    const source = modulePayload as Record<string, unknown>;
    const requestedPriority = Array.isArray(source.priority) ? source.priority.filter((item): item is string => typeof item === "string") : [];
    const enabledRaw = source.enabled && typeof source.enabled === "object" ? (source.enabled as Record<string, unknown>) : {};
    const normalizedPriority = normalizePriority(module, requestedPriority);

    next[module] = {
      priority: normalizedPriority,
      enabled: Object.fromEntries(
        normalizedPriority.map((entry) => [entry, enabledRaw[entry] === undefined ? true : Boolean(enabledRaw[entry])])
      )
    };
  }

  return next;
}

function normalizeRemoteCloudStorage(raw: unknown): CloudStorageConfig | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const payload = raw as Record<string, unknown>;
  const normalProvidersRaw = Array.isArray(payload.normalProviders) ? payload.normalProviders : [];
  const normalProviders = normalProvidersRaw.filter((provider): provider is CloudNormalProvider => provider === "quark" || provider === "baidu");
  const nsfwProvider = typeof payload.nsfwProvider === "string" ? payload.nsfwProvider : undefined;

  return {
    normalProviders: normalProviders.length > 0 ? normalProviders : ["quark"],
    nsfwProvider,
    defaultNormalTarget:
      payload.defaultNormalTarget === "quark" || payload.defaultNormalTarget === "baidu"
        ? payload.defaultNormalTarget
        : normalProviders[0] ?? "quark",
    defaultNsfwTarget: typeof payload.defaultNsfwTarget === "string" ? payload.defaultNsfwTarget : nsfwProvider,
    classificationPolicy: "normal_default_manual_nsfw"
  };
}

export async function getSettingsPageVm(): Promise<SettingsPageVm> {
  const localVm = getSettingsVm();
  if (!shouldUseBackendMainPath()) {
    return { vm: localVm, health: null, metrics: null };
  }

  try {
    const [settingsResult, healthResult, metricsResult] = await Promise.allSettled([
      fetchSettingsPayload(),
      fetchHealthStatus(),
      fetchHealthMetrics()
    ]);

    const remoteSettings = settingsResult.status === "fulfilled" ? settingsResult.value : null;
    const remoteDiscover = normalizeRemoteDiscoverSources(remoteSettings?.discoverSources);
    const remoteCloud = normalizeRemoteCloudStorage(remoteSettings?.cloudStorage);

    const vm: SettingsVm = {
      ...localVm,
      discoverSourcePriority: remoteDiscover
        ? {
            anime: [...remoteDiscover.anime.priority],
            comic: [...remoteDiscover.comic.priority],
            novel: [...remoteDiscover.novel.priority],
            game: [...remoteDiscover.game.priority],
            goods: [...remoteDiscover.goods.priority]
          }
        : localVm.discoverSourcePriority,
      cloudStorage: remoteCloud ?? localVm.cloudStorage,
      general: (remoteSettings?.general ?? {}) as Record<string, unknown>,
      appearance: (remoteSettings?.appearance ?? {}) as Record<string, unknown>,
      notifications: (remoteSettings?.notifications ?? {}) as Record<string, unknown>
    };

    return {
      vm,
      health: healthResult.status === "fulfilled" ? mapHealthVm(healthResult.value) : null,
      metrics: metricsResult.status === "fulfilled" ? mapMetricsVm(metricsResult.value) : null
    };
  } catch {
    return { vm: localVm, health: null, metrics: null };
  }
}

function formatSettingsWriteError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return `保存失败: ${error.code ?? error.message}`;
  }
  return "保存失败: UNKNOWN_ERROR";
}

async function patchSettingsSectionIfNeeded(
  section: "discoverSources" | "cloudStorage",
  payload: Record<string, unknown>
): Promise<void> {
  if (!shouldUseBackendMainPath()) {
    return;
  }

  await patchSettingsSection({
    section,
    payload
  });
}

export async function migrateLocalToRemote(): Promise<void> {
  if (!shouldUseBackendMainPath()) return;
  try {
    const localDiscover = getDiscoverSourceSettings();
    const localCloud = getCloudStorageConfig();
    await patchSettingsSection({ section: "discoverSources", payload: localDiscover as Record<string, unknown> });
    await patchSettingsSection({ section: "cloudStorage", payload: localCloud as unknown as Record<string, unknown> });
  } catch {
    // Migration failed — retry on next load
  }
}

export async function runSettingsWriteAction(
  action?: string,
  module?: DiscoverModule,
  source?: string,
  provider?: string
): Promise<string | null> {
  if (!action) {
    return null;
  }

  try {
    if (action === "disable-source" && module && source) {
      setDiscoverSourceEnabled(module, source, false);
      await patchSettingsSectionIfNeeded("discoverSources", getDiscoverSourceSettings() as Record<string, unknown>);
      return `已禁用来源: ${module}/${source}`;
    }
    if (action === "enable-source" && module && source) {
      setDiscoverSourceEnabled(module, source, true);
      await patchSettingsSectionIfNeeded("discoverSources", getDiscoverSourceSettings() as Record<string, unknown>);
      return `已启用来源: ${module}/${source}`;
    }
    if (action === "prefer-source" && module && source) {
      const current = getDiscoverSourceSettings()[module].priority;
      updateDiscoverSourcePriority(module, [source, ...current.filter((entry) => entry !== source)]);
      await patchSettingsSectionIfNeeded("discoverSources", getDiscoverSourceSettings() as Record<string, unknown>);
      return `已调整优先级: ${module}/${source} 置顶`;
    }
    if (action === "backup-clear-cache") {
      clearSettingsCache();
      return "已清理 settings 本地缓存";
    }
    if (action === "backup-import-demo") {
      const exported = exportSettingsBackupJson();
      const summary = importSettingsBackupJson(exported);
      await patchSettingsSectionIfNeeded("discoverSources", getDiscoverSourceSettings() as Record<string, unknown>);
      await patchSettingsSectionIfNeeded("cloudStorage", getCloudStorageConfig() as unknown as Record<string, unknown>);
      return `导入完成：created=${summary.created} updated=${summary.updated} skipped=${summary.skipped}`;
    }
    if (action === "set-nsfw-provider") {
      setCloudNsfwProvider(provider);
      await patchSettingsSectionIfNeeded("cloudStorage", getCloudStorageConfig() as unknown as Record<string, unknown>);
      return provider ? `已绑定 NSFW provider: ${provider}` : "已解绑 NSFW provider";
    }
  } catch (error) {
    return formatSettingsWriteError(error);
  }

  return null;
}
