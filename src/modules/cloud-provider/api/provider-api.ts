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
  deviceCode: string;
  userCode: string;
  verificationUrl: string;
  qrcodeUrl: string;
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

export async function startAuthFlow(): Promise<StartAuthResult> {
  const res = await apiRequest<StartAuthResult>("/api/v1/providers/auth/start", {
    method: "POST",
    body: { providerType: "baidu" }
  });
  return res;
}

export async function pollToken(deviceCode: string): Promise<PollTokenResult> {
  const res = await apiRequest<PollTokenResult>("/api/v1/providers/auth/poll", {
    method: "POST",
    body: { providerType: "baidu", deviceCode }
  });
  return res;
}

export async function unlinkAccount(): Promise<{ unlinked: boolean }> {
  const res = await apiRequest<{ unlinked: boolean }>("/api/v1/providers/accounts/baidu", {
    method: "DELETE"
  });
  return res;
}

export async function testConnection(): Promise<{ connected: boolean; userName: string | null }> {
  return apiRequest<{ connected: boolean; userName: string | null }>("/api/v1/providers/accounts/baidu/test", {
    method: "POST"
  });
}
