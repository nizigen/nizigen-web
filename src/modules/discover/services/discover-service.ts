import { ModuleType } from "@/domain/entities/common";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { DiscoverItem, DiscoverState } from "@/modules/discover/core/types";
import { ADAPTER_REGISTRY } from "@/modules/discover/adapters/mock-adapters";
import { fetchDiscoverItems, importDiscoverItem } from "@/modules/discover/api/discover-api";
import { getDiscoverAvailableSources, getDiscoverPreferredSource } from "@/modules/settings/services/settings-service";

export type DiscoverVm = {
  state: DiscoverState;
  module: ModuleType;
  source: string;
  availableSources: string[];
  keyword?: string;
  items: DiscoverItem[];
};

async function getDiscoverItemsFromMock(module: ModuleType, source: string, keyword?: string): Promise<DiscoverItem[]> {
  const adapters = ADAPTER_REGISTRY[module];
  const adapter = adapters.find((item) => item.source === source);
  if (!adapter) {
    return [];
  }
  return adapter.search({ module, source, keyword });
}

export async function getDiscoverVm(module: ModuleType, source?: string, keyword?: string): Promise<DiscoverVm> {
  const adapters = ADAPTER_REGISTRY[module];
  const configuredSources = getDiscoverAvailableSources(module);
  const adapterSources = adapters.map((adapter) => adapter.source);
  const availableSources = configuredSources.filter((configured) => adapterSources.includes(configured));
  const fallbackSources = availableSources.length > 0 ? availableSources : adapterSources;
  const preferredSource = getDiscoverPreferredSource(module, source);
  const activeSource = fallbackSources.includes(preferredSource) ? preferredSource : fallbackSources[0];
  const shouldForceRemoteResults = activeSource === "anilist" && (module === "anime" || module === "comic");

  let items: DiscoverItem[] = [];
  let state: DiscoverState = "ready";
  try {
    if (shouldUseBackendMainPath()) {
      const remoteItems = await fetchDiscoverItems(module, activeSource, keyword);
      if (shouldForceRemoteResults) {
        items = remoteItems;
      } else {
        const normalizedKeyword = keyword?.trim().toLowerCase();
        const hasKeywordMatch = normalizedKeyword
          ? remoteItems.some((item) => item.title.toLowerCase().includes(normalizedKeyword))
          : remoteItems.length > 0;

        if (remoteItems.length === 0 || (normalizedKeyword && !hasKeywordMatch)) {
          items = await getDiscoverItemsFromMock(module, activeSource, keyword);
        } else {
          items = remoteItems;
        }
      }
    } else {
      items = await getDiscoverItemsFromMock(module, activeSource, keyword);
    }
  } catch {
    if (shouldForceRemoteResults) {
      items = [];
      state = "error";
    } else {
      items = await getDiscoverItemsFromMock(module, activeSource, keyword);
      state = "error";
    }
  }

  return {
    state: items.length === 0 ? "empty" : state,
    module,
    source: activeSource,
    availableSources: fallbackSources,
    keyword,
    items
  };
}

function formatDiscoverImportError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return `导入失败: ${error.code ?? error.message}`;
  }
  return "导入失败: UNKNOWN_ERROR";
}

export async function runDiscoverImportAction(
  module: ModuleType,
  sourceItemId?: string,
  source?: string,
  keyword?: string
): Promise<string | null> {
  if (!sourceItemId) {
    return null;
  }

  const vm = await getDiscoverVm(module, source, keyword);
  const target = vm.items.find((item) => item.sourceItemId === sourceItemId);
  if (!target) {
    return "导入失败: ITEM_NOT_FOUND";
  }

  if (!shouldUseBackendMainPath()) {
    return "当前为 mock 模式，未执行真实导入。";
  }

  try {
    const result = await importDiscoverItem({
      module,
      source: target.source,
      sourceItemId: target.sourceItemId,
      payload: {
        title: target.title,
        subtitle: target.subtitle,
        coverUrl: target.coverUrl,
        tags: target.tags,
        summary: target.summary,
        meta: target.meta
      }
    });
    return `导入成功: ${result.importedItemId}`;
  } catch (error) {
    return formatDiscoverImportError(error);
  }
}
