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
import { readAnimeTotalEpisodes } from "@/modules/detail/services/anime-metadata";
import { buildAnimeDetailLayers } from "@/modules/detail/services/anime-detail-view-model";
import { deriveAnimeCollectionState } from "@/modules/detail/services/anime-collection-state";
import { hasGenericComicChapterPlaceholder, isGenericComicReadEntryTitle, readComicSourceProgress, readComicSourceProgressCurrent, readComicTotalChapters } from "@/modules/detail/services/comic-metadata";
import { normalizeChapterTitle } from "@/modules/detail/services/chapter-title-normalization";
import { readCalendarScheduleMeta, summarizeComicChapterUpdates } from "@/modules/discover/services/calendar-schedule-meta";
import { MangaDexAdapter } from "@/modules/discover/adapters/mangadex-adapter";
import { createVeneraComicSearchAdapters } from "@/modules/discover/adapters/venera-comic-search-adapter";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";
import { DiscoverHit, ListChaptersInput, SourceChapter } from "@/modules/discover/adapters/discover-adapter.types";
import { suggestMomentTags } from "@/modules/detail/services/moment-suggestions";
import { buildScreenshotOcrSuggestion, mergeScreenshotOcrIntoAnchor } from "@/modules/detail/services/screenshot-ocr";
import {
  CreateDetailMomentDto,
  PatchDetailFavoriteDto,
  PatchDetailMomentDto,
  PatchDetailProgressDto,
  PatchDetailRatingDto
} from "@/modules/detail/dto/detail-write.dto";

const CAREER_SCORE_DIMENSION_KEYS = ["story", "character", "craft", "soundMood", "personalAffinity"] as const;

type CareerScoreDimensionKey = (typeof CAREER_SCORE_DIMENSION_KEYS)[number];
type CareerScoreDimensions = Partial<Record<CareerScoreDimensionKey, number | null>>;

function isRecord(input: unknown): input is Record<string, unknown> {
  return Boolean(input && typeof input === "object" && !Array.isArray(input));
}

function normalizeCareerScoreValue(value: unknown): number | null {
  const parsed = typeof value === "number" ? value : typeof value === "string" ? Number.parseFloat(value) : Number.NaN;
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return Math.min(10, Math.max(0, Number(parsed.toFixed(1))));
}

function normalizeCareerScoreDimensions(value: unknown): CareerScoreDimensions {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  const row = value as Record<string, unknown>;
  return Object.fromEntries(
    CAREER_SCORE_DIMENSION_KEYS.map((key) => [key, normalizeCareerScoreValue(row[key])]).filter(([, score]) => typeof score === "number")
  ) as CareerScoreDimensions;
}

function readCareerScoreDimensions(metadata: unknown): CareerScoreDimensions {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return {};
  }
  return normalizeCareerScoreDimensions((metadata as { careerScoreDimensions?: unknown }).careerScoreDimensions);
}

function isDateOnlyText(input: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(input.trim());
}

function readSummaryText(input: unknown): string | null {
  if (typeof input !== "string") {
    return null;
  }
  const summary = input.trim();
  return summary && !isDateOnlyText(summary) ? summary : null;
}

function readDetailSummary(metadata: unknown, notes: unknown): string | null {
  const noteSummary = readSummaryText(notes);
  if (noteSummary) {
    return noteSummary;
  }
  if (!isRecord(metadata)) {
    return null;
  }
  return readSummaryText(metadata.summary) ?? readSummaryText(metadata.description) ?? readSummaryText(metadata.brief);
}

function formatProgressSummary(module: ModuleType, metadata: unknown, progress: { current: number; total: number | null; unit: string } | null): string {
  if (!progress) {
    return "未开始";
  }
  if (module !== "comic") {
    return `${progress.current}${progress.total ? `/${progress.total}` : ""} ${progress.unit}`;
  }
  const sourceCurrent = readComicSourceProgressCurrent(metadata);
  const current = sourceCurrent !== null ? Math.max(progress.current, sourceCurrent) : progress.current;
  const trustedTotal = readComicTotalChapters(metadata);
  const rawTotal = typeof progress.total === "number" && progress.total > 0 ? progress.total : null;
  const total = trustedTotal ?? (hasGenericComicChapterPlaceholder(metadata) && rawTotal === 1 ? null : rawTotal);
  return `${current}${total ? `/${total}` : ""} ${progress.unit}`;
}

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
  const firstRow = rows[0];
  const hasOnlyGenericReadEntry = rows.length === 1 && isRecord(firstRow) && isGenericComicReadEntryTitle(firstRow.title);
  const items = (hasOnlyGenericReadEntry ? [] : rows)
    .map((raw, index) => {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        return null;
      }
      const row = raw as Record<string, unknown>;
      const sort = typeof row.sort === "number" ? row.sort : index + 1;
      const sourceChapterId = typeof row.id === "string" ? row.id : null;
      const id = sourceChapterId ? stableNumericId(sourceChapterId) : index + 1;
      return {
        id,
        type: 0,
        sort,
        title: typeof row.title === "string" ? row.title : `Chapter ${sort}`,
        airdate: typeof row.updatedAt === "string" ? row.updatedAt.slice(0, 10) : null,
        sourceChapterId
      };
    })
    .filter((item): item is DetailEpisodeRow => Boolean(item));
  const total = typeof (chapters as { total?: unknown }).total === "number" && (chapters as { total: number }).total > 0
    ? (chapters as { total: number }).total
    : items.length;
  if (total <= 0 && items.length === 0) {
    return null;
  }
  return { total, items };
}

function normalizeSourceChapters(chapters: SourceChapter[]): SourceChapter[] {
  const sorted = chapters
    .map((chapter, index) => ({
      ...chapter,
      sort: Number.isFinite(chapter.sort) ? chapter.sort : index + 1,
      title: chapter.title?.trim() || `Chapter ${index + 1}`
    }))
    .map((chapter) => ({
      ...chapter,
      titleNormalized: normalizeChapterTitle({
        title: chapter.title,
        number: chapter.number,
        sort: chapter.sort
      })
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

function readComicChapterSourceCache(metadata: unknown, source: string): { total: number; items: SourceChapter[] } | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return null;
  }
  const chapters = (metadata as { chapters?: unknown }).chapters;
  if (!chapters || typeof chapters !== "object" || Array.isArray(chapters)) {
    return null;
  }
  const cache = chapters as { source?: unknown; total?: unknown; items?: unknown };
  if (cache.source !== source || !Array.isArray(cache.items)) {
    return null;
  }
  const items: SourceChapter[] = [];
  for (const raw of cache.items) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      continue;
    }
    const row = raw as Record<string, unknown>;
    const sort = typeof row.sort === "number" ? row.sort : Number(row.sort);
    const id = typeof row.id === "string" ? row.id : null;
    const title = typeof row.title === "string" ? row.title : null;
    if (!id || !title || !Number.isFinite(sort)) {
      continue;
    }
    items.push({
      id,
      sort,
      title,
      number: typeof row.number === "string" ? row.number : null,
      group: typeof row.group === "string" ? row.group : null,
      volume: typeof row.volume === "string" ? row.volume : null,
      language: typeof row.language === "string" ? row.language : null,
      updatedAt: typeof row.updatedAt === "string" ? row.updatedAt : null,
      externalUrl: typeof row.externalUrl === "string" ? row.externalUrl : null
    });
  }
  return {
    total: typeof cache.total === "number" ? cache.total : items.length,
    items
  };
}

function stableNumericId(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash || 1;
}

function readStoredReadEpisodes(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((entry): entry is string => typeof entry === "string");
}

function unionReadEpisodes(existing: unknown, incoming: string[] | undefined): string[] | undefined {
  if (incoming === undefined) {
    return undefined;
  }
  const merged: string[] = [];
  const seen = new Set<string>();
  for (const id of [...readStoredReadEpisodes(existing), ...incoming]) {
    if (seen.has(id)) {
      continue;
    }
    seen.add(id);
    merged.push(id);
  }
  return merged;
}

@Injectable()
export class DetailService {
  private readonly chapterAdapters: Record<string, {
    listChapters(input: ListChaptersInput): Promise<SourceChapter[]>;
    getBySourceItemId?(input: { ownerUserId: string; module: ModuleType; sourceItemId: string }): Promise<DiscoverHit | null>;
  }>;

  constructor(
    private readonly repo: DetailRepository,
    discoverRepo: DiscoverRepository,
    mangadex: MangaDexAdapter
  ) {
    const veneraAdapters = createVeneraComicSearchAdapters(discoverRepo);
    const supportedVeneraChapterSources = new Set(["copy-manga", "baozi", "ehentai", "nhentai", "picacg"]);
    this.chapterAdapters = {
      [mangadex.source]: mangadex,
      ...Object.fromEntries(veneraAdapters.filter((adapter) => supportedVeneraChapterSources.has(adapter.source)).map((adapter) => [adapter.source, adapter]))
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
    let summary: string | null = readDetailSummary(item.metadata, item.notes);
    let totalEpisodes: number | null = item.module === "anime" ? readAnimeTotalEpisodes(item.metadata) : null;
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
      const trustedTotal = readComicTotalChapters(item.metadata);
      if (cachedChapters) {
        episodes = cachedChapters.items;
        totalEpisodes = trustedTotal ?? (hasGenericComicChapterPlaceholder(item.metadata) && cachedChapters.total === 1 ? null : cachedChapters.total);
      } else {
        totalEpisodes = trustedTotal;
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
      progressSummary: formatProgressSummary(item.module, item.metadata, progress),
      score: rating ? Number(rating.score) : null,
      scoreDimensions: readCareerScoreDimensions(item.metadata),
      favorite: item.favorite,
      tags: [],
      source: item.source,
      sourceItemId: item.sourceItemId,
      sourceProgress: item.module === "comic" ? readComicSourceProgress(item.metadata) : null,
      readingPosition: progress
        ? {
            page: (progress as { page?: number | null }).page ?? null,
            maxPage: (progress as { maxPage?: number | null }).maxPage ?? null,
            chapterGroup: (progress as { chapterGroup?: string | null }).chapterGroup ?? null,
            readEpisodes: readStoredReadEpisodes((progress as { readEpisodesJson?: unknown }).readEpisodesJson)
          }
        : null,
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
      const created = await this.repo.createProgress(ownerUserId, id, {
        current: dto.current,
        total: dto.total,
        unit: dto.unit,
        status: dto.status,
        page: dto.page,
        maxPage: dto.maxPage,
        chapterGroup: dto.chapterGroup,
        readEpisodes: dto.readEpisodes
      });
      if (module === "comic" && dto.current > 0 && item.status === "planned") {
        await this.repo.patchItemStatus(ownerUserId, id, "in_progress");
      }
      return { id: created.id, updatedAt: created.updatedAt.toISOString() };
    }

    const mergedReadEpisodes = unionReadEpisodes(
      (current as { readEpisodesJson?: unknown }).readEpisodesJson,
      dto.readEpisodes
    );
    const result = await this.repo.patchProgressWithLock(ownerUserId, id, {
      current: dto.current,
      total: dto.total,
      unit: dto.unit,
      status: dto.status,
      page: dto.page,
      maxPage: dto.maxPage,
      chapterGroup: dto.chapterGroup,
      readEpisodes: mergedReadEpisodes,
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

  async syncChapters(ownerUserId: string, module: ModuleType, id: string, options?: { page?: number; pageSize?: number }) {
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
    const pageSize = Math.max(1, Math.min(500, options?.pageSize ?? 500));
    const page = Math.max(1, options?.page ?? 1);
    const cached = readComicChapterSourceCache(item.metadata, item.source);
    const existingItems = page === 1 ? [] : cached?.items ?? [];
    const chapters = await adapter.listChapters({
      ownerUserId,
      module,
      sourceItemId: item.sourceItemId,
      page,
      pageSize,
      existingCount: existingItems.length
    });
    const normalized = normalizeSourceChapters([...existingItems, ...chapters]);
    const totalHint = readComicTotalChapters(item.metadata);
    const sourceDetailTotalHint = normalized.length === 0 || (totalHint ?? 0) <= normalized.length
      ? readComicTotalChapters((await adapter.getBySourceItemId?.({ ownerUserId, module, sourceItemId: item.sourceItemId }).catch(() => null))?.meta)
      : null;
    const total = Math.max(normalized.length, totalHint ?? 0, sourceDetailTotalHint ?? 0);
    const syncedAt = new Date().toISOString();
    const chapterMetadata = {
      source: item.source,
      syncedAt,
      page,
      pageSize,
      hasMore: chapters.length >= pageSize,
      total,
      items: normalized
    };
    const latestUpdate = summarizeComicChapterUpdates({ chapters: chapterMetadata });
    const summaryPatch = latestUpdate
      ? {
          datetimeUpdated: latestUpdate.occurAt,
          ...(latestUpdate.episodeLabel ? { lastChapter: latestUpdate.episodeLabel } : {}),
          ...(latestUpdate.provider ? { sourceProvider: latestUpdate.provider } : {})
        }
      : {};
    await this.repo.patchItemMetadata(ownerUserId, id, {
      chapters: chapterMetadata,
      ...summaryPatch
    });
    return {
      total,
      fetched: chapters.length,
      page,
      pageSize,
      hasMore: chapters.length >= pageSize,
      syncedAt
    };
  }

  async patchRating(ownerUserId: string, module: ModuleType, id: string, dto: PatchDetailRatingDto) {
    const item = await this.repo.getItem(ownerUserId, module, id);
    if (!item) {
      throw new NotFoundException("NOT_FOUND");
    }

    const current = await this.repo.getRating(ownerUserId, id);
    const shouldPatchDimensions = Object.prototype.hasOwnProperty.call(dto, "dimensions");
    const dimensions = normalizeCareerScoreDimensions(dto.dimensions);
    if (!current) {
      const created = await this.repo.createRating(ownerUserId, id, dto.score);
      if (shouldPatchDimensions) {
        await this.repo.patchItemMetadata(ownerUserId, id, {
          careerScoreDimensions: dimensions
        });
      }
      return { id: created.id, updatedAt: created.updatedAt.toISOString() };
    }

    const result = await this.repo.patchRatingWithLock(ownerUserId, id, dto.score, new Date(dto.expectedUpdatedAt));
    if (!result.count) {
      throw new ConflictException("OPTIMISTIC_LOCK_CONFLICT");
    }
    if (shouldPatchDimensions) {
      await this.repo.patchItemMetadata(ownerUserId, id, {
        careerScoreDimensions: dimensions
      });
    }
    const next = await this.repo.getRating(ownerUserId, id);
    return { id: next?.id, updatedAt: next?.updatedAt.toISOString() };
  }

  async createMoment(ownerUserId: string, module: ModuleType, id: string, dto: CreateDetailMomentDto) {
    const item = await this.repo.getItem(ownerUserId, module, id);
    if (!item) {
      throw new NotFoundException("NOT_FOUND");
    }

    const ocr = buildScreenshotOcrSuggestion({
      attachments: dto.attachments,
      anchor: dto.anchor
    });
    const created = await this.repo.createMoment(ownerUserId, item, {
      ...dto,
      anchor: mergeScreenshotOcrIntoAnchor(dto.anchor, ocr)
    });
    const suggestions = suggestMomentTags({
      contentText: created.contentText,
      attachments: dto.attachments
    });
    return {
      id: created.id,
      text: created.contentText,
      anchor: created.anchorJson,
      suggestions: {
        ...suggestions,
        ocr
      }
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
