export type AnimeCollectionStateKey =
  | "not_on_air"
  | "continue"
  | "waiting"
  | "completed"
  | "paused"
  | "dropped"
  | "planned";

export type AnimeCollectionState = {
  key: AnimeCollectionStateKey;
  label: string;
};

export function labelAnimeCollectionState(key: AnimeCollectionStateKey): string {
  if (key === "not_on_air") return "未开播";
  if (key === "continue") return "继续看";
  if (key === "waiting") return "已看待更新";
  if (key === "completed") return "完结";
  if (key === "paused") return "暂停";
  if (key === "dropped") return "弃追";
  return "想看";
}

export function deriveAnimeCollectionState(input: {
  status: string;
  progressCurrent: number;
  totalEpisodes?: number | null;
  hasFutureAiring: boolean;
}): AnimeCollectionState {
  const current = Number.isFinite(input.progressCurrent) ? input.progressCurrent : 0;
  const totalEpisodes = typeof input.totalEpisodes === "number" ? input.totalEpisodes : null;
  const isComplete = totalEpisodes !== null && totalEpisodes > 0 && current >= totalEpisodes;

  if (input.status === "dropped") {
    return { key: "dropped", label: labelAnimeCollectionState("dropped") };
  }

  if (input.status === "paused") {
    return { key: "paused", label: labelAnimeCollectionState("paused") };
  }

  if (input.status === "completed" || isComplete) {
    return { key: "completed", label: labelAnimeCollectionState("completed") };
  }

  if (input.status === "planned") {
    const key = input.hasFutureAiring ? "not_on_air" : "planned";
    return { key, label: labelAnimeCollectionState(key) };
  }

  if (input.hasFutureAiring && current > 0) {
    return { key: "waiting", label: labelAnimeCollectionState("waiting") };
  }

  if (current > 0) {
    return { key: "continue", label: labelAnimeCollectionState("continue") };
  }

  if (input.hasFutureAiring) {
    return { key: "not_on_air", label: labelAnimeCollectionState("not_on_air") };
  }

  return { key: "continue", label: labelAnimeCollectionState("continue") };
}
