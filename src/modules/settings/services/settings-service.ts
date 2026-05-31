import { ModuleType } from "@/domain/entities/common";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { fetchHealthMetrics, fetchHealthStatus, fetchSettingsPayload, patchSettingsSection, type HealthMetricsApi, type HealthStatusApi } from "@/modules/settings/api/settings-api";
import { ANIME_DISCOVER_SOURCE_IDS, ANIME_SOURCE_CATALOG } from "@/modules/discover/core/anime-source-catalog";
import { COMIC_DISCOVER_SOURCE_IDS, COMIC_SOURCE_CATALOG } from "@/modules/discover/core/comic-source-catalog";
import { NOVEL_DISCOVER_SOURCE_IDS, NOVEL_SOURCE_CATALOG } from "@/modules/discover/core/novel-source-catalog";
import { fetchCalendarWeekGrid } from "@/modules/calendar/api/calendar-api";
import type { WeekGridUpdateNotification } from "@/modules/calendar/types/week-grid";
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
  anime: ANIME_DISCOVER_SOURCE_IDS,
  comic: COMIC_DISCOVER_SOURCE_IDS,
  novel: NOVEL_DISCOVER_SOURCE_IDS,
  game: ["steam", "igdb"],
  goods: ["bangumi", "image_search"]
};

type ModuleSourceConfig = {
  priority: string[];
  enabled: Record<string, boolean>;
  sourceConfigs?: Record<string, DiscoverSourceConfig>;
  accounts?: Record<string, DiscoverSourceAccount>;
};

export type DiscoverSourceSettings = Record<DiscoverModule, ModuleSourceConfig>;

export type DiscoverSourceConfig = {
  baseUrl?: string;
  mirrorUrl?: string;
  userAgent?: string;
  enableNsfw?: boolean;
  importedFrom?: "venera" | "manual";
  uploadedAt?: string;
  rawConfig?: Record<string, unknown>;
};

export type DiscoverSourceAccount = {
  loginMode: "none" | "account-password" | "webview" | "cookies";
  username?: string;
  baseUrl?: string;
  secretLabel?: string;
  secretSet: boolean;
  status?: "logged-in" | "logged-out";
  displayName?: string;
  lastVerifiedAt?: string;
  updatedAt?: string;
};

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
  dataBackup: SettingsDataBackupVm;
  updateNotifications: SettingsUpdateNotificationsVm;
};

export type SettingsDataBackupVm = Record<string, unknown> & {
  lastLibraryBackupOperation?: {
    kind: string;
    target: string;
    completedAt: string;
    message: string;
  };
  lastLibraryBackupAttempt?: {
    kind: string;
    target: string;
    completedAt: string;
    message: string;
  };
};

export type SettingsUpdateNotificationsVm = {
  total: number;
  unread: number;
  items: WeekGridUpdateNotification[];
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
  const animeEnabled = Object.fromEntries(ANIME_SOURCE_CATALOG.map((source) => [source.source, source.enabledByDefault]));
  const comicEnabled = Object.fromEntries(COMIC_SOURCE_CATALOG.map((source) => [source.source, source.enabledByDefault]));
  const novelEnabled = Object.fromEntries(NOVEL_SOURCE_CATALOG.map((source) => [source.source, source.enabledByDefault]));
  return {
    anime: {
      priority: [...DEFAULT_DISCOVER_SOURCES.anime],
      enabled: animeEnabled,
      sourceConfigs: Object.fromEntries(
        ANIME_SOURCE_CATALOG.filter((source) => source.upstream !== "native").map((source) => [
          source.source,
          {
            importedFrom: "manual",
            rawConfig: {
              upstream: source.upstream,
              key: source.upstreamKey,
              homepage: source.homepage,
              capability: source.capability,
              requiresLogin: source.requiresLogin ?? false,
              settings: source.settingsKeys ?? [],
              features: source.features ?? {}
            }
          }
        ])
      ),
      accounts: Object.fromEntries(
        ANIME_SOURCE_CATALOG.map((source) => [
          source.source,
          {
            loginMode: "none",
            secretSet: false
          }
        ])
      )
    },
    comic: {
      priority: [...DEFAULT_DISCOVER_SOURCES.comic],
      enabled: comicEnabled,
      sourceConfigs: Object.fromEntries(
        COMIC_SOURCE_CATALOG.filter((source) => source.veneraKey).map((source) => [
          source.source,
          {
            importedFrom: "venera",
            rawConfig: {
              key: source.veneraKey,
              version: source.veneraVersion,
              requiresLogin: source.requiresLogin ?? false,
              supportsFilters: source.supportsFilters ?? false,
              account: {
                login: source.accountModes?.includes("account-password") ?? false,
                loginWithWebview: source.accountModes?.includes("webview") ?? false,
                loginWithCookies: {
                  fields: source.accountModes?.includes("cookies") ? (source.cookieFields ?? ["cookie"]) : [],
                  validate: false
                }
              },
              settings: source.settingsKeys ?? [],
              features: source.features ?? {}
            }
          }
        ])
      ),
      accounts: Object.fromEntries(
        COMIC_SOURCE_CATALOG.map((source) => [
          source.source,
          {
            loginMode: "none",
            secretSet: false
          }
        ])
      )
    },
    novel: {
      priority: [...DEFAULT_DISCOVER_SOURCES.novel],
      enabled: novelEnabled,
      sourceConfigs: Object.fromEntries(
        NOVEL_SOURCE_CATALOG.filter((source) => source.upstream !== "native").map((source) => [
          source.source,
          {
            importedFrom: "manual",
            rawConfig: {
              upstream: source.upstream,
              key: source.upstreamKey,
              homepage: source.homepage,
              capability: source.capability,
              requiresLogin: source.requiresLogin ?? false,
              settings: source.settingsKeys ?? [],
              features: source.features ?? {}
            }
          }
        ])
      ),
      accounts: Object.fromEntries(
        NOVEL_SOURCE_CATALOG.map((source) => [
          source.source,
          {
            loginMode: "none",
            secretSet: false
          }
        ])
      )
    },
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

export function areInAppNotificationsEnabled(notifications?: Record<string, unknown> | null): boolean {
  return notifications?.inAppEnabled !== false;
}

export async function getInAppNotificationsEnabled(): Promise<boolean> {
  if (!shouldUseBackendMainPath()) {
    return true;
  }

  try {
    const settings = await fetchSettingsPayload();
    return areInAppNotificationsEnabled((settings.notifications ?? {}) as Record<string, unknown>);
  } catch {
    return true;
  }
}

function emptyUpdateNotifications(): SettingsUpdateNotificationsVm {
  return { total: 0, unread: 0, items: [] };
}

function mergeUpdateNotifications(responses: Array<WeekGridUpdateNotification[]>): SettingsUpdateNotificationsVm {
  const seen = new Set<string>();
  const items = responses
    .flat()
    .filter((item) => {
      const dedupeKey = [
        item.module,
        item.occurDate,
        item.title.trim().toLowerCase(),
        item.episodeLabel ?? item.message.trim().toLowerCase()
      ].join("|");
      if (seen.has(dedupeKey)) {
        return false;
      }
      seen.add(dedupeKey);
      return true;
    })
    .sort((a, b) => Number(Boolean(b.coverUrl)) - Number(Boolean(a.coverUrl)) || b.occurAt.localeCompare(a.occurAt));

  return {
    total: items.length,
    unread: items.filter((item) => !item.read).length,
    items
  };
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
      { key: "general", label: "通用", summary: "语言与基础使用习惯" },
      { key: "appearance", label: "外观", summary: "主题与布局密度" },
      { key: "notifications", label: "通知", summary: "站内通知与免打扰" },
      { key: "data-backup", label: "备份与导入", summary: "导入导出与缓存清理" },
      { key: "discover-sources", label: "发现来源", summary: "来源优先级与可用性" },
      { key: "account-security", label: "账号与安全", summary: "会话与设备管理" },
      { key: "cloud-storage", label: "云存储", summary: "普通/NSFW 存储车道" }
    ],
    discoverSourcePriority,
    cloudStorage: getCloudStorageConfig(),
    general: {},
    appearance: {},
    notifications: {},
    dataBackup: {},
    updateNotifications: emptyUpdateNotifications()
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
        normalizedPriority.map((entry) => [entry, enabledRaw[entry] === undefined ? defaults[module].enabled[entry] ?? true : Boolean(enabledRaw[entry])])
      ),
      sourceConfigs:
        source.sourceConfigs && typeof source.sourceConfigs === "object"
          ? {
              ...(defaults[module].sourceConfigs ?? {}),
              ...(source.sourceConfigs as Record<string, DiscoverSourceConfig>)
            }
          : defaults[module].sourceConfigs,
      accounts:
        source.accounts && typeof source.accounts === "object"
          ? {
              ...(defaults[module].accounts ?? {}),
              ...(source.accounts as Record<string, DiscoverSourceAccount>)
            }
          : defaults[module].accounts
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
    const [settingsResult, healthResult, metricsResult, animeCalendarResult, comicCalendarResult] = await Promise.allSettled([
      fetchSettingsPayload(),
      fetchHealthStatus(),
      fetchHealthMetrics(),
      fetchCalendarWeekGrid("anime"),
      fetchCalendarWeekGrid("comic")
    ]);

    const remoteSettings = settingsResult.status === "fulfilled" ? settingsResult.value : null;
    const remoteDiscover = normalizeRemoteDiscoverSources(remoteSettings?.discoverSources);
    const remoteCloud = normalizeRemoteCloudStorage(remoteSettings?.cloudStorage);
    const updateNotifications = mergeUpdateNotifications([
      animeCalendarResult.status === "fulfilled" ? animeCalendarResult.value.data.notifications.items : [],
      comicCalendarResult.status === "fulfilled" ? comicCalendarResult.value.data.notifications.items : []
    ]);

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
      notifications: (remoteSettings?.notifications ?? {}) as Record<string, unknown>,
      dataBackup: (remoteSettings?.dataBackup ?? {}) as SettingsDataBackupVm,
      updateNotifications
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

export async function getDiscoverSourceSettingsVm(): Promise<DiscoverSourceSettings> {
  if (!shouldUseBackendMainPath()) {
    return getDiscoverSourceSettings();
  }

  try {
    const remoteSettings = await fetchSettingsPayload();
    return normalizeRemoteDiscoverSources(remoteSettings?.discoverSources) ?? getDiscoverSourceSettings();
  } catch {
    return getDiscoverSourceSettings();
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
