import { ModuleType } from "@/domain/entities/common";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { buildImageProxyUrl } from "@/lib/image/proxy";
import { DiscoverFilters, DiscoverItem, DiscoverState } from "@/modules/discover/core/types";
import { ADAPTER_REGISTRY } from "@/modules/discover/adapters/mock-adapters";
import {
  addDiscoverSourceFavorite,
  fetchDiscoverItems,
  fetchDiscoverPreviewItem,
  importDiscoverItem,
  resolveDiscoverImportedItem
} from "@/modules/discover/api/discover-api";
import { ANIME_DISCOVER_SOURCE_IDS, ANIME_SEARCHABLE_SOURCE_IDS, getAnimeSourceCatalogEntry } from "@/modules/discover/core/anime-source-catalog";
import { COMIC_DISCOVER_SOURCE_IDS, COMIC_SEARCHABLE_SOURCE_IDS, getComicSourceCatalogEntry } from "@/modules/discover/core/comic-source-catalog";
import { NOVEL_DISCOVER_SOURCE_IDS, NOVEL_SEARCHABLE_SOURCE_IDS, getNovelSourceCatalogEntry } from "@/modules/discover/core/novel-source-catalog";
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
  importedItemId?: string | null;
};

type DiscoverVmOptions = {
  proxyImages?: boolean;
};

export type DiscoverImportActionResult = {
  ok: boolean;
  message: string;
  importedItemId: string | null;
};

export type DiscoverSourceFavoriteActionResult = {
  ok: boolean;
  message: string | null;
};

function isPlaceholderCoverUrl(url?: string | null): boolean {
  if (!url) {
    return false;
  }
  try {
    return new URL(url).hostname === "placehold.co";
  } catch {
    return url.includes("placehold.co/");
  }
}

function toDisplayDiscoverItems(items: DiscoverItem[]): DiscoverItem[] {
  return dedupeDiscoverItems(items).map((item) => ({
    ...item,
    coverUrl: isPlaceholderCoverUrl(item.coverUrl) ? undefined : (buildImageProxyUrl(item.coverUrl) ?? item.coverUrl)
  }));
}

function isSourceConsistent(items: DiscoverItem[], source: string): boolean {
  return items.every((item) => item.source === source);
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
  const availableSources =
    module === "anime"
      ? configuredSources.filter((configured) => ANIME_DISCOVER_SOURCE_IDS.includes(configured))
      : module === "comic"
        ? COMIC_DISCOVER_SOURCE_IDS
        : module === "novel"
          ? configuredSources.filter((configured) => NOVEL_DISCOVER_SOURCE_IDS.includes(configured))
          : configuredSources.filter((configured) => adapterSources.includes(configured));
  const fallbackSources = availableSources.length > 0 ? availableSources : adapterSources;
  const preferredSource = source && fallbackSources.includes(source) ? source : getDiscoverPreferredSource(module, source);
  const activeSource = fallbackSources.includes(preferredSource) ? preferredSource : fallbackSources[0];
  const shouldForceRemoteResults =
    activeSource === "bangumi" ||
    (activeSource === "anilist" && (module === "anime" || module === "comic")) ||
    (module === "anime" && ANIME_SEARCHABLE_SOURCE_IDS.includes(activeSource)) ||
    (module === "comic" && COMIC_SEARCHABLE_SOURCE_IDS.includes(activeSource)) ||
    (module === "novel" && NOVEL_SEARCHABLE_SOURCE_IDS.includes(activeSource)) ||
    ((activeSource === "steam" || activeSource === "igdb") && module === "game") ||
    (activeSource === "vndb" && module === "novel");

  let items: DiscoverItem[] = [];
  let state: DiscoverState = "ready";
  const configuredAnimeSource = module === "anime" ? getAnimeSourceCatalogEntry(activeSource) : undefined;
  const configuredComicSource = module === "comic" ? getComicSourceCatalogEntry(activeSource) : undefined;
  const configuredNovelSource = module === "novel" ? getNovelSourceCatalogEntry(activeSource) : undefined;
  const isCatalogOnlySource =
    Boolean(
      configuredAnimeSource &&
        configuredAnimeSource.capability !== "aggregate" &&
        configuredAnimeSource.capability !== "metadata-search" &&
        configuredAnimeSource.capability !== "rss-search"
    ) ||
    Boolean(configuredComicSource && configuredComicSource.capability === "configured") ||
    Boolean(
      configuredNovelSource &&
        configuredNovelSource.capability !== "aggregate" &&
        configuredNovelSource.capability !== "metadata-search"
    );
  try {
    if (shouldUseBackendMainPath()) {
      const remoteItems =
        isCatalogOnlySource
          ? []
          : await fetchDiscoverItems(module, activeSource, keyword, filters);
      if (isCatalogOnlySource) {
        items = [];
        return {
          state: "empty",
          module,
          source: activeSource,
          availableSources: fallbackSources,
          keyword,
          filters,
          items
        };
      }
      const hasConsistentSource = activeSource === "all" || isSourceConsistent(remoteItems, activeSource);
      if (shouldForceRemoteResults) {
        items = hasConsistentSource ? remoteItems : [];
      } else {
        const normalizedKeyword = keyword?.trim().toLowerCase();
        const hasKeywordMatch = normalizedKeyword
          ? remoteItems.some((item) => item.title.toLowerCase().includes(normalizedKeyword))
          : remoteItems.length > 0;

        items = hasConsistentSource && (!normalizedKeyword || hasKeywordMatch) ? remoteItems : [];
      }
    } else {
      items = await getDiscoverItemsFromMock(module, activeSource, keyword, filters);
    }
  } catch {
    items = [];
    state = "error";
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
  if (filters?.page && filters.page > 1) {
    params.set("page", String(filters.page));
  }
  if (filters?.pageSize) {
    params.set("pageSize", String(filters.pageSize));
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

function mergeDiscoverPreviewItem(base: DiscoverItem, detail: DiscoverItem): DiscoverItem {
  return {
    ...base,
    ...detail,
    subtitle: detail.subtitle ?? base.subtitle,
    coverUrl: detail.coverUrl ?? base.coverUrl,
    summary: detail.summary ?? base.summary,
    score: detail.score ?? base.score,
    releaseDate: detail.releaseDate ?? base.releaseDate,
    tags: detail.tags.length > 0 ? detail.tags : base.tags,
    meta: {
      ...base.meta,
      ...detail.meta
    }
  };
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
  let item = sourceItemId ? vm.items.find((entry) => entry.sourceItemId === sourceItemId) : undefined;
  if (sourceItemId && shouldUseBackendMainPath() && source) {
    const previewItem = await fetchDiscoverPreviewItem({ module, source, sourceItemId });
    if (previewItem) {
      item = item ? mergeDiscoverPreviewItem(item, previewItem) : previewItem;
    }
  }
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
  let importedItemId: string | null = null;
  if (shouldUseBackendMainPath()) {
    try {
      const existing = await resolveDiscoverImportedItem({
        module,
        source: item.source,
        sourceItemId: item.sourceItemId
      });
      importedItemId = existing.importedItemId;
      if (importedItemId) {
        const detail = await fetchDetailVm(module, importedItemId);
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
    favorite,
    importedItemId
  };
}

function formatDiscoverImportError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return `收进记录失败: ${error.code ?? error.message}`;
  }
  return "收进记录失败: UNKNOWN_ERROR";
}

function okDiscoverImportResult(importedItemId: string, updatedExisting?: boolean): DiscoverImportActionResult {
  return {
    ok: true,
    message: updatedExisting ? "已在生涯记录里，信息已刷新" : "已收进生涯记录",
    importedItemId
  };
}

function failDiscoverImportResult(message: string): DiscoverImportActionResult {
  return { ok: false, message, importedItemId: null };
}

function readRemoteSourceFavoriteState(item?: DiscoverItem): boolean | null {
  const raw = item?.meta?.sourceFavorite;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }
  const favorited = (raw as Record<string, unknown>).favorited;
  return typeof favorited === "boolean" ? favorited : null;
}

export function canAddDiscoverSourceFavorite(module: DiscoverModule, source?: string, item?: DiscoverItem): boolean {
  if (module !== "comic") {
    return false;
  }
  if (source === "baozi" || source === "copy-manga" || source === "ehentai" || source === "jm" || source === "nhentai") {
    return true;
  }
  if (source === "picacg") {
    return readRemoteSourceFavoriteState(item) === false;
  }
  return false;
}

function formatDiscoverSourceFavoriteError(error: unknown): string {
  const message = error instanceof ApiClientError ? (error.code ?? error.message) : "UNKNOWN_ERROR";
  if (message.includes("LOGIN_REQUIRED")) {
    return "加入来源收藏失败：需要重新登录这个来源账号";
  }
  if (message.includes("SOURCE_FAVORITE_MUTATION_NOT_SUPPORTED")) {
    return "加入来源收藏失败：这个来源暂时不支持远端收藏";
  }
  if (message.includes("SOURCE_FAVORITE_ITEM_REQUIRED")) {
    return "加入来源收藏失败：来源条目信息不完整";
  }
  return `加入来源收藏失败：${message}`;
}

export async function runDiscoverImportAction(
  module: DiscoverModule,
  sourceItemId?: string,
  source?: string,
  keyword?: string,
  filters?: DiscoverFilters
): Promise<DiscoverImportActionResult | null> {
  if (!sourceItemId) {
    return null;
  }

  const vm = await getDiscoverVm(module, source, keyword, filters);
  const target = vm.items.find((item) => item.sourceItemId === sourceItemId);
  if (!target) {
    return failDiscoverImportResult("收进记录失败: ITEM_NOT_FOUND");
  }

  if (!shouldUseBackendMainPath()) {
    return failDiscoverImportResult("当前离线，暂时不能把这部作品真正收进生涯记录。");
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
    return okDiscoverImportResult(result.importedItemId, result.updatedExisting);
  } catch (error) {
    return failDiscoverImportResult(formatDiscoverImportError(error));
  }
}

export async function runDiscoverPreviewFavoriteAction(
  module: DiscoverModule,
  sourceItemId?: string,
  source?: string,
  keyword?: string,
  filters?: DiscoverFilters
): Promise<{ message: string | null; importedItemId: string | null }> {
  if (!sourceItemId) {
    return { message: null, importedItemId: null };
  }

  const previewVm = await getDiscoverPreviewVm(module, sourceItemId, source, keyword, filters);
  if (!previewVm) {
    return { message: "收进记录失败: ITEM_NOT_FOUND", importedItemId: null };
  }

  if (!shouldUseBackendMainPath()) {
    return { message: "当前离线，暂时不能把这部作品真正收进生涯记录。", importedItemId: null };
  }

  if (previewVm.favorite && previewVm.importedItemId) {
    return { message: "已在生涯记录里，信息已刷新", importedItemId: previewVm.importedItemId };
  }

  const rawItem = previewVm.item;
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
    if (error instanceof ApiClientError && (error.code === "DISCOVER_IMPORT_DUPLICATE" || error.code === "P2002")) {
      const existing = await resolveDiscoverImportedItem({
        module,
        source: previewVm.item.source,
        sourceItemId: previewVm.item.sourceItemId
      });
      importedItemId = existing.importedItemId;
    } else {
      return { message: formatDiscoverImportError(error), importedItemId: null };
    }
  }

  if (!importedItemId) {
    return { message: "收进记录失败: IMPORTED_ITEM_NOT_FOUND", importedItemId: null };
  }

  try {
    await patchDetailFavorite(module, importedItemId, true);
    return { message: "已收进生涯记录", importedItemId };
  } catch (error) {
    if (error instanceof ApiClientError) {
      return { message: `收进记录失败: ${error.code ?? error.message}`, importedItemId: null };
    }
    return { message: "收进记录失败: UNKNOWN_ERROR", importedItemId: null };
  }
}

export async function runDiscoverPreviewSourceFavoriteAction(
  module: DiscoverModule,
  sourceItemId?: string,
  source?: string,
  folderId?: string
): Promise<DiscoverSourceFavoriteActionResult> {
  if (!sourceItemId || !source) {
    return { ok: false, message: "加入来源收藏失败：来源条目信息不完整" };
  }
  const guardItem = source === "picacg" ? await fetchDiscoverPreviewItem({ module, source, sourceItemId }).catch(() => null) : undefined;
  const remoteFavoriteState = source === "picacg" ? readRemoteSourceFavoriteState(guardItem ?? undefined) : null;
  if (remoteFavoriteState === true) {
    return { ok: true, message: "已在来源收藏里" };
  }
  if (!canAddDiscoverSourceFavorite(module, source, guardItem ?? undefined)) {
    return { ok: false, message: "加入来源收藏失败：这个来源暂时不支持远端收藏" };
  }
  if (!shouldUseBackendMainPath()) {
    return { ok: false, message: "当前离线，暂时不能写入来源收藏。" };
  }
  try {
    await addDiscoverSourceFavorite({
      module,
      source,
      sourceItemId,
      ...(folderId?.trim() ? { folderId: folderId.trim() } : {})
    });
    return { ok: true, message: "已加入来源收藏" };
  } catch (error) {
    return { ok: false, message: formatDiscoverSourceFavoriteError(error) };
  }
}
