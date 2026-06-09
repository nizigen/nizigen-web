import { mockItems, mockProgress, mockRatings } from "@/data/mock-content";
import { ModuleType } from "@/domain/entities/common";
import { buildImageProxyUrl } from "@/lib/image/proxy";
import { ApiClientError, shouldUseBackendMainPath } from "@/lib/api/client";
import type { CareerScoreDimensionKey } from "@/modules/detail/shared/services/career-score";
import {
  createDetailMoment,
  deleteDetailItem,
  fetchDetailVm,
  patchDetailFavorite,
  patchDetailProgress,
  patchDetailRating,
  syncDetailChapters
} from "@/modules/detail/shared/api/detail-api";
import { removeDiscoverSourceFavorite } from "@/modules/discover/api/discover-api";
import { runDiscoverPreviewSourceFavoriteAction } from "@/modules/discover/services/discover-service";
import { moveLibraryItemsToFolder, removeLibraryItemFromFolder } from "@/modules/library/api/library-api";

export type DetailEpisode = {
  id: number;
  type: number;
  sort: number;
  title: string;
  airdate: string | null;
  sourceChapterId?: string | null;
};

export type DetailCharacter = {
  id: number;
  name: string;
  role: string;
  cv: string | null;
  avatarUrl: string | null;
};

export type DetailCollectionState = {
  key: string;
  label: string;
};

export type DetailAnimeLayers = {
  subject: {
    id: string;
    module: ModuleType;
    title: string;
    subtitle?: string | null;
    coverUrl?: string | null;
    source?: string | null;
    sourceItemId?: string | null;
    summary?: string | null;
    totalEpisodes?: number | null;
  };
  collection: {
    favorite: boolean;
    rawStatus: string;
    state?: DetailCollectionState | null;
  };
  progressState: {
    current: number;
    total?: number | null;
    unit: string;
    rawStatus: string;
    updatedAt?: string | null;
    state?: DetailCollectionState | null;
  };
  airing: {
    nextEpisode?: {
      occurAt: string;
      episodeNumber?: number;
      episodeLabel?: string;
      provider?: string;
      recurrence?: string;
    } | null;
    recurrence?: string | null;
    provider?: string | null;
    hasFutureAiring: boolean;
  };
  episodeList: {
    total?: number | null;
    items: DetailEpisode[];
  };
  characters: DetailCharacter[];
  relations?: Array<{
    relation: string;
    items: Array<{ id: number; title: string; subtitle: string | null; releaseDate: string | null; coverUrl: string | null }>;
  }>;
};

export type DetailVm = {
  id: string;
  module: ModuleType;
  title: string;
  subtitle?: string;
  coverUrl?: string;
  status: string;
  collectionState?: {
    key: string;
    label: string;
  } | null;
  animeDetail?: DetailAnimeLayers | null;
  progressSummary: string;
  score?: number;
  scoreDimensions?: Partial<Record<CareerScoreDimensionKey, number | null>>;
  favorite: boolean;
  tags: string[];
  source?: string;
  sourceItemId?: string;
  sourceProgress?: {
    current: number;
    unit: string;
    chapterTitle?: string | null;
    chapterId?: string | null;
    updatedAt?: string | null;
  } | null;
  summary?: string;
  totalEpisodes?: number;
  episodes?: DetailEpisode[];
  characters?: DetailCharacter[];
  relations?: Array<{
    relation: string;
    items: Array<{ id: number; title: string; subtitle: string | null; releaseDate: string | null; coverUrl: string | null }>;
  }>;
  progressUpdatedAt?: string | null;
  ratingUpdatedAt?: string | null;
  nextAiringEpisode?: {
    occurAt: string;
    episodeNumber?: number;
    episodeLabel?: string;
    provider?: string;
    recurrence?: string;
  } | null;
  moments: Array<{
    id: string;
    text: string;
    anchor?: string;
    attachments?: Array<{ assetId: string; thumbnailUrl: string; caption?: string | null }>;
  }>;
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
    collectionState: null,
    animeDetail: null,
    progressSummary: progress ? `${progress.current}${progress.total ? `/${progress.total}` : ""} ${progress.unit}` : "未开始",
    score: rating?.score,
    scoreDimensions: {},
    favorite: Boolean(item.favorite),
    tags: item.tags,
    source: item.source,
    sourceItemId: item.sourceItemId,
    moments: [
      { id: `${id}-m1`, text: "这集演出节奏非常好", anchor: module === "anime" ? "EP 6" : undefined },
      { id: `${id}-m2`, text: "角色塑造更完整了" }
    ]
  };
}

function toAnchorText(anchor: unknown): string | undefined {
  if (anchor && typeof anchor === "object") {
    const row = anchor as Record<string, unknown>;
    if (typeof row.label === "string" && row.label.trim()) {
      return row.label.trim();
    }
    if (typeof row.episode === "number" && Number.isFinite(row.episode)) {
      return `第 ${row.episode} 话`;
    }
    if ("type" in row) {
      const type = row.type;
      if (typeof type === "string" && type !== "manual-note" && type !== "phase5-form") {
        return type;
      }
    }
    return undefined;
  }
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

function normalizeMomentAttachments(raw: unknown): Array<{ assetId: string; thumbnailUrl: string; caption?: string | null }> | undefined {
  if (!Array.isArray(raw)) {
    return undefined;
  }
  const normalized: Array<{ assetId: string; thumbnailUrl: string; caption?: string | null }> = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") {
      continue;
    }
    const row = item as Record<string, unknown>;
    if (typeof row.assetId !== "string" || typeof row.thumbnailUrl !== "string") {
      continue;
    }
    normalized.push({
      assetId: row.assetId,
      thumbnailUrl: row.thumbnailUrl,
      caption: typeof row.caption === "string" ? row.caption : null
    });
  }
  return normalized.length > 0 ? normalized : undefined;
}

function toMomentAttachments(
  anchor: unknown,
  attachments?: unknown
): Array<{ assetId: string; thumbnailUrl: string; caption?: string | null }> | undefined {
  const direct = normalizeMomentAttachments(attachments);
  if (direct && direct.length > 0) {
    return direct;
  }
  if (!anchor || typeof anchor !== "object") {
    return undefined;
  }
  return normalizeMomentAttachments((anchor as { attachments?: unknown }).attachments);
}

async function getDetailVmFromApi(module: ModuleType, id: string, nonce?: string): Promise<DetailVm | null> {
  const remote = await fetchDetailVm(module, id, nonce);
  return {
    id: remote.id,
    module: remote.module,
    title: remote.title,
    subtitle: remote.subtitle ?? undefined,
    coverUrl: buildImageProxyUrl((remote as { coverUrl?: string | null }).coverUrl) ?? undefined,
    status: remote.status,
    collectionState: remote.collectionState ?? undefined,
    animeDetail: remote.animeDetail ?? undefined,
    progressSummary: remote.progressSummary,
    score: remote.score ?? undefined,
    scoreDimensions: normalizeScoreDimensions(remote.scoreDimensions),
    favorite: remote.favorite,
    tags: remote.tags,
    source: remote.source ?? undefined,
    sourceItemId: remote.sourceItemId ?? undefined,
    sourceProgress: remote.sourceProgress ?? undefined,
    summary: remote.summary ?? undefined,
    totalEpisodes: remote.totalEpisodes ?? undefined,
    episodes: remote.episodes ?? undefined,
    characters: remote.characters ?? undefined,
    relations: remote.relations ?? undefined,
    progressUpdatedAt: remote.progressUpdatedAt ?? undefined,
    ratingUpdatedAt: remote.ratingUpdatedAt ?? undefined,
    nextAiringEpisode: remote.nextAiringEpisode ?? undefined,
    moments: remote.moments.map((moment) => ({
      id: moment.id,
      text: moment.text ?? "",
      anchor: toAnchorText(moment.anchor),
      attachments: toMomentAttachments(moment.anchor, moment.attachments)?.map((attachment) => ({
        ...attachment,
        thumbnailUrl: buildImageProxyUrl(attachment.thumbnailUrl) ?? attachment.thumbnailUrl
      }))
    }))
  };
}

function normalizeScoreDimensions(value: unknown): Partial<Record<CareerScoreDimensionKey, number | null>> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  const allowedKeys = new Set(["story", "character", "craft", "soundMood", "personalAffinity"]);
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([key]) => allowedKeys.has(key))
      .map(([key, score]) => [key, typeof score === "number" && Number.isFinite(score) ? score : null])
  ) as Partial<Record<CareerScoreDimensionKey, number | null>>;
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

async function getDetailVmForWrite(ownerUserId: string, module: ModuleType, id: string): Promise<DetailVm | null> {
  if (!shouldUseBackendMainPath()) {
    return getDetailVmFromMock(ownerUserId, module, id);
  }
  try {
    return await getDetailVmFromApi(module, id, `write-${Date.now()}`);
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
  | "set-favorite-false"
  | "quick-favorite"
  | "add-to-folder"
  | "remove-from-folder"
  | "add-source-favorite"
  | "remove-source-favorite"
  | "sync-chapters";

export function formatDetailWriteError(error: unknown): string {
  if (error instanceof ApiClientError) {
    const code = error.code ?? error.message;
    if (code === "OPTIMISTIC_LOCK_CONFLICT") {
      return "保存失败: OPTIMISTIC_LOCK_CONFLICT。当前记录已被更新，请刷新后再重新提交，避免覆盖新数据。";
    }
    return `保存失败: ${code}`;
  }
  if (error instanceof Error && error.message.includes("OPTIMISTIC_LOCK_CONFLICT")) {
    return "保存失败: OPTIMISTIC_LOCK_CONFLICT。当前记录已被更新，请刷新后再重新提交，避免覆盖新数据。";
  }
  return "保存失败: UNKNOWN_ERROR";
}

function formatSourceFavoriteRemoveError(error: unknown): string {
  const message = error instanceof ApiClientError ? (error.code ?? error.message) : error instanceof Error ? error.message : "UNKNOWN_ERROR";
  if (message.includes("LOGIN_REQUIRED") || message.includes("HTTP_401") || message.includes("HTTP_403")) {
    return "需要重新登录这个来源账号";
  }
  if (message.includes("SOURCE_FAVORITE_MUTATION_NOT_SUPPORTED")) {
    return "这个来源暂时不支持远端移除收藏";
  }
  if (message.includes("SOURCE_FAVORITE_ITEM_REQUIRED")) {
    return "来源条目信息不完整";
  }
  return "来源请求失败，请稍后再试";
}

export async function runDetailWriteAction(
  ownerUserId: string,
  module: ModuleType,
  id: string,
  action?: string,
  params?: { target?: string; score?: string }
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
      action === "set-favorite-false" ||
      action === "quick-favorite" ||
      action === "add-to-folder" ||
      action === "remove-from-folder" ||
      action === "add-source-favorite" ||
      action === "remove-source-favorite" ||
      action === "sync-chapters"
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
      await deleteDetailItem(module, id);
      return "已从内容库移除。";
    }

    if (action === "quick-favorite") {
      const folderId = params?.target?.trim();
      await patchDetailFavorite(module, id, true);
      if (!folderId) {
        return "已快速收藏到本地记录。";
      }
      const result = await moveLibraryItemsToFolder(module, folderId, [id]);
      return result.moved > 0 ? "已快速收藏到默认目录。" : "已加入本地记录，但默认目录暂时不可用。";
    }

    if (action === "add-to-folder") {
      const folderId = params?.target?.trim();
      if (!folderId) {
        return "加入本地目录失败：没有选中目录";
      }
      const result = await moveLibraryItemsToFolder(module, folderId, [id]);
      return result.moved > 0 ? "已加入本地目录。" : "加入本地目录失败：目录不存在或作品不在内容库";
    }

    if (action === "remove-from-folder") {
      const folderId = params?.target?.trim();
      if (!folderId) {
        return "移出本地目录失败：没有选中目录";
      }
      const result = await removeLibraryItemFromFolder(module, folderId, id);
      return result.removed > 0 ? "已从本地目录移出，作品仍保留在内容库。" : "移出本地目录失败：作品不在这个目录里";
    }

    if (action === "add-source-favorite") {
      if (module === "circle") {
        return "加入来源收藏失败：这个来源暂时不支持远端收藏";
      }
      const vm = await getDetailVmForWrite(ownerUserId, module, id);
      if (!vm) {
        return "加入来源收藏失败：NOT_FOUND";
      }
      if (!vm.source || !vm.sourceItemId) {
        return "加入来源收藏失败：来源条目信息不完整";
      }
      const result = await runDiscoverPreviewSourceFavoriteAction(module, vm.sourceItemId, vm.source, params?.target);
      return result.message;
    }

    if (action === "remove-source-favorite") {
      if (module === "circle") {
        return "移除来源收藏失败：这个来源暂时不支持远端收藏";
      }
      const vm = await getDetailVmForWrite(ownerUserId, module, id);
      if (!vm) {
        return "移除来源收藏失败：NOT_FOUND";
      }
      if (!vm.source || !vm.sourceItemId) {
        return "移除来源收藏失败：来源条目信息不完整";
      }
      try {
        await removeDiscoverSourceFavorite({
          module,
          source: vm.source,
          sourceItemId: vm.sourceItemId,
          folderId: params?.target?.trim() || undefined
        });
        return "已从来源收藏移除。";
      } catch (error) {
        return `移除来源收藏失败：${formatSourceFavoriteRemoveError(error)}`;
      }
    }

    if (action === "sync-chapters") {
      const page = Number.parseInt(params?.target ?? "1", 10) || 1;
      const result = await syncDetailChapters(module, id, { page, pageSize: 500 });
      return result.hasMore
        ? `章节已同步：${result.total} 话；还有更多，继续同步下一页`
        : `章节已同步：${result.total} 话`;
    }

    const vm = await getDetailVmForWrite(ownerUserId, module, id);
    if (!vm) {
      return "保存失败: NOT_FOUND";
    }

    if (action === "update-progress") {
      const expectedUpdatedAt = vm.progressUpdatedAt ?? new Date().toISOString();
      const [currentRaw, totalRaw] = vm.progressSummary.split(" ")[0]?.split("/") ?? [];
      const current = Number.parseInt(params?.target ?? currentRaw ?? "0", 10) || 0;
      const total = totalRaw ? Number.parseInt(totalRaw, 10) || undefined : vm.animeDetail?.episodeList.total ?? vm.totalEpisodes;
      await patchDetailProgress(module, id, {
        current,
        total,
        unit: module === "comic" ? "chapter" : vm.progressSummary.includes("chapter") ? "chapter" : "episode",
        status: module === "comic" && current > 0 && vm.status === "planned" ? "in_progress" : vm.status,
        expectedUpdatedAt
      });
      return "进度已提交到后端。";
    }

    if (action === "update-rating") {
      const expectedUpdatedAt = vm.ratingUpdatedAt ?? vm.progressUpdatedAt ?? new Date().toISOString();
      const nextScore = Number.parseFloat(params?.score ?? "");
      const score = Number.isFinite(nextScore)
        ? nextScore
        : typeof vm.score === "number"
          ? Math.min(10, Number((vm.score + 0.1).toFixed(1)))
          : 7.5;
      await patchDetailRating(module, id, {
        score,
        expectedUpdatedAt
      });
      return `评分已提交到后端: ${score.toFixed(1)}`;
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
      const expectedUpdatedAt = vm.ratingUpdatedAt ?? vm.progressUpdatedAt ?? new Date().toISOString();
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
