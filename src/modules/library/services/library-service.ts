import { mockItems, mockProgress, mockRatings } from "@/data/mock-content";
import { ModuleType, StatusState } from "@/domain/entities/common";
import { shouldUseBackendMainPath } from "@/lib/api/client";
import { buildImageProxyUrl } from "@/lib/image/proxy";
import { fetchLibraryCards, fetchLibraryFolderCards } from "@/modules/library/api/library-api";

export type LibrarySort = "recent_updated" | "oldest_updated" | "manual" | "title" | "rating_desc";
export type LibraryCollectionState = "all" | "active" | "completed" | "not_on_air" | "continue" | "waiting" | "paused" | "dropped" | "planned" | "read" | "unread";

export type LibraryFilters = {
  status?: StatusState;
  collectionState?: LibraryCollectionState;
  tag?: string;
  q?: string;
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
  subtitle?: string;
  coverUrl?: string;
  status: StatusState;
  statusLabel: string;
  progressLabel: string;
  progressCurrent?: number;
  progressTotal?: number;
  score?: number;
  updatedAt: string;
  tags?: string[];
  aliases?: string[];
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
  read: "已读完",
  unread: "未读完",
  paused: "暂停",
  dropped: "弃追",
  planned: "想看"
};

const traditionalToSimplified: Record<string, string> = {
  愛: "爱",
  讀: "读",
  書: "书",
  學: "学",
  戀: "恋",
  戰: "战",
  聖: "圣",
  體: "体",
  視: "视",
  覺: "觉",
  網: "网",
  絡: "络",
  語: "语",
  輕: "轻",
  異: "异",
  轉: "转",
  為: "为",
  個: "个",
  這: "这",
  那: "那",
  與: "与",
  後: "后",
  會: "会",
  開: "开",
  間: "间",
  閱: "阅",
  畫: "画",
  漫: "漫",
  題: "题",
  預: "预",
  頁: "页",
  進: "进",
  過: "过",
  還: "还",
  長: "长",
  門: "门",
  風: "风",
  龍: "龙",
  馬: "马"
};

function foldSearchText(input: string): string {
  return input
    .normalize("NFKC")
    .split("")
    .map((char) => traditionalToSimplified[char] ?? char)
    .join("")
    .toLocaleLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function libraryCardMatchesSearchQuery(card: Pick<LibraryCardVm, "title" | "subtitle" | "tags" | "aliases">, query?: string): boolean {
  const foldedQuery = foldSearchText(query ?? "");
  if (!foldedQuery) {
    return true;
  }
  const haystack = foldSearchText([
    card.title,
    card.subtitle,
    ...(card.tags ?? []),
    ...(card.aliases ?? [])
  ].filter(Boolean).join(" "));
  return foldedQuery.split(" ").every((token) => haystack.includes(token));
}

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

export function getLibraryCardReadState(card: Pick<LibraryCardVm, "module" | "progressCurrent" | "progressTotal">): "read" | "unread" | null {
  if (card.module !== "comic" || typeof card.progressTotal !== "number" || card.progressTotal <= 0) {
    return null;
  }
  const current = typeof card.progressCurrent === "number" && Number.isFinite(card.progressCurrent) ? Math.max(0, card.progressCurrent) : 0;
  return current >= card.progressTotal ? "read" : "unread";
}

export function getLibraryCardProgressText(card: Pick<LibraryCardVm, "module" | "progressCurrent" | "progressTotal" | "progressLabel">): string {
  const current = typeof card.progressCurrent === "number" && Number.isFinite(card.progressCurrent) ? Math.max(0, card.progressCurrent) : null;
  const total = typeof card.progressTotal === "number" && Number.isFinite(card.progressTotal) && card.progressTotal > 0 ? card.progressTotal : null;
  if (current !== null && total !== null) {
    return `${current}/${total}`;
  }
  if (card.module === "comic" && current !== null && current > 0) {
    return `读到第 ${current} 章`;
  }
  return card.progressLabel;
}

function readCollectionState(card: LibraryCardVm): string {
  const state = deriveAnimeShelfState(card).key ?? card.collectionStateKey ?? card.status;
  return state === "in_progress" ? "continue" : state;
}

function matchesCollectionState(card: LibraryCardVm, state: LibraryCollectionState): boolean {
  if (state === "all") {
    return true;
  }
  if (state === "read" || state === "unread") {
    return getLibraryCardReadState(card) === state;
  }
  return readCollectionState(card) === state;
}

export function filterAndSortCards(cards: LibraryCardVm[], sort: LibrarySort, filters: LibraryFilters): LibraryCardVm[] {
  const filtered = cards.filter((row) => {
    if (filters.collectionState && !matchesCollectionState(row, filters.collectionState)) {
      return false;
    }
    if (filters.status && row.status !== filters.status) {
      return false;
    }
    if (filters.tag && !(row.tags ?? []).includes(filters.tag)) {
      return false;
    }
    if (filters.q && !libraryCardMatchesSearchQuery(row, filters.q)) {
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
  if (sort === "manual") {
    return sorted;
  }
  if (sort === "title") {
    sorted.sort((a, b) => a.title.localeCompare(b.title));
  } else if (sort === "rating_desc") {
    sorted.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  } else if (sort === "oldest_updated") {
    sorted.sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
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
        subtitle: undefined,
        coverUrl: buildImageProxyUrl(item.coverUrl) ?? item.coverUrl,
        status: item.status,
        statusLabel: statusLabels[item.status] ?? item.status,
        progressLabel,
        progressCurrent: progressParts.current,
        progressTotal: progressParts.total,
        score: ratingMap.get(item.id),
        updatedAt: item.updatedAt,
        tags: item.tags,
        aliases: [],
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
      subtitle: item.subtitle ?? undefined,
      coverUrl: buildImageProxyUrl(item.coverUrl) ?? item.coverUrl ?? undefined,
      status: item.status as StatusState,
      statusLabel: statusLabels[item.status] ?? item.status,
      progressLabel,
      progressCurrent: item.progressCurrent ?? progressParts.current,
      progressTotal: item.progressTotal ?? item.totalEpisodes ?? progressParts.total,
      score: item.score ?? undefined,
      updatedAt: item.updatedAt ?? new Date(0).toISOString(),
      tags: item.tags ?? [],
      aliases: item.aliases ?? [],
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
  const remote = await fetchLibraryFolderCards(module, folderId, { pageSize: 100, sort });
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
