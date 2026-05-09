import { ModuleType } from "@/domain/entities/common";
import { DiscoverItem, DiscoverState } from "@/modules/discover/core/types";
import { ADAPTER_REGISTRY } from "@/modules/discover/adapters/mock-adapters";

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
  const activeSource = source && adapters.find((adapter) => adapter.source === source) ? source : adapters[0].source;
  const adapter = adapters.find((item) => item.source === activeSource);

  if (!adapter) {
    return {
      state: "error",
      module,
      source: activeSource,
      availableSources: adapters.map((item) => item.source),
      keyword,
      items: []
    };
  }

  const items = await adapter.search({ module, source: activeSource, keyword });

  return {
    state: items.length === 0 ? "empty" : "ready",
    module,
    source: activeSource,
    availableSources: adapters.map((item) => item.source),
    keyword,
    items
  };
}
