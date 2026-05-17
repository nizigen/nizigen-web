import { mockItems, mockProgress, mockRatings } from "@/data/mock-content";
import { ModuleType } from "@/domain/entities/common";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import { createDetailMoment, fetchDetailVm, patchDetailFavorite, patchDetailProgress, patchDetailRating } from "@/modules/detail/shared/api/detail-api";

export type DetailEpisode = {
  id: number;
  type: number;
  sort: number;
  title: string;
  airdate: string | null;
};

export type DetailCharacter = {
  id: number;
  name: string;
  role: string;
  cv: string | null;
  avatarUrl: string | null;
};

export type DetailVm = {
  id: string;
  module: ModuleType;
  title: string;
  subtitle?: string;
  coverUrl?: string;
  status: string;
  progressSummary: string;
  score?: number;
  favorite: boolean;
  tags: string[];
  source?: string;
  summary?: string;
  totalEpisodes?: number;
  episodes?: DetailEpisode[];
  characters?: DetailCharacter[];
  moments: Array<{ id: string; text: string; anchor?: string }>;
};

function getDetailVmFromMock(ownerUserId: string, module: ModuleType, id: string): DetailVm | null {
  const item = mockItems.find((row) => row.ownerUserId === ownerUserId && row.module === module && row.id === id);
  if (!item) {
    return null;
  }

  const progress = mockProgress.find((row) => row.ownerUserId === ownerUserId && row.itemId === id);
  const rating = mockRatings.find((row) => row.ownerUserId === ownerUserId && row.itemId === id);

  return {
    id: item.id,
    module: item.module,
    title: item.title,
    subtitle: item.subtitle,
    coverUrl: (item as { coverUrl?: string }).coverUrl,
    status: item.status,
    progressSummary: progress ? `${progress.current}${progress.total ? `/${progress.total}` : ""} ${progress.unit}` : "未开始",
    score: rating?.score,
    favorite: Boolean(item.favorite),
    tags: item.tags,
    source: item.source,
    moments: [
      { id: `${id}-m1`, text: "这集演出节奏非常好", anchor: module === "anime" ? "EP 6" : undefined },
      { id: `${id}-m2`, text: "角色塑造更完整了" }
    ]
  };
}

function toAnchorText(anchor: unknown): string | undefined {
  if (typeof anchor === "string") {
    return anchor;
  }
  if (!anchor) {
    return undefined;
  }
  try {
    return JSON.stringify(anchor);
  } catch {
    return undefined;
  }
}

async function getDetailVmFromApi(module: ModuleType, id: string): Promise<DetailVm | null> {
  const remote = await fetchDetailVm(module, id);
  return {
    id: remote.id,
    module: remote.module,
    title: remote.title,
    subtitle: remote.subtitle ?? undefined,
    coverUrl: (remote as { coverUrl?: string | null }).coverUrl ?? undefined,
    status: remote.status,
    progressSummary: remote.progressSummary,
    score: remote.score ?? undefined,
    favorite: remote.favorite,
    tags: remote.tags,
    source: remote.source ?? undefined,
    summary: remote.summary ?? undefined,
    totalEpisodes: remote.totalEpisodes ?? undefined,
    episodes: remote.episodes ?? undefined,
    characters: remote.characters ?? undefined,
    moments: remote.moments.map((moment) => ({
      id: moment.id,
      text: moment.text ?? "",
      anchor: toAnchorText(moment.anchor)
    }))
  };
}

export async function getDetailVm(ownerUserId: string, module: ModuleType, id: string): Promise<DetailVm | null> {
  if (!shouldUseBackendMainPath()) {
    return getDetailVmFromMock(ownerUserId, module, id);
  }

  try {
    return await getDetailVmFromApi(module, id);
  } catch {
    return getDetailVmFromMock(ownerUserId, module, id);
  }
}

export type DetailWriteAction =
  | "update-progress"
  | "update-rating"
  | "create-moment"
  | "force-rating-conflict"
  | "set-favorite-true"
  | "set-favorite-false";

function formatDetailWriteError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return `保存失败: ${error.code ?? error.message}`;
  }
  return "保存失败: UNKNOWN_ERROR";
}

export async function runDetailWriteAction(
  ownerUserId: string,
  module: ModuleType,
  id: string,
  action?: string
): Promise<string | null> {
  if (!action) {
    return null;
  }

  if (!shouldUseBackendMainPath()) {
    if (
      action === "update-progress" ||
      action === "update-rating" ||
      action === "create-moment" ||
      action === "set-favorite-true" ||
      action === "set-favorite-false"
    ) {
      return "当前离线，这次修改还没有真正写进去。";
    }
    return null;
  }

  try {
    if (action === "set-favorite-true") {
      await patchDetailFavorite(module, id, true);
      return "已加入收藏。";
    }

    if (action === "set-favorite-false") {
      await patchDetailFavorite(module, id, false);
      return "已取消收藏。";
    }

    const vm = await getDetailVm(ownerUserId, module, id);
    if (!vm) {
      return "保存失败: NOT_FOUND";
    }

    const expectedUpdatedAt = new Date().toISOString();

    if (action === "update-progress") {
      const [currentRaw, totalRaw] = vm.progressSummary.split(" ")[0]?.split("/") ?? [];
      const current = Number.parseInt(currentRaw ?? "0", 10) || 0;
      const total = totalRaw ? Number.parseInt(totalRaw, 10) || undefined : undefined;
      await patchDetailProgress(module, id, {
        current: current + 1,
        total,
        unit: vm.progressSummary.includes("chapter") ? "chapter" : "episode",
        status: vm.status,
        expectedUpdatedAt
      });
      return "进度已提交到后端。";
    }

    if (action === "update-rating") {
      const nextScore = typeof vm.score === "number" ? Math.min(10, Number((vm.score + 0.1).toFixed(1))) : 7.5;
      await patchDetailRating(module, id, {
        score: nextScore,
        expectedUpdatedAt
      });
      return `评分已提交到后端: ${nextScore.toFixed(1)}`;
    }

    if (action === "create-moment") {
      await createDetailMoment(module, id, {
        contentText: `自动记录于 ${new Date().toLocaleString("zh-CN", { hour12: false })}`,
        anchor: { type: "quick-note" }
      });
      return "已新增一条 moment 到后端。";
    }

    if (action === "force-rating-conflict") {
      const baselineScore = typeof vm.score === "number" ? vm.score : 7.5;
      try {
        await patchDetailRating(module, id, {
          score: baselineScore,
          expectedUpdatedAt
        });
      } catch {
        // Ignore first write result; second write is used to deterministically verify conflict handling.
      }
      await patchDetailRating(module, id, {
        score: Math.min(10, Number((baselineScore + 0.1).toFixed(1))),
        expectedUpdatedAt: "2000-01-01T00:00:00.000Z"
      });
      return "冲突模拟未触发（请检查后端锁语义）。";
    }
  } catch (error) {
    return formatDetailWriteError(error);
  }

  return null;
}
