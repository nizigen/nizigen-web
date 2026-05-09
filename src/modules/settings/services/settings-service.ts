import { ModuleType } from "@/domain/entities/common";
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
  novel: ["bangumi"],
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
};

function buildDefaultDiscoverSourceSettings(): DiscoverSourceSettings {
  return {
    anime: { priority: [...DEFAULT_DISCOVER_SOURCES.anime], enabled: { bangumi: true, anilist: true } },
    comic: { priority: [...DEFAULT_DISCOVER_SOURCES.comic], enabled: { bangumi: true, anilist: true } },
    novel: { priority: [...DEFAULT_DISCOVER_SOURCES.novel], enabled: { bangumi: true } },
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
    cloudStorage: getCloudStorageConfig()
  };
}
