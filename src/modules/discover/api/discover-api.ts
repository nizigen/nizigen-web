import { ModuleType } from "@/domain/entities/common";
import { DiscoverItem } from "@/modules/discover/core/types";
import { apiRequest } from "@/lib/api/client";

export async function fetchDiscoverItems(module: ModuleType, source?: string, keyword?: string): Promise<DiscoverItem[]> {
  return apiRequest<DiscoverItem[]>(`/api/v1/discover/${module}`, {
    query: {
      source,
      q: keyword
    }
  });
}

export async function importDiscoverItem(payload: {
  module: ModuleType;
  source: string;
  sourceItemId: string;
  payload: {
    title: string;
    subtitle?: string;
    coverUrl?: string;
    tags?: string[];
    summary?: string;
    meta?: Record<string, unknown>;
  };
}): Promise<{ importedItemId: string; importRecordId: string }> {
  return apiRequest<{ importedItemId: string; importRecordId: string }>("/api/v1/discover/import", {
    method: "POST",
    body: payload
  });
}
