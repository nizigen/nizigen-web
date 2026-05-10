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
  return apiRequest<SettingsApiPayload>("/api/v1/settings/section", {
    method: "PATCH",
    body: payload
  });
}
