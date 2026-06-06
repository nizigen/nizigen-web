import type { ModuleType } from "@/domain/entities/common";

export type SeasonalBoardInput = {
  id: string;
  module: Extract<ModuleType, "anime" | "comic">;
  title: string;
  coverUrl?: string | null;
  airDate?: string | null;
  platform?: string | null;
  sourceItemId?: string | null;
  importedItemId?: string | null;
};

export type SeasonalBoardItemVm = {
  id: string;
  module: Extract<ModuleType, "anime" | "comic">;
  title: string;
  coverUrl: string | null;
  airDate: string | null;
  platform: string | null;
  sourceItemId: string | null;
  importedItemId: string | null;
  inLibrary: boolean;
};

export type SeasonalBoardVm = {
  items: SeasonalBoardItemVm[];
  empty: boolean;
};

function normalizeText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function sortSeasonalItems(items: SeasonalBoardItemVm[]): SeasonalBoardItemVm[] {
  return [...items].sort((a, b) => {
    const aDate = a.airDate ?? "9999-12-31";
    const bDate = b.airDate ?? "9999-12-31";
    if (aDate !== bDate) {
      return aDate.localeCompare(bDate);
    }
    return a.title.localeCompare(b.title, "zh-CN");
  });
}

export function buildSeasonalBoardVm(items: SeasonalBoardInput[]): SeasonalBoardVm {
  const normalized = items
    .map((item) => ({
      id: item.id,
      module: item.module,
      title: item.title.trim(),
      coverUrl: normalizeText(item.coverUrl),
      airDate: normalizeText(item.airDate),
      platform: normalizeText(item.platform),
      sourceItemId: normalizeText(item.sourceItemId),
      importedItemId: normalizeText(item.importedItemId),
      inLibrary: Boolean(item.importedItemId)
    }))
    .filter((item) => item.id.trim() && item.title);

  return {
    items: sortSeasonalItems(normalized),
    empty: normalized.length === 0
  };
}
