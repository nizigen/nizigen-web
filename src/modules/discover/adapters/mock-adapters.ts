import { ModuleType } from "@/domain/entities/common";
import { DiscoverItem, DiscoverQuery } from "@/modules/discover/core/types";
import { SourceAdapter } from "@/modules/discover/adapters/source-adapter";

function buildMockItems(module: ModuleType, source: string): DiscoverItem[] {
  const base = [
    { id: "1001", title: "地狱乐 第二季", tags: ["action", "dark"] },
    { id: "1002", title: "鬼人幻灯抄", tags: ["mystery"] },
    { id: "1003", title: "随兴旅", tags: ["slice_of_life"] }
  ];

  return base.map((row, index) => ({
    module,
    source,
    sourceItemId: `${module}-${source}-${row.id}`,
    title: row.title,
    subtitle: `${source} metadata`,
    coverUrl: "https://placehold.co/320x460",
    summary: "Mock discover item for phase 1 local-first flow.",
    tags: row.tags,
    score: 7.8 + index * 0.3,
    releaseDate: "2026-04-01",
    meta: { rank: index + 1 }
  }));
}

class ModuleSourceAdapter implements SourceAdapter {
  readonly source: string;
  private readonly module: ModuleType;

  constructor(module: ModuleType, source: string) {
    this.module = module;
    this.source = source;
  }

  async search(query: DiscoverQuery): Promise<DiscoverItem[]> {
    const items = buildMockItems(this.module, this.source);
    const keyword = query.keyword?.trim();
    if (!keyword) {
      return items;
    }
    return items.filter((item) => item.title.toLowerCase().includes(keyword.toLowerCase()));
  }
}

export const ADAPTER_REGISTRY: Record<ModuleType, SourceAdapter[]> = {
  anime: [new ModuleSourceAdapter("anime", "bangumi"), new ModuleSourceAdapter("anime", "anilist")],
  comic: [new ModuleSourceAdapter("comic", "bangumi"), new ModuleSourceAdapter("comic", "anilist")],
  novel: [new ModuleSourceAdapter("novel", "bangumi"), new ModuleSourceAdapter("novel", "vndb")],
  game: [new ModuleSourceAdapter("game", "steam"), new ModuleSourceAdapter("game", "igdb")],
  goods: [new ModuleSourceAdapter("goods", "bangumi"), new ModuleSourceAdapter("goods", "image_search")],
  circle: [new ModuleSourceAdapter("circle", "bangumi")]
};
