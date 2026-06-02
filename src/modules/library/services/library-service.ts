import { mockItems, mockProgress, mockRatings } from "@/data/mock-content";
import { ModuleType, StatusState } from "@/domain/entities/common";
import { shouldUseBackendMainPath } from "@/lib/api/client";
import { buildImageProxyUrl } from "@/lib/image/proxy";
import { fetchLibraryCards, fetchLibraryFolderCards } from "@/modules/library/api/library-api";

export type LibrarySort = "recent_updated" | "title" | "rating_desc";
export type LibraryCollectionState = "all" | "active" | "completed" | "not_on_air" | "continue" | "waiting" | "paused" | "dropped" | "planned";

export type LibraryFilters = {
  status?: StatusState;
  collectionState?: LibraryCollectionState;
  tag?: string;
  minScore?: number;
  maxScore?: number;
};

export type LibraryNextAiring = {
  occurAt: string;
  episodeNumber?: number;
  episodeLabel?: string;
  provider?: string;
  recurrence?: string;
};

export type LibraryCardVm = {
  id: string;
  module: ModuleType;
  title: string;
  coverUrl?: string;
  status: StatusState;
  statusLabel: string;
  progressLabel: string;
  progressCurrent?: number;
  progressTotal?: number;
  score?: number;
  updatedAt: string;
  tags?: string[];
  collectionStateKey?: string;
  collectionStateLabel?: string;
  nextAiringEpisode?: LibraryNextAiring | null;
};

export type LibraryRankingVm = {
  top10: LibraryCardVm[];
  bottom10: LibraryCardVm[];
  scoredCount: number;
  minimumRatedCount: number;
  enoughRatedData: boolean;
};

const minimumRatedItemsForRanking = 3;

const statusLabels: Record<string, string> = {
  planned: "想看",
  in_progress: "在看",
  completed: "看完了",
  paused: "暂停",
  dropped: "弃了"
};

const collectionStateLabels: Record<string, string> = {
  active: "追番中",
  not_on_air: "未开播",
  continue: "继续看",
  waiting: "已看待更新",
  completed: "已看完",
  paused: "暂停",
  dropped: "弃追",
  planned: "想看"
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

function parseProgress(progressLabel: string): { current?: number; total?: number } {
  const head = progressLabel.split(" ")[0] ?? "";
  const [currentRaw, totalRaw] = head.split("/");
  const current = Number.parseInt(currentRaw ?? "", 10);
  const total = Number.parseInt(totalRaw ?? "", 10);
  return {
    current: Number.isFinite(current) ? current : undefined,
    total: Number.isFinite(total) ? total : undefined
  };
}

function deriveAnimeShelfState(card: Pick<LibraryCardVm, "module" | "collectionStateKey" | "collectionStateLabel" | "status">) {
  if (card.module !== "anime") {
    return {
      key: card.collectionStateKey,
      label: card.collectionStateLabel
    };
  }

  if (card.collectionStateKey === "completed" || card.status === "completed") {
    return {
      key: "completed",
      label: collectionStateLabels.completed
    };
  }

  return {
    key: "active",
    label: collectionStateLabels.active
  };
}

function readCollectionState(card: LibraryCardVm): string {
  return deriveAnimeShelfState(card).key ?? card.collectionStateKey ?? card.status;
}

function filterAndSortCards(cards: LibraryCardVm[], sort: LibrarySort, filters: LibraryFilters): LibraryCardVm[] {
  const filtered = cards.filter((row) => {
    if (filters.collectionState && filters.collectionState !== "all" && readCollectionState(row) !== filters.collectionState) {
      return false;
    }
    if (filters.status && row.status !== filters.status) {
      return false;
    }
    if (filters.tag && !(row.tags ?? []).includes(filters.tag)) {
      return false;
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

function deriveMockCollectionState(card: { module: ModuleType; status: StatusState; progressCurrent?: number; progressTotal?: number }) {
  if (card.module !== "anime") {
    return null;
  }
  const current = card.progressCurrent ?? 0;
  const total = card.progressTotal ?? null;
  if (card.status === "dropped") return { key: "dropped", label: collectionStateLabels.dropped };
  if (card.status === "paused") return { key: "paused", label: collectionStateLabels.paused };
  if (card.status === "completed" || (total && current >= total)) return { key: "completed", label: collectionStateLabels.completed };
  if (card.status === "planned") return { key: "planned", label: collectionStateLabels.planned };
  return { key: current > 0 ? "continue" : "planned", label: current > 0 ? collectionStateLabels.continue : collectionStateLabels.planned };
}

function getCategoryCardsFromMock(ownerUserId: string, module: ModuleType, sort: LibrarySort, filters: LibraryFilters): LibraryCardVm[] {
  const ratingMap = new Map(mockRatings.map((rating) => [rating.itemId, rating.score]));
  const progressMap = new Map(mockProgress.map((progress) => [progress.itemId, progress]));

  const baseCards: LibraryCardVm[] = mockItems
    .filter((item) => item.ownerUserId === ownerUserId && item.module === module)
    .map((item) => {
      const progress = progressMap.get(item.id);
      const progressLabel = progress ? `${progress.current}${progress.total ? `/${progress.total}` : ""} ${progress.unit}` : "未开始";
      const progressParts = parseProgress(progressLabel);
      const state = deriveMockCollectionState({
        module: item.module,
        status: item.status,
        progressCurrent: progressParts.current,
        progressTotal: progressParts.total
      });
      const shelfState = deriveAnimeShelfState({
        module: item.module,
        status: item.status,
        collectionStateKey: state?.key,
        collectionStateLabel: state?.label
      });
      return {
        id: item.id,
        module: item.module,
        title: item.title,
        coverUrl: buildImageProxyUrl(item.coverUrl) ?? item.coverUrl,
        status: item.status,
        statusLabel: statusLabels[item.status] ?? item.status,
        progressLabel,
        progressCurrent: progressParts.current,
        progressTotal: progressParts.total,
        score: ratingMap.get(item.id),
        updatedAt: item.updatedAt,
        tags: item.tags,
        collectionStateKey: shelfState.key,
        collectionStateLabel: shelfState.label
      };
    });

  return filterAndSortCards(baseCards, sort, filters);
}

async function getCategoryCardsFromApi(module: ModuleType, sort: LibrarySort, filters: LibraryFilters): Promise<LibraryCardVm[]> {
  const remote = await fetchLibraryCards(module);
  return mapAndFilterRemoteCards(remote, module, sort, filters);
}

function mapAndFilterRemoteCards(remote: Awaited<ReturnType<typeof fetchLibraryCards>>, module: ModuleType, sort: LibrarySort, filters: LibraryFilters): LibraryCardVm[] {
  const mapped: LibraryCardVm[] = remote.map((item) => {
    const progressLabel = item.progress ?? "未开始";
    const progressParts = parseProgress(progressLabel);
    const shelfState = deriveAnimeShelfState({
      module: item.module,
      status: item.status as StatusState,
      collectionStateKey: item.collectionStateKey ?? undefined,
      collectionStateLabel: item.collectionStateLabel ?? (item.collectionStateKey ? collectionStateLabels[item.collectionStateKey] : undefined)
    });
    return {
      id: item.id,
      module: item.module,
      title: item.title,
      coverUrl: buildImageProxyUrl(item.coverUrl) ?? item.coverUrl ?? undefined,
      status: item.status as StatusState,
      statusLabel: statusLabels[item.status] ?? item.status,
      progressLabel,
      progressCurrent: item.progressCurrent ?? progressParts.current,
      progressTotal: item.progressTotal ?? item.totalEpisodes ?? progressParts.total,
      score: item.score ?? undefined,
      updatedAt: item.updatedAt ?? new Date(0).toISOString(),
      collectionStateKey: shelfState.key ?? undefined,
      collectionStateLabel: shelfState.label ?? undefined,
      nextAiringEpisode: item.nextAiringEpisode ?? null
    };
  });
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

export async function getLibraryFolderCards(module: ModuleType, folderId: string, sort: LibrarySort, filters: LibraryFilters): Promise<LibraryCardVm[]> {
  if (!shouldUseBackendMainPath()) {
    return [];
  }
  const remote = await fetchLibraryFolderCards(module, folderId, { pageSize: 100 });
  return mapAndFilterRemoteCards(remote.items, module, sort, filters);
}

export function buildLibraryRanking(cards: LibraryCardVm[], minimumRatedCount = minimumRatedItemsForRanking): LibraryRankingVm {
  const scored = cards
    .filter((card) => typeof card.score === "number")
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const enoughRatedData = scored.length >= minimumRatedCount;

  return {
    top10: enoughRatedData ? scored.slice(0, 10) : [],
    bottom10: enoughRatedData ? [...scored].reverse().slice(0, 10) : [],
    scoredCount: scored.length,
    minimumRatedCount,
    enoughRatedData
  };
}

export async function getRanking(ownerUserId: string, module: ModuleType) {
  const cards = await getCategoryCards(ownerUserId, module, "rating_desc", {});
  return buildLibraryRanking(cards);
}
