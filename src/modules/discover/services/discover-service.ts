import { ModuleType } from "@/domain/entities/common";
import { DiscoverItem, DiscoverState } from "@/modules/discover/core/types";
import { ADAPTER_REGISTRY } from "@/modules/discover/adapters/mock-adapters";
import { getDiscoverAvailableSources, getDiscoverPreferredSource } from "@/modules/settings/services/settings-service";

export type DiscoverVm = {
  state: DiscoverState;
  module: ModuleType;
  source: string;
  availableSources: string[];
  keyword?: string;
  items: DiscoverItem[];
};

export async function getDiscoverVm(module: ModuleType, source?: string, keyword?: string): Promise<DiscoverVm> {
  const adapters = ADAPTER_REGISTRY[module];
  const configuredSources = getDiscoverAvailableSources(module);
  const adapterSources = adapters.map((adapter) => adapter.source);
  const availableSources = configuredSources.filter((configured) => adapterSources.includes(configured));
  const fallbackSources = availableSources.length > 0 ? availableSources : adapterSources;
  const preferredSource = getDiscoverPreferredSource(module, source);
  const activeSource = fallbackSources.includes(preferredSource) ? preferredSource : fallbackSources[0];
  const adapter = adapters.find((item) => item.source === activeSource);

  if (!adapter) {
    return {
      state: "error",
      module,
      source: activeSource,
      availableSources: fallbackSources,
      keyword,
      items: []
    };
  }

  const items = await adapter.search({ module, source: activeSource, keyword });

  return {
    state: items.length === 0 ? "empty" : "ready",
    module,
    source: activeSource,
    availableSources: fallbackSources,
    keyword,
    items
  };
}
