import { apiRequest } from "@/lib/api/client";

export type SettingsApiPayload = {
  general?: Record<string, unknown>;
  appearance?: Record<string, unknown>;
  notifications?: Record<string, unknown>;
  dataBackup?: Record<string, unknown>;
  discoverSources?: Record<string, unknown>;
  accountSecurity?: Record<string, unknown>;
  cloudStorage?: Record<string, unknown>;
};

export type HealthStatusApi = {
  status: string;
  timestamp: string;
};

export type HealthMetricsApi = {
  counters: Record<string, number>;
  ratios: Record<string, number>;
  thresholds: Record<string, number>;
  alerts: Record<string, boolean>;
};

export async function fetchSettingsPayload(): Promise<SettingsApiPayload> {
  return apiRequest<SettingsApiPayload>("/api/v1/settings");
}

export async function fetchHealthStatus(): Promise<HealthStatusApi> {
  return apiRequest<HealthStatusApi>("/api/v1/health", {
    headers: {}
  });
}

export async function fetchHealthMetrics(): Promise<HealthMetricsApi> {
  return apiRequest<HealthMetricsApi>("/api/v1/health/metrics", {
    headers: {}
  });
}

export type SettingsPatchSectionPayload = {
  section: "general" | "appearance" | "notifications" | "dataBackup" | "discoverSources" | "accountSecurity" | "cloudStorage";
  payload: Record<string, unknown>;
};

export async function patchSettingsSection(payload: SettingsPatchSectionPayload): Promise<SettingsApiPayload> {
  return apiRequest<SettingsApiPayload>("/api/v1/settings", {
    method: "PATCH",
    body: payload
  });
}

export type ComicSourceLoginPayload = {
  source: string;
  loginMode: "none" | "account-password" | "webview" | "cookies";
  username?: string;
  secret?: string;
  baseUrl?: string;
};

export type ComicSourceLoginResult = {
  source: string;
  status: "logged-in";
  displayName?: string;
  lastVerifiedAt: string;
};

export async function loginComicSource(payload: ComicSourceLoginPayload): Promise<ComicSourceLoginResult> {
  return apiRequest<ComicSourceLoginResult>("/api/v1/settings/comic-sources/login", {
    method: "POST",
    body: payload
  });
}

export type ComicSourceSessionCheckResult = {
  checked: number;
  skipped: number;
  updatedAt: string;
};

export async function checkComicSourceSessions(): Promise<ComicSourceSessionCheckResult> {
  return apiRequest<ComicSourceSessionCheckResult>("/api/v1/settings/comic-sources/session-check", {
    method: "POST"
  });
}

export type LibraryBackupPayload = {
  schemaVersion: 1;
  exportedAt: string;
  data: {
    items: Array<Record<string, unknown>>;
    progressRecords: Array<Record<string, unknown>>;
    ratings: Array<Record<string, unknown>>;
    moments: Array<Record<string, unknown>>;
    albumAssets?: Array<Record<string, unknown>>;
    albumFolders?: Array<Record<string, unknown>>;
    albumReferences?: Array<Record<string, unknown>>;
  };
};

export type LibraryImportResult = {
  importedAt: string;
  itemCount: number;
  progressCount: number;
  ratingCount: number;
  momentCount: number;
  skippedItemCount?: number;
  skippedProgressCount?: number;
  skippedRatingCount?: number;
  skippedMomentCount?: number;
  albumAssetCount?: number;
  albumFolderCount?: number;
  albumReferenceCount?: number;
  skippedAlbumAssetCount?: number;
  skippedAlbumFolderCount?: number;
  skippedAlbumReferenceCount?: number;
};

export async function exportLibraryBackup(): Promise<LibraryBackupPayload> {
  return apiRequest<LibraryBackupPayload>("/api/v1/library/backup/export");
}

export async function importLibraryBackup(payload: LibraryBackupPayload): Promise<LibraryImportResult> {
  return apiRequest<LibraryImportResult>("/api/v1/library/backup/import", {
    method: "POST",
    body: payload
  });
}

export type CloudTextUploadResult = {
  path: string;
  size: number;
  fsId: unknown;
  md5: string;
};

export type CloudProviderType = "baidu" | "google-drive";

export async function uploadCloudText(providerType: CloudProviderType, path: string, content: string): Promise<CloudTextUploadResult> {
  return apiRequest<CloudTextUploadResult>(`/api/v1/providers/accounts/${providerType}/files/upload-text`, {
    method: "POST",
    body: { path, content }
  });
}

export async function downloadCloudText(providerType: CloudProviderType, path: string): Promise<{ content: string }> {
  return apiRequest<{ content: string }>(`/api/v1/providers/accounts/${providerType}/files/download-text`, {
    method: "POST",
    body: { path }
  });
}

export type WebDavSyncPayload = {
  endpoint: string;
  username: string;
  password: string;
  path: string;
};

export async function uploadWebDavText(payload: WebDavSyncPayload & { content: string }): Promise<{ path: string; size: number; status: number }> {
  return apiRequest<{ path: string; size: number; status: number }>("/api/v1/providers/webdav/upload-text", {
    method: "POST",
    body: payload
  });
}

export async function downloadWebDavText(payload: WebDavSyncPayload): Promise<{ content: string }> {
  return apiRequest<{ content: string }>("/api/v1/providers/webdav/download-text", {
    method: "POST",
    body: payload
  });
}
