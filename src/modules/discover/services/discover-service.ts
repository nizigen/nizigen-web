import { ModuleType } from "@/domain/entities/common";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { buildImageProxyUrl } from "@/lib/image/proxy";
import { DiscoverFilters, DiscoverItem, DiscoverState } from "@/modules/discover/core/types";
import { ADAPTER_REGISTRY } from "@/modules/discover/adapters/mock-adapters";
import { fetchDiscoverItems, importDiscoverItem, resolveDiscoverImportedItem } from "@/modules/discover/api/discover-api";
import { fetchDetailVm, patchDetailFavorite } from "@/modules/detail/shared/api/detail-api";
import { getDiscoverAvailableSources, getDiscoverPreferredSource } from "@/modules/settings/services/settings-service";

type DiscoverModule = Extract<ModuleType, "anime" | "comic" | "novel" | "game" | "goods">;

export type DiscoverVm = {
  state: DiscoverState;
  module: DiscoverModule;
  source: string;
  availableSources: string[];
  keyword?: string;
  filters?: DiscoverFilters;
  items: DiscoverItem[];
};

export type DiscoverPreviewVm = {
  module: DiscoverModule;
  source: string;
  keyword?: string;
  filters?: DiscoverFilters;
  item: DiscoverItem;
  relatedItems: DiscoverItem[];
  backHref: string;
  favorite: boolean;
};

type DiscoverVmOptions = {
  proxyImages?: boolean;
};

function toDisplayDiscoverItems(items: DiscoverItem[]): DiscoverItem[] {
  return items.map((item) => ({
    ...item,
    coverUrl: buildImageProxyUrl(item.coverUrl) ?? item.coverUrl
  }));
}

async function getDiscoverItemsFromMock(
  module: DiscoverModule,
  source: string,
  keyword?: string,
  filters?: DiscoverFilters
): Promise<DiscoverItem[]> {
  const adapters = ADAPTER_REGISTRY[module];
  const adapter = adapters.find((item) => item.source === source);
  if (!adapter) {
    return [];
  }
  return adapter.search({ module, source, keyword, filters });
}

export async function getDiscoverVm(
  module: DiscoverModule,
  source?: string,
  keyword?: string,
  filters?: DiscoverFilters,
  options: DiscoverVmOptions = {}
): Promise<DiscoverVm> {
  const adapters = ADAPTER_REGISTRY[module];
  const configuredSources = getDiscoverAvailableSources(module);
  const adapterSources = adapters.map((adapter) => adapter.source);
  const availableSources = configuredSources.filter((configured) => adapterSources.includes(configured));
  const fallbackSources = availableSources.length > 0 ? availableSources : adapterSources;
  const preferredSource = getDiscoverPreferredSource(module, source);
  const activeSource = fallbackSources.includes(preferredSource) ? preferredSource : fallbackSources[0];
  const shouldForceRemoteResults =
    (activeSource === "anilist" && (module === "anime" || module === "comic")) ||
    ((activeSource === "steam" || activeSource === "igdb") && module === "game") ||
    (activeSource === "vndb" && module === "novel");

  let items: DiscoverItem[] = [];
  let state: DiscoverState = "ready";
  try {
    if (shouldUseBackendMainPath()) {
      const remoteItems = await fetchDiscoverItems(module, activeSource, keyword, filters);
      if (shouldForceRemoteResults) {
        items = remoteItems;
      } else {
        const normalizedKeyword = keyword?.trim().toLowerCase();
        const hasKeywordMatch = normalizedKeyword
          ? remoteItems.some((item) => item.title.toLowerCase().includes(normalizedKeyword))
          : remoteItems.length > 0;

        if (remoteItems.length === 0 || (normalizedKeyword && !hasKeywordMatch)) {
          items = await getDiscoverItemsFromMock(module, activeSource, keyword, filters);
        } else {
          items = remoteItems;
        }
      }
    } else {
      items = await getDiscoverItemsFromMock(module, activeSource, keyword, filters);
    }
  } catch {
    if (shouldForceRemoteResults) {
      items = [];
      state = "error";
    } else {
      items = await getDiscoverItemsFromMock(module, activeSource, keyword, filters);
      state = "error";
    }
  }

  return {
    state: items.length === 0 ? "empty" : state,
    module,
    source: activeSource,
    availableSources: fallbackSources,
    keyword,
    filters,
    items: options.proxyImages === false ? items : toDisplayDiscoverItems(items)
  };
}

function buildDiscoverQueryString(source: string, keyword?: string, filters?: DiscoverFilters, sourceItemId?: string, action?: string): string {
  const params = new URLSearchParams();
  params.set("source", source);
  if (keyword?.trim()) {
    params.set("q", keyword.trim());
  }
  if (filters?.tag?.trim()) {
    params.set("tag", filters.tag.trim());
  }
  if (filters?.year?.trim()) {
    params.set("year", filters.year.trim());
  }
  if (filters?.form?.trim()) {
    params.set("form", filters.form.trim());
  }
  if (filters?.sort) {
    params.set("sort", filters.sort);
  }
  if (sourceItemId) {
    params.set("sourceItemId", sourceItemId);
  }
  if (action) {
    params.set("action", action);
  }
  return params.toString();
}

export function buildDiscoverListHref(module: ModuleType, source: string, keyword?: string, filters?: DiscoverFilters): string {
  return `/discover/${module}?${buildDiscoverQueryString(source, keyword, filters)}`;
}

export function buildDiscoverPreviewHref(
  module: ModuleType,
  source: string,
  sourceItemId: string,
  keyword?: string,
  filters?: DiscoverFilters
): string {
  return `/discover/${module}/preview?${buildDiscoverQueryString(source, keyword, filters, sourceItemId)}`;
}

function dedupeDiscoverItems(items: DiscoverItem[]): DiscoverItem[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.sourceItemId)) {
      return false;
    }
    seen.add(item.sourceItemId);
    return true;
  });
}

async function resolveDiscoverTarget(
  module: DiscoverModule,
  source?: string,
  keyword?: string,
  filters?: DiscoverFilters,
  sourceItemId?: string
): Promise<{
  vm: DiscoverVm;
  item?: DiscoverItem;
}> {
  const vm = await getDiscoverVm(module, source, keyword, filters, { proxyImages: false });
  const item = sourceItemId ? vm.items.find((entry) => entry.sourceItemId === sourceItemId) : undefined;
  if (item || !keyword?.trim()) {
    return { vm, item };
  }

  const fallbackVm = await getDiscoverVm(module, source, undefined, filters);
  return {
    vm: fallbackVm,
    item: sourceItemId ? fallbackVm.items.find((entry) => entry.sourceItemId === sourceItemId) : undefined
  };
}

export async function getDiscoverPreviewVm(
  module: DiscoverModule,
  sourceItemId?: string,
  source?: string,
  keyword?: string,
  filters?: DiscoverFilters
): Promise<DiscoverPreviewVm | null> {
  if (!sourceItemId) {
    return null;
  }

  const { vm, item } = await resolveDiscoverTarget(module, source, keyword, filters, sourceItemId);
  if (!item) {
    return null;
  }

  const recommendationVm = keyword?.trim() ? await getDiscoverVm(module, source, undefined, filters) : vm;
  const relatedItems = dedupeDiscoverItems(
    recommendationVm.items.filter((entry) => entry.sourceItemId !== item.sourceItemId).slice(0, 12)
  );

  let favorite = false;
  if (shouldUseBackendMainPath()) {
    try {
      const existing = await resolveDiscoverImportedItem({
        module,
        source: item.source,
        sourceItemId: item.sourceItemId
      });
      if (existing.importedItemId) {
        const detail = await fetchDetailVm(module, existing.importedItemId);
        favorite = detail.favorite;
      }
    } catch {
      favorite = false;
    }
  }

  return {
    module,
    source: vm.source,
    keyword,
    filters,
    item,
    relatedItems,
    backHref: buildDiscoverListHref(module, vm.source, keyword, filters),
    favorite
  };
}

function formatDiscoverImportError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return `导入失败: ${error.code ?? error.message}`;
  }
  return "导入失败: UNKNOWN_ERROR";
}

export async function runDiscoverImportAction(
  module: DiscoverModule,
  sourceItemId?: string,
  source?: string,
  keyword?: string,
  filters?: DiscoverFilters
): Promise<string | null> {
  if (!sourceItemId) {
    return null;
  }

  const vm = await getDiscoverVm(module, source, keyword, filters);
  const target = vm.items.find((item) => item.sourceItemId === sourceItemId);
  if (!target) {
    return "导入失败: ITEM_NOT_FOUND";
  }

  if (!shouldUseBackendMainPath()) {
    return "当前离线，暂时不能把这部作品真正收进内容库。";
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

export async function runDiscoverPreviewFavoriteAction(
  module: DiscoverModule,
  sourceItemId?: string,
  source?: string,
  keyword?: string,
  filters?: DiscoverFilters
): Promise<string | null> {
  if (!sourceItemId) {
    return null;
  }

  const previewVm = await getDiscoverPreviewVm(module, sourceItemId, source, keyword, filters);
  if (!previewVm) {
    return "收藏失败: ITEM_NOT_FOUND";
  }

  if (!shouldUseBackendMainPath()) {
    return "当前离线，暂时不能把这部作品真正加入收藏。";
  }

  if (previewVm.favorite) {
    return "已在收藏中。";
  }

  const rawVm = await getDiscoverVm(module, source, keyword, filters, { proxyImages: false });
  const rawItem = rawVm.items.find((item) => item.sourceItemId === sourceItemId) ?? previewVm.item;
  let importedItemId: string | null = null;
  try {
    const result = await importDiscoverItem({
      module,
      source: rawItem.source,
      sourceItemId: rawItem.sourceItemId,
      payload: {
        title: rawItem.title,
        subtitle: rawItem.subtitle,
        coverUrl: rawItem.coverUrl,
        tags: rawItem.tags,
        summary: rawItem.summary,
        meta: rawItem.meta
      }
    });
    importedItemId = result.importedItemId;
  } catch (error) {
    if (error instanceof ApiClientError && error.code === "DISCOVER_IMPORT_DUPLICATE") {
      const existing = await resolveDiscoverImportedItem({
        module,
        source: previewVm.item.source,
        sourceItemId: previewVm.item.sourceItemId
      });
      importedItemId = existing.importedItemId;
    } else {
      return formatDiscoverImportError(error).replace("导入失败", "收藏失败");
    }
  }

  if (!importedItemId) {
    return "收藏失败: IMPORTED_ITEM_NOT_FOUND";
  }

  try {
    await patchDetailFavorite(module, importedItemId, true);
    return "已加入收藏。";
  } catch (error) {
    if (error instanceof ApiClientError) {
      return `收藏失败: ${error.code ?? error.message}`;
    }
    return "收藏失败: UNKNOWN_ERROR";
  }
}
