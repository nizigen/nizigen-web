import { apiRequest } from "@/lib/api/client";

export type ProviderAccount = {
  id: string;
  providerType: string;
  providerLabel: string;
  userName: string | null;
  avatarUrl: string | null;
  storageUsed: number | null;
  storageCapacity: number | null;
  isActive: boolean;
  boundAt: string;
  lastUsedAt: string | null;
  tokenExpired: boolean;
};

export type StartAuthResult = {
  providerType?: string;
  deviceCode?: string;
  userCode?: string;
  verificationUrl?: string;
  qrcodeUrl?: string;
  authorizationUrl?: string;
  expiresIn: number;
};

export type PollTokenResult = {
  status: "pending" | "slow_down" | "expired" | "error" | "success";
  message?: string;
  account?: ProviderAccount;
};

export async function fetchAccounts(): Promise<ProviderAccount[]> {
  const res = await apiRequest<ProviderAccount[]>("/api/v1/providers/accounts");
  return res;
}

export type CloudProviderType = "baidu" | "google-drive";

export async function startAuthFlow(providerType: CloudProviderType = "baidu"): Promise<StartAuthResult> {
  const res = await apiRequest<StartAuthResult>("/api/v1/providers/auth/start", {
    method: "POST",
    body: { providerType }
  });
  return res;
}

export async function pollToken(deviceCode: string, providerType: CloudProviderType = "baidu"): Promise<PollTokenResult> {
  const res = await apiRequest<PollTokenResult>("/api/v1/providers/auth/poll", {
    method: "POST",
    body: { providerType, deviceCode }
  });
  return res;
}

export async function unlinkAccount(providerType: CloudProviderType = "baidu"): Promise<{ unlinked: boolean }> {
  const res = await apiRequest<{ unlinked: boolean }>(`/api/v1/providers/accounts/${providerType}`, {
    method: "DELETE"
  });
  return res;
}

export async function testConnection(providerType: CloudProviderType = "baidu"): Promise<{ connected: boolean; userName: string | null }> {
  return apiRequest<{ connected: boolean; userName: string | null }>(`/api/v1/providers/accounts/${providerType}/test`, {
    method: "POST"
  });
}
