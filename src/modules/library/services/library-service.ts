import { mockItems, mockProgress, mockRatings } from "@/data/mock-content";
import { ModuleType, StatusState } from "@/domain/entities/common";
import { shouldUseBackendMainPath } from "@/lib/api/client";
import { fetchLibraryCards } from "@/modules/library/api/library-api";

export type LibrarySort = "recent_updated" | "title" | "rating_desc";

export type LibraryFilters = {
  status?: StatusState;
  tag?: string;
  minScore?: number;
  maxScore?: number;
};

export type LibraryCardVm = {
  id: string;
  module: ModuleType;
  title: string;
  coverUrl?: string;
  status: StatusState;
  progressLabel: string;
  score?: number;
  updatedAt: string;
};

export function getCategoryPreviewCounts(ownerUserId: string): Record<ModuleType, number> {
  const items = mockItems.filter((item) => item.ownerUserId === ownerUserId);
  return {
    anime: items.filter((item) => item.module === "anime").length,
    comic: items.filter((item) => item.module === "comic").length,
    novel: items.filter((item) => item.module === "novel").length,
    game: items.filter((item) => item.module === "game").length,
    goods: items.filter((item) => item.module === "goods").length,
    circle: items.filter((item) => item.module === "circle").length
  };
}

function filterAndSortCards(
  cards: LibraryCardVm[],
  sort: LibrarySort,
  filters: LibraryFilters
): LibraryCardVm[] {
  const filtered = cards.filter((row) => {
    if (filters.status && row.status !== filters.status) {
      return false;
    }
    if (filters.tag) {
      return true;
    }
    if (typeof filters.minScore === "number" && (row.score ?? 0) < filters.minScore) {
      return false;
    }
    if (typeof filters.maxScore === "number" && (row.score ?? 0) > filters.maxScore) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (sort === "title") {
    sorted.sort((a, b) => a.title.localeCompare(b.title));
  } else if (sort === "rating_desc") {
    sorted.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  } else {
    sorted.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  return sorted;
}

function getCategoryCardsFromMock(
  ownerUserId: string,
  module: ModuleType,
  sort: LibrarySort,
  filters: LibraryFilters
): LibraryCardVm[] {
  const ratingMap = new Map(mockRatings.map((rating) => [rating.itemId, rating.score]));
  const progressMap = new Map(
    mockProgress.map((progress) => [progress.itemId, `${progress.current}${progress.total ? `/${progress.total}` : ""} ${progress.unit}`])
  );

  const baseCards = mockItems
    .filter((item) => item.ownerUserId === ownerUserId && item.module === module)
    .map((item) => ({
      id: item.id,
      module: item.module,
      title: item.title,
      coverUrl: item.coverUrl,
      status: item.status,
      progressLabel: progressMap.get(item.id) ?? "未开始",
      score: ratingMap.get(item.id),
      updatedAt: item.updatedAt,
      tags: item.tags
    }));

  const filtered = baseCards.filter((row) => !filters.tag || row.tags.includes(filters.tag));
  return filterAndSortCards(
    filtered.map(({ tags: _tags, ...row }) => row),
    sort,
    filters
  );
}

async function getCategoryCardsFromApi(module: ModuleType, sort: LibrarySort, filters: LibraryFilters): Promise<LibraryCardVm[]> {
  const remote = await fetchLibraryCards(module);
  const mapped: LibraryCardVm[] = remote.map((item) => ({
    id: item.id,
    module: item.module,
    title: item.title,
    coverUrl: item.coverUrl ?? undefined,
    status: item.status as StatusState,
    progressLabel: item.progress ?? "未开始",
    score: item.score ?? undefined,
    updatedAt: new Date().toISOString()
  }));
  return filterAndSortCards(mapped, sort, filters);
}

export async function getCategoryCards(
  ownerUserId: string,
  module: ModuleType,
  sort: LibrarySort,
  filters: LibraryFilters
): Promise<LibraryCardVm[]> {
  if (!shouldUseBackendMainPath()) {
    return getCategoryCardsFromMock(ownerUserId, module, sort, filters);
  }
  try {
    return await getCategoryCardsFromApi(module, sort, filters);
  } catch {
    return getCategoryCardsFromMock(ownerUserId, module, sort, filters);
  }
}

export async function getRanking(ownerUserId: string, module: ModuleType) {
  const cards = await getCategoryCards(ownerUserId, module, "rating_desc", {});
  const scored = cards.filter((card) => typeof card.score === "number");
  return {
    top10: scored.slice(0, 10),
    bottom10: [...scored].reverse().slice(0, 10)
  };
}
