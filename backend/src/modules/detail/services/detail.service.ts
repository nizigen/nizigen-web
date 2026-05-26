import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { DetailRepository } from "@/modules/detail/repositories/detail.repository";
import {
  fetchBangumiSubjectExtract,
  isBangumiDetailCacheFresh,
  parseBangumiSubjectId,
  readBangumiDetailCache,
  type DetailCharacterRow,
  type DetailEpisodeRow,
  type DetailRelationGroupRow
} from "@/modules/detail/services/bangumi-detail-fetcher";
import { buildAnimeDetailLayers } from "@/modules/detail/services/anime-detail-view-model";
import { deriveAnimeCollectionState } from "@/modules/detail/services/anime-collection-state";
import { readCalendarScheduleMeta } from "@/modules/discover/services/calendar-schedule-meta";
import { MangaDexAdapter } from "@/modules/discover/adapters/mangadex-adapter";
import { createVeneraComicSearchAdapters } from "@/modules/discover/adapters/venera-comic-search-adapter";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";
import { SourceChapter } from "@/modules/discover/adapters/discover-adapter.types";
import {
  CreateDetailMomentDto,
  PatchDetailFavoriteDto,
  PatchDetailMomentDto,
  PatchDetailProgressDto,
  PatchDetailRatingDto
} from "@/modules/detail/dto/detail-write.dto";

function readComicChapterCache(metadata: unknown): { total: number; items: DetailEpisodeRow[] } | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return null;
  }
  const chapters = (metadata as { chapters?: unknown }).chapters;
  if (!chapters || typeof chapters !== "object" || Array.isArray(chapters)) {
    return null;
  }
  const rows = (chapters as { items?: unknown }).items;
  if (!Array.isArray(rows)) {
    return null;
  }
  const items = rows
    .map((raw, index) => {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        return null;
      }
      const row = raw as Record<string, unknown>;
      const sort = typeof row.sort === "number" ? row.sort : index + 1;
      const id = typeof row.id === "string" ? stableNumericId(row.id) : index + 1;
      return {
        id,
        type: 0,
        sort,
        title: typeof row.title === "string" ? row.title : `Chapter ${sort}`,
        airdate: typeof row.updatedAt === "string" ? row.updatedAt.slice(0, 10) : null
      };
    })
    .filter((item): item is DetailEpisodeRow => Boolean(item));
  const total = typeof (chapters as { total?: unknown }).total === "number" ? (chapters as { total: number }).total : items.length;
  return { total, items };
}

function normalizeSourceChapters(chapters: SourceChapter[]): SourceChapter[] {
  const sorted = chapters
    .map((chapter, index) => ({
      ...chapter,
      sort: Number.isFinite(chapter.sort) ? chapter.sort : index + 1,
      title: chapter.title?.trim() || `Chapter ${index + 1}`
    }))
    .sort((a, b) => a.sort - b.sort || a.title.localeCompare(b.title, "zh-CN"));
  const seen = new Set<string>();
  const unique: SourceChapter[] = [];
  for (const chapter of sorted) {
    const key = Number.isFinite(chapter.sort) ? `sort:${chapter.sort}` : `id:${chapter.id}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    unique.push(chapter);
  }
  return unique;
}

function stableNumericId(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash || 1;
}

@Injectable()
export class DetailService {
  private readonly chapterAdapters: Record<string, { listChapters(input: { ownerUserId: string; module: ModuleType; sourceItemId: string }): Promise<SourceChapter[]> }>;

  constructor(
    private readonly repo: DetailRepository,
    discoverRepo: DiscoverRepository,
    mangadex: MangaDexAdapter
  ) {
    const veneraAdapters = createVeneraComicSearchAdapters(discoverRepo);
    this.chapterAdapters = {
      [mangadex.source]: mangadex,
      ...Object.fromEntries(veneraAdapters.filter((adapter) => adapter.source === "copy-manga").map((adapter) => [adapter.source, adapter]))
    };
  }

  async getDetail(ownerUserId: string, module: ModuleType, id: string) {
    const [item, progress, rating, moments] = await Promise.all([
      this.repo.getItem(ownerUserId, module, id),
      this.repo.getProgress(ownerUserId, id),
      this.repo.getRating(ownerUserId, id),
      this.repo.getMoments(ownerUserId, id)
    ]);

    if (!item) {
      throw new NotFoundException("NOT_FOUND");
    }

    // Enrich anime / comic / novel from Bangumi when we have a subject id. Best-effort:
    // network failures and rate-limits degrade silently to "no episodes / no summary".
    let summary: string | null = typeof item.notes === "string" ? item.notes : null;
    let totalEpisodes: number | null = null;
    let episodes: DetailEpisodeRow[] = [];
    let characters: DetailCharacterRow[] = [];
    let relations: DetailRelationGroupRow[] = [];
    const nextAiringEpisode = readCalendarScheduleMeta(item.metadata);
    if (item.source === "bangumi" && (item.module === "anime" || item.module === "comic" || item.module === "novel")) {
      const subjectId = parseBangumiSubjectId(item.sourceItemId);
      if (subjectId) {
        try {
          const cached = readBangumiDetailCache(item.metadata);
          if (cached && isBangumiDetailCacheFresh(cached.fetchedAt)) {
            summary = cached.summary;
            totalEpisodes = cached.totalEpisodes;
            episodes = cached.episodes;
            characters = cached.characters;
            relations = cached.relations;
          } else {
            const extract = await fetchBangumiSubjectExtract(subjectId);
            if (extract) {
              summary = extract.summary;
              totalEpisodes = extract.totalEpisodes;
              episodes = extract.episodes;
              characters = extract.characters;
              relations = extract.relations;
            }
          }
        } catch {
          // Swallow: enrichment is opportunistic, not blocking.
        }
      }
    }
    if (item.module === "comic") {
      const cachedChapters = readComicChapterCache(item.metadata);
      if (cachedChapters) {
        episodes = cachedChapters.items;
        totalEpisodes = cachedChapters.total;
      }
    }
    const progressCurrent = progress?.current ?? 0;
    const collectionState = item.module === "anime"
      ? deriveAnimeCollectionState({
          status: item.status,
          progressCurrent,
          totalEpisodes,
          hasFutureAiring: Boolean(nextAiringEpisode)
        })
      : null;
    const animeDetail = item.module === "anime"
      ? buildAnimeDetailLayers({
          item,
          progress,
          summary,
          totalEpisodes,
          episodes,
          characters,
          relations,
          collectionState,
          nextAiringEpisode
        })
      : null;

    return {
      id: item.id,
      module: item.module,
      title: item.title,
      subtitle: item.subtitle,
      coverUrl: item.coverUrl,
      status: item.status,
      progressSummary: progress ? `${progress.current}${progress.total ? `/${progress.total}` : ""} ${progress.unit}` : "未开始",
      score: rating ? Number(rating.score) : null,
      favorite: item.favorite,
      tags: [],
      source: item.source,
      collectionState,
      animeDetail,
      progressUpdatedAt: progress?.updatedAt.toISOString() ?? null,
      ratingUpdatedAt: rating?.updatedAt.toISOString() ?? null,
      nextAiringEpisode,
      summary,
      totalEpisodes,
      episodes,
      characters,
      relations,
      moments: moments.map((moment: { id: string; contentText: string | null; anchorJson: unknown }) => ({
        id: moment.id,
        text: moment.contentText,
        anchor: moment.anchorJson
      }))
    };
  }

  async patchProgress(ownerUserId: string, module: ModuleType, id: string, dto: PatchDetailProgressDto) {
    const item = await this.repo.getItem(ownerUserId, module, id);
    if (!item) {
      throw new NotFoundException("NOT_FOUND");
    }

    const current = await this.repo.getProgress(ownerUserId, id);
    if (!current) {
      const created = await this.repo.createProgress(ownerUserId, id, dto);
      if (module === "comic" && dto.current > 0 && item.status === "planned") {
        await this.repo.patchItemStatus(ownerUserId, id, "in_progress");
      }
      return { id: created.id, updatedAt: created.updatedAt.toISOString() };
    }

    const result = await this.repo.patchProgressWithLock(ownerUserId, id, {
      ...dto,
      expectedUpdatedAt: new Date(dto.expectedUpdatedAt)
    });
    if (!result.count) {
      throw new ConflictException("OPTIMISTIC_LOCK_CONFLICT");
    }
    if (module === "comic" && dto.current > 0 && item.status === "planned") {
      await this.repo.patchItemStatus(ownerUserId, id, "in_progress");
    }
    const next = await this.repo.getProgress(ownerUserId, id);
    return { id: next?.id, updatedAt: next?.updatedAt.toISOString() };
  }

  async syncChapters(ownerUserId: string, module: ModuleType, id: string) {
    const item = await this.repo.getItem(ownerUserId, module, id);
    if (!item) {
      throw new NotFoundException("NOT_FOUND");
    }
    if (module !== "comic" || !item.source || !item.sourceItemId) {
      throw new NotFoundException("CHAPTER_SOURCE_NOT_FOUND");
    }
    const adapter = this.chapterAdapters[item.source];
    if (!adapter) {
      throw new NotFoundException("CHAPTER_SYNC_NOT_SUPPORTED");
    }
    const chapters = await adapter.listChapters({
      ownerUserId,
      module,
      sourceItemId: item.sourceItemId
    });
    const normalized = normalizeSourceChapters(chapters);
    await this.repo.patchItemMetadata(ownerUserId, id, {
      chapters: {
        source: item.source,
        syncedAt: new Date().toISOString(),
        total: normalized.length,
        items: normalized
      }
    });
    return {
      total: normalized.length,
      syncedAt: new Date().toISOString()
    };
  }

  async patchRating(ownerUserId: string, module: ModuleType, id: string, dto: PatchDetailRatingDto) {
    const item = await this.repo.getItem(ownerUserId, module, id);
    if (!item) {
      throw new NotFoundException("NOT_FOUND");
    }

    const current = await this.repo.getRating(ownerUserId, id);
    if (!current) {
      const created = await this.repo.createRating(ownerUserId, id, dto.score);
      return { id: created.id, updatedAt: created.updatedAt.toISOString() };
    }

    const result = await this.repo.patchRatingWithLock(ownerUserId, id, dto.score, new Date(dto.expectedUpdatedAt));
    if (!result.count) {
      throw new ConflictException("OPTIMISTIC_LOCK_CONFLICT");
    }
    const next = await this.repo.getRating(ownerUserId, id);
    return { id: next?.id, updatedAt: next?.updatedAt.toISOString() };
  }

  async createMoment(ownerUserId: string, module: ModuleType, id: string, dto: CreateDetailMomentDto) {
    const item = await this.repo.getItem(ownerUserId, module, id);
    if (!item) {
      throw new NotFoundException("NOT_FOUND");
    }

    const created = await this.repo.createMoment(ownerUserId, item, dto);
    return {
      id: created.id,
      text: created.contentText,
      anchor: created.anchorJson
    };
  }

  async patchMoment(ownerUserId: string, module: ModuleType, id: string, momentId: string, dto: PatchDetailMomentDto) {
    const item = await this.repo.getItem(ownerUserId, module, id);
    if (!item) {
      throw new NotFoundException("NOT_FOUND");
    }

    const current = await this.repo.getMoment(ownerUserId, item.id, momentId);
    if (!current) {
      throw new NotFoundException("MOMENT_NOT_FOUND");
    }

    const nextText = typeof dto.contentText === "string" ? dto.contentText : current.contentText ?? "";
    const updated = await this.repo.patchMoment(ownerUserId, item.id, momentId, {
      contentText: nextText
    });
    if (!updated) {
      throw new NotFoundException("MOMENT_NOT_FOUND");
    }

    return {
      id: updated.id,
      text: updated.contentText,
      anchor: updated.anchorJson
    };
  }

  async deleteMoment(ownerUserId: string, module: ModuleType, id: string, momentId: string) {
    const item = await this.repo.getItem(ownerUserId, module, id);
    if (!item) {
      throw new NotFoundException("NOT_FOUND");
    }

    const result = await this.repo.deleteMoment(ownerUserId, item.id, momentId);
    if (!result.count) {
      throw new NotFoundException("MOMENT_NOT_FOUND");
    }

    return { id: momentId, deleted: true };
  }

  async patchFavorite(ownerUserId: string, module: ModuleType, id: string, dto: PatchDetailFavoriteDto) {
    const item = await this.repo.getItem(ownerUserId, module, id);
    if (!item) {
      throw new NotFoundException("NOT_FOUND");
    }

    await this.repo.patchFavorite(ownerUserId, id, dto.favorite);
    return { id, favorite: dto.favorite };
  }

  async removeItem(ownerUserId: string, module: ModuleType, id: string) {
    const item = await this.repo.getItem(ownerUserId, module, id);
    if (!item) {
      throw new NotFoundException("NOT_FOUND");
    }

    await this.repo.removeItem(ownerUserId, id);
    return { id, removed: true };
  }
}
