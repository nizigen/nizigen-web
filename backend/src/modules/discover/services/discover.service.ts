import { BadRequestException, Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { AniListAdapter } from "@/modules/discover/adapters/anilist-adapter";
import {
  AcgRipAdapter,
  BangumiMoeAdapter,
  DmhyAdapter,
  MikanAdapter,
  NyaaAdapter
} from "@/modules/discover/adapters/anime-rss-adapters";
import {
  AllAnimeAdapter,
  AnimePaheAdapter,
  GogoAnimeAdapter,
  HiAnimeAdapter
} from "@/modules/discover/adapters/anime-extension-adapters";
import { BangumiAdapter } from "@/modules/discover/adapters/bangumi-adapter";
import { ComickAdapter } from "@/modules/discover/adapters/comick-adapter";
import {
  DiscoverHit,
  DiscoverSourceAdapter,
  SourceChapter,
  SourceFavoriteFolderMutationAction,
  SourceFavoriteMutationAction
} from "@/modules/discover/adapters/discover-adapter.types";
import { IgdbAdapter } from "@/modules/discover/adapters/igdb-adapter";
import { LightNovelPubAdapter } from "@/modules/discover/adapters/lightnovelpub-adapter";
import { MangaDexAdapter } from "@/modules/discover/adapters/mangadex-adapter";
import { ComicWalkerAdapter, ShonenJumpPlusAdapter } from "@/modules/discover/adapters/public-comic-adapters";
import { SteamAdapter } from "@/modules/discover/adapters/steam-adapter";
import { VndbAdapter } from "@/modules/discover/adapters/vndb-adapter";
import { createVeneraComicSearchAdapters } from "@/modules/discover/adapters/venera-comic-search-adapter";
import {
  defaultSourceForModule,
  ImageSearchAdapter
} from "@/modules/discover/adapters/stub-adapters";
import { DiscoverImportDto } from "@/modules/discover/dto/discover-import.dto";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";
import { ObservabilityService } from "@/common/observability/observability.service";
import { buildBangumiDetailCache, fetchBangumiSubjectExtract, parseBangumiSubjectId } from "@/modules/detail/services/bangumi-detail-fetcher";
import { fetchBgmListScheduleByBangumiSubject } from "@/modules/discover/services/bgmlist-schedule-fetcher";
import { normalizeImportTitleMetadata } from "@/modules/discover/services/title-normalization";
import { normalizeChapterTitle } from "@/modules/detail/services/chapter-title-normalization";
import { isGenericComicReadEntryTitle, readComicTotalChapters } from "@/modules/detail/services/comic-metadata";
import { summarizeComicChapterUpdates } from "@/modules/discover/services/calendar-schedule-meta";

function isRecord(input: unknown): input is Record<string, unknown> {
  return Boolean(input && typeof input === "object" && !Array.isArray(input));
}

function readPreviewSummary(input: unknown): string | null {
  if (typeof input !== "string") {
    return null;
  }
  const summary = input.trim();
  return summary && !/^\d{4}-\d{2}-\d{2}$/.test(summary) ? summary : null;
}

function sanitizePreviewMeta(module: ModuleType, meta: unknown): Record<string, unknown> | undefined {
  if (!isRecord(meta)) {
    return undefined;
  }
  if (module !== "comic" || !isRecord(meta.chapters)) {
    return meta;
  }
  const items = Array.isArray(meta.chapters.items) ? meta.chapters.items : [];
  const hasOnlyGenericReadEntry =
    items.length === 1 && isRecord(items[0]) && isGenericComicReadEntryTitle(items[0].title);
  if (!hasOnlyGenericReadEntry) {
    return meta;
  }
  const trustedTotal = readComicTotalChapters(meta);
  const chapterRest = Object.fromEntries(
    Object.entries(meta.chapters).filter(([key]) => key !== "items" && key !== "total")
  );
  return {
    ...meta,
    chapters: {
      ...chapterRest,
      ...(trustedTotal ? { total: trustedTotal } : {}),
      items: []
    }
  };
}

function sanitizePreviewHit(hit: DiscoverHit): DiscoverHit {
  return {
    ...hit,
    summary: readPreviewSummary(hit.summary),
    meta: sanitizePreviewMeta(hit.module, hit.meta)
  };
}

function readSourceFavorite(meta: unknown): boolean | null {
  if (!isRecord(meta) || !isRecord(meta.sourceFavorite)) {
    return null;
  }
  return typeof meta.sourceFavorite.favorited === "boolean" ? meta.sourceFavorite.favorited : null;
}

function withSourceFavoriteStatus(hit: DiscoverHit, favorited: boolean): DiscoverHit {
  return {
    ...hit,
    meta: {
      ...(hit.meta ?? {}),
      sourceFavorite: {
        ...(isRecord(hit.meta?.sourceFavorite) ? hit.meta.sourceFavorite : {}),
        favorited
      }
    }
  };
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

@Injectable()
export class DiscoverService {
  private readonly adaptersBySource: Record<string, DiscoverSourceAdapter>;
  private readonly animeAggregateSources: string[];
  private readonly animeRecommendationSources: string[];
  private readonly comicAggregateSources: string[];
  private readonly comicRecommendationSources: string[];
  private readonly novelAggregateSources: string[];
  private readonly novelRecommendationSources: string[];
  private readonly aggregateSourceTimeoutMs = 6000;

  constructor(
    private readonly repo: DiscoverRepository,
    private readonly observability: ObservabilityService,
    bangumi: BangumiAdapter,
    anilist: AniListAdapter,
    mikan: MikanAdapter,
    dmhy: DmhyAdapter,
    bangumiMoe: BangumiMoeAdapter,
    nyaa: NyaaAdapter,
    acgRip: AcgRipAdapter,
    gogoAnime: GogoAnimeAdapter,
    animePahe: AnimePaheAdapter,
    hiAnime: HiAnimeAdapter,
    allAnime: AllAnimeAdapter,
    mangadex: MangaDexAdapter,
    comick: ComickAdapter,
    comicWalker: ComicWalkerAdapter,
    shonenJumpPlus: ShonenJumpPlusAdapter,
    steam: SteamAdapter,
    igdb: IgdbAdapter,
    vndb: VndbAdapter,
    lightNovelPub: LightNovelPubAdapter,
    imageSearch: ImageSearchAdapter
  ) {
    const veneraComicAdapters = createVeneraComicSearchAdapters(repo);
    this.adaptersBySource = {
      [bangumi.source]: bangumi,
      [anilist.source]: anilist,
      [mikan.source]: mikan,
      [dmhy.source]: dmhy,
      [bangumiMoe.source]: bangumiMoe,
      [nyaa.source]: nyaa,
      [acgRip.source]: acgRip,
      [gogoAnime.source]: gogoAnime,
      [animePahe.source]: animePahe,
      [hiAnime.source]: hiAnime,
      [allAnime.source]: allAnime,
      [mangadex.source]: mangadex,
      [comick.source]: comick,
      [comicWalker.source]: comicWalker,
      [shonenJumpPlus.source]: shonenJumpPlus,
      [steam.source]: steam,
      [igdb.source]: igdb,
      [vndb.source]: vndb,
      [lightNovelPub.source]: lightNovelPub,
      [imageSearch.source]: imageSearch,
      ...Object.fromEntries(veneraComicAdapters.map((adapter) => [adapter.source, adapter]))
    };
    this.animeAggregateSources = [
      "bangumi",
      "anilist",
      "mikan",
      "dmhy",
      "bangumi-moe",
      "nyaa",
      "acg-rip",
      "gogoanime",
      "animepahe",
      "hianime",
      "allanime"
    ];
    this.animeRecommendationSources = ["anilist", "mikan", "dmhy", "bangumi-moe", "acg-rip", "nyaa"];
    this.comicAggregateSources = [
      "bangumi",
      "anilist",
      "copy-manga",
      "hot-manga",
      "komiic",
      "zaimanhua",
      "manhuagui",
      "ykmh",
      "ikmmh",
      "hitomi",
      "wnacg",
      "jcomic",
      "manhuaren",
      "mxs",
      "mh1234",
      "goda",
      "mh18",
      "hcomic",
      "happy",
      "ccc",
      "mangadex",
      "comick",
      "comic-walker",
      "shonen-jump-plus",
      "baozi",
      "ehentai",
      "nhentai",
      "picacg",
      "jm",
      "manwaba"
    ];
    this.comicRecommendationSources = ["copy-manga", "mangadex", "baozi", "ehentai", "nhentai", "picacg", "jm"];
    this.novelAggregateSources = ["bangumi", "vndb"];
    this.novelRecommendationSources = ["vndb"];
  }

  async search(
    ownerUserId: string,
    module: ModuleType,
    keyword?: string,
    source?: string,
    filters?: { tag?: string; year?: string; form?: string; sort?: string; page?: number; pageSize?: number }
  ) {
    this.observability.increment("discover_requests");
    const sourceKey = source ?? defaultSourceForModule(module);
    if (module === "anime" && sourceKey === "all") {
      return this.searchAllAnimeSources(ownerUserId, module, keyword, filters);
    }
    if (module === "comic" && sourceKey === "all") {
      return this.searchAllComicSources(ownerUserId, module, keyword, filters);
    }
    if (module === "novel" && sourceKey === "all") {
      return this.searchAllNovelSources(ownerUserId, module, keyword, filters);
    }
    const hasSourceScopedQuery = Boolean(
      source || keyword?.trim() || filters?.tag || filters?.year || filters?.form || filters?.sort
    );
    const comicRemoteSources = new Set(this.comicAggregateSources);
    const shouldForceSourceResults =
      (sourceKey === "bangumi" && hasSourceScopedQuery) ||
      (sourceKey === "anilist" && (module === "anime" || module === "comic")) ||
      (module === "anime" && this.animeAggregateSources.includes(sourceKey)) ||
      (module === "comic" && comicRemoteSources.has(sourceKey)) ||
      ((sourceKey === "vndb" || sourceKey === "lightnovelpub") && module === "novel") ||
      ((sourceKey === "steam" || sourceKey === "igdb" || sourceKey === "vndb") && module === "game");
    const adapter = this.adaptersBySource[sourceKey];
    if (adapter) {
      try {
        const request = {
          ownerUserId,
          module,
          q: keyword,
          page: filters?.page ?? 1,
          pageSize: filters?.pageSize ?? 24,
          tag: filters?.tag,
          year: filters?.year,
          form: filters?.form,
          sort: filters?.sort
        };
        const r = await adapter.search(request);
        await this.repo.saveSourceHealthSnapshot(ownerUserId, sourceKey, {
          healthy: r.healthy,
          latencyMs: r.latencyMs,
          errorCode: r.errorCode,
          at: new Date().toISOString()
        });
        if (!r.healthy) {
          this.observability.increment("discover_failures");
        }
        await Promise.all(r.hits.map((hit) => this.repo.savePreviewCache(ownerUserId, hit)));
        if (shouldForceSourceResults) {
          return r.hits;
        }
        if (r.healthy && r.hits.length > 0) {
          return r.hits;
        }
      } catch {
        this.observability.increment("discover_failures");
        if (shouldForceSourceResults) {
          return [];
        }
      }
    }

    if (source) {
      return [];
    }

    // Discover must stay source-led. Falling back to content_items mixes
    // "already imported library inventory" into "discover source results",
    // which breaks preview routing because preview only understands source items.
    return this.fallbackTrending(module, keyword);
  }

  private async searchAllAnimeSources(
    ownerUserId: string,
    module: ModuleType,
    keyword?: string,
    filters?: { tag?: string; year?: string; form?: string; sort?: string; page?: number; pageSize?: number }
  ) {
    return this.searchAggregateSources(
      ownerUserId,
      module,
      this.selectAggregateSources(this.animeAggregateSources, this.animeRecommendationSources, keyword, filters),
      keyword,
      filters
    );
  }

  private async searchAllComicSources(
    ownerUserId: string,
    module: ModuleType,
    keyword?: string,
    filters?: { tag?: string; year?: string; form?: string; sort?: string; page?: number; pageSize?: number }
  ) {
    return this.searchAggregateSources(
      ownerUserId,
      module,
      this.selectAggregateSources(this.comicAggregateSources, this.comicRecommendationSources, keyword, filters),
      keyword,
      filters
    );
  }

  private async searchAllNovelSources(
    ownerUserId: string,
    module: ModuleType,
    keyword?: string,
    filters?: { tag?: string; year?: string; form?: string; sort?: string; page?: number; pageSize?: number }
  ) {
    return this.searchAggregateSources(
      ownerUserId,
      module,
      this.selectAggregateSources(this.novelAggregateSources, this.novelRecommendationSources, keyword, filters),
      keyword,
      filters
    );
  }

  private selectAggregateSources(
    allSources: string[],
    recommendationSources: string[],
    keyword?: string,
    filters?: { tag?: string; year?: string; form?: string; sort?: string }
  ) {
    const hasScopedQuery = Boolean(keyword?.trim() || filters?.tag || filters?.year || filters?.form || filters?.sort);
    return hasScopedQuery ? allSources : recommendationSources;
  }

  private async searchAggregateSources(
    ownerUserId: string,
    module: ModuleType,
    sources: string[],
    keyword?: string,
    filters?: { tag?: string; year?: string; form?: string; sort?: string; page?: number; pageSize?: number }
  ) {
    const page = filters?.page ?? 1;
    const perSourcePageSize = Math.max(1, Math.min(12, filters?.pageSize ?? 8));
    const results = await Promise.allSettled(
      sources.map((sourceKey) =>
        this.searchAggregateSource(ownerUserId, module, sourceKey, {
          q: keyword,
          page,
          pageSize: perSourcePageSize,
          tag: filters?.tag,
          year: filters?.year,
          form: filters?.form,
          sort: filters?.sort
        })
      )
    );

    const seen = new Set<string>();
    return results
      .flatMap((result) => (result.status === "fulfilled" ? result.value : []))
      .filter((hit) => {
        const key = `${hit.source}:${hit.sourceItemId}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }

  private async searchAggregateSource(
    ownerUserId: string,
    module: ModuleType,
    sourceKey: string,
    query: { q?: string; page: number; pageSize: number; tag?: string; year?: string; form?: string; sort?: string }
  ): Promise<DiscoverHit[]> {
    const adapter = this.adaptersBySource[sourceKey];
    if (!adapter) {
      return [];
    }

    let timedOut = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const search = adapter
      .search({
        ownerUserId,
        module,
        ...query
      })
      .then(async (r) => {
        if (!timedOut) {
          await this.repo.saveSourceHealthSnapshot(ownerUserId, sourceKey, {
            healthy: r.healthy,
            latencyMs: r.latencyMs,
            errorCode: r.errorCode,
            at: new Date().toISOString()
          });
          if (!r.healthy) {
            this.observability.increment("discover_failures");
          }
        }
        return timedOut ? [] : r.hits;
      })
      .catch(() => {
        if (!timedOut) {
          this.observability.increment("discover_failures");
        }
        return [];
      });
    const timeout = new Promise<DiscoverHit[]>((resolve) => {
      timeoutId = setTimeout(() => {
        timedOut = true;
        this.observability.increment("discover_failures");
        void this.repo
          .saveSourceHealthSnapshot(ownerUserId, sourceKey, {
            healthy: false,
            latencyMs: this.aggregateSourceTimeoutMs,
            errorCode: "AGGREGATE_SOURCE_TIMEOUT",
            at: new Date().toISOString()
          })
          .finally(() => resolve([]));
      }, this.aggregateSourceTimeoutMs);
    });

    return Promise.race([
      search.finally(() => {
        if (timeoutId) {
          clearTimeout(timeoutId);
        }
      }),
      timeout
    ]);
  }

  async getPreviewItem(ownerUserId: string, module: ModuleType, source: string, sourceItemId: string) {
    const adapter = this.adaptersBySource[source];
    if (adapter?.getBySourceItemId) {
      try {
        const hit = await adapter.getBySourceItemId({ ownerUserId, module, sourceItemId });
        if (hit) {
          return sanitizePreviewHit(hit);
        }
      } catch {
        this.observability.increment("discover_failures");
      }
    }

    const cached = await this.repo.getPreviewCache(ownerUserId, module, source, sourceItemId);
    if (cached) {
      return this.withPositiveSourceFavoriteStatus(ownerUserId, module, sanitizePreviewHit(cached as DiscoverHit));
    }

    const importedItemId = await this.repo.findImportedItemId(ownerUserId, module, source, sourceItemId);
    if (!importedItemId) {
      return null;
    }
    const rows = await this.repo.searchByModule(ownerUserId, module);
    const row = rows.find((entry) => entry.source === source && entry.sourceItemId === sourceItemId);
    if (!row || !row.source || !row.sourceItemId) {
      return null;
    }
    return this.withPositiveSourceFavoriteStatus(ownerUserId, module, sanitizePreviewHit({
      module: row.module,
      source: row.source,
      sourceItemId: row.sourceItemId,
      title: row.title,
      subtitle: row.subtitle,
      coverUrl: row.coverUrl,
      summary: row.notes,
      tags: [],
      score: null,
      releaseDate: null,
      meta: isRecord(row.metadata) ? row.metadata : undefined
    }));
  }

  private async withPositiveSourceFavoriteStatus(ownerUserId: string, module: ModuleType, hit: DiscoverHit): Promise<DiscoverHit> {
    if (module !== "comic" || hit.source !== "copy-manga" || readSourceFavorite(hit.meta) === true) {
      return hit;
    }
    const adapter = this.adaptersBySource[hit.source];
    if (!adapter?.listFavorites) {
      return hit;
    }
    const pageSize = 30;
    const maxPages = 3;
    for (let page = 1; page <= maxPages; page += 1) {
      const result = await adapter
        .listFavorites({
          ownerUserId,
          module,
          sourceItemId: hit.sourceItemId,
          page,
          pageSize
        })
        .catch(() => null);
      if (!result?.healthy) {
        break;
      }
      if (result.hits.some((favorite) => favorite.sourceItemId === hit.sourceItemId)) {
        return withSourceFavoriteStatus(hit, true);
      }
      if (result.hits.length < pageSize) {
        break;
      }
    }
    return hit;
  }

  async listSourceFavorites(
    ownerUserId: string,
    module: ModuleType,
    source: string,
    filters?: { folderId?: string; sort?: string; page?: number; pageSize?: number }
  ) {
    const adapter = this.adaptersBySource[source];
    if (!adapter?.listFavorites) {
      throw new BadRequestException("SOURCE_FAVORITES_NOT_SUPPORTED");
    }
    const result = await adapter.listFavorites({
      ownerUserId,
      module,
      page: filters?.page ?? 1,
      pageSize: filters?.pageSize ?? 30,
      folderId: filters?.folderId,
      sort: filters?.sort
    });
    await this.repo.saveSourceHealthSnapshot(ownerUserId, source, {
      healthy: result.healthy,
      latencyMs: result.latencyMs,
      errorCode: result.errorCode,
      at: new Date().toISOString()
    });
    if (!result.healthy) {
      this.observability.increment("discover_failures");
      throw new BadRequestException(result.errorCode ?? "SOURCE_FAVORITES_FAILED");
    }
    return result.hits;
  }

  async listSourceFavoriteFolders(ownerUserId: string, module: ModuleType, source: string, sourceItemId?: string) {
    const adapter = this.adaptersBySource[source];
    if (!adapter?.listFavoriteFolders) {
      throw new BadRequestException("SOURCE_FAVORITE_FOLDERS_NOT_SUPPORTED");
    }
    const result = await adapter.listFavoriteFolders({
      ownerUserId,
      module,
      sourceItemId,
      page: 1,
      pageSize: 30
    });
    await this.repo.saveSourceHealthSnapshot(ownerUserId, source, {
      healthy: result.healthy,
      latencyMs: result.latencyMs,
      errorCode: result.errorCode,
      at: new Date().toISOString()
    });
    if (!result.healthy) {
      this.observability.increment("discover_failures");
      throw new BadRequestException(result.errorCode ?? "SOURCE_FAVORITE_FOLDERS_FAILED");
    }
    return result.folders;
  }

  async mutateSourceFavorite(
    ownerUserId: string,
    module: ModuleType,
    source: string,
    input: { sourceItemId?: string; folderId?: string; action: SourceFavoriteMutationAction }
  ) {
    if (!input.sourceItemId?.trim()) {
      throw new BadRequestException("SOURCE_FAVORITE_ITEM_REQUIRED");
    }
    const adapter = this.adaptersBySource[source];
    if (!adapter?.mutateSourceFavorite) {
      throw new BadRequestException("SOURCE_FAVORITE_MUTATION_NOT_SUPPORTED");
    }
    const result = await adapter.mutateSourceFavorite({
      ownerUserId,
      module,
      sourceItemId: input.sourceItemId,
      folderId: input.folderId,
      action: input.action
    });
    await this.repo.saveSourceHealthSnapshot(ownerUserId, source, {
      healthy: result.healthy,
      latencyMs: result.latencyMs,
      errorCode: result.errorCode,
      at: new Date().toISOString()
    });
    if (!result.healthy) {
      this.observability.increment("discover_failures");
      throw new BadRequestException(result.errorCode ?? "SOURCE_FAVORITE_MUTATION_FAILED");
    }
    return {
      source: result.source,
      sourceItemId: result.sourceItemId,
      favorited: result.favorited
    };
  }

  async mutateSourceFavoriteFolder(
    ownerUserId: string,
    module: ModuleType,
    source: string,
    input: { folderId?: string; name?: string; action: SourceFavoriteFolderMutationAction }
  ) {
    if (input.action === "create" && !input.name?.trim()) {
      throw new BadRequestException("SOURCE_FAVORITE_FOLDER_NAME_REQUIRED");
    }
    if (input.action === "delete" && !input.folderId?.trim()) {
      throw new BadRequestException("SOURCE_FAVORITE_FOLDER_REQUIRED");
    }
    const adapter = this.adaptersBySource[source];
    if (!adapter?.mutateSourceFavoriteFolder) {
      throw new BadRequestException("SOURCE_FAVORITE_FOLDER_MUTATION_NOT_SUPPORTED");
    }
    const result = await adapter.mutateSourceFavoriteFolder({
      ownerUserId,
      module,
      folderId: input.folderId,
      name: input.name,
      action: input.action
    });
    await this.repo.saveSourceHealthSnapshot(ownerUserId, source, {
      healthy: result.healthy,
      latencyMs: result.latencyMs,
      errorCode: result.errorCode,
      at: new Date().toISOString()
    });
    if (!result.healthy) {
      this.observability.increment("discover_failures");
      throw new BadRequestException(result.errorCode ?? "SOURCE_FAVORITE_FOLDER_MUTATION_FAILED");
    }
    return {
      source: result.source,
      folderId: result.folderId ?? null,
      folderName: result.folderName ?? null
    };
  }

  private async fallbackTrending(module: ModuleType, keyword?: string) {
    if (keyword && keyword.trim().length > 0) {
      return [];
    }
    const imageSearch = this.adaptersBySource["image-search"];
    if (!imageSearch) {
      return [];
    }
    const r = await imageSearch.search({
      ownerUserId: "",
      module,
      q: undefined,
      page: 1,
      pageSize: 6
    });
    return r.hits;
  }

  async import(ownerUserId: string, dto: DiscoverImportDto) {
    if (dto.module === ("circle" as ModuleType)) {
      throw new BadRequestException(
        'UNSUPPORTED_MODULE_FOR_DISCOVERY: "circle" is a timeline module, not importable content'
      );
    }
    const normalizedImportPayload = normalizeImportTitleMetadata(dto.payload);
    const conflict = await this.repo.findImportConflict(ownerUserId, dto.module as ModuleType, dto.source, dto.sourceItemId);
    if (conflict) {
      const bangumiSchedule =
        dto.source === "bangumi" && dto.module === "anime"
          ? await this.buildBangumiScheduleMetadata(dto.sourceItemId)
          : null;
      const payload = bangumiSchedule
        ? {
            ...normalizedImportPayload,
            meta: {
              ...(normalizedImportPayload.meta ?? {}),
              ...bangumiSchedule
            }
          }
        : normalizedImportPayload;
      if (dto.source === "bangumi" && dto.module === "anime" && conflict.importedItemId) {
        if (bangumiSchedule) {
          await this.repo.enqueueCalendarScheduleForImportedItem(ownerUserId, {
            module: dto.module as ModuleType,
            source: dto.source,
            sourceItemId: dto.sourceItemId,
            importedItemId: conflict.importedItemId,
            title: normalizedImportPayload.title,
            coverUrl: normalizedImportPayload.coverUrl,
            meta: payload.meta
          });
        }
      }
      if (conflict.importedItemId) {
        await this.repo.refreshImportedItem(ownerUserId, {
          itemId: conflict.importedItemId,
          recordId: conflict.id,
          module: dto.module as ModuleType,
          payload
        });
        await this.syncImportedComicChapters(ownerUserId, dto.module as ModuleType, conflict.importedItemId, dto.source, dto.sourceItemId, payload.meta);
        return {
          importedItemId: conflict.importedItemId,
          importRecordId: conflict.id,
          updatedExisting: true
        };
      }
      throw new BadRequestException("DISCOVER_IMPORT_RECORD_INCOMPLETE");
    }

    const bangumiCache =
      dto.source === "bangumi"
        ? await this.buildBangumiMetadataCache(dto.module as ModuleType, dto.sourceItemId)
        : null;
    const bangumiSchedule =
      dto.source === "bangumi" && dto.module === "anime"
        ? await this.buildBangumiScheduleMetadata(dto.sourceItemId)
        : null;
    const payload = bangumiSchedule
      ? {
          ...normalizedImportPayload,
          meta: {
            ...(normalizedImportPayload.meta ?? {}),
            ...bangumiSchedule
          }
        }
      : normalizedImportPayload;

    const result = await this.repo.importWithOutbox(ownerUserId, {
      module: dto.module as ModuleType,
      source: dto.source,
      sourceItemId: dto.sourceItemId,
      payload
    });

    if (bangumiCache) {
      await this.repo.updateImportedMetadata(ownerUserId, result.created.id, bangumiCache);
    }
    await this.syncImportedComicChapters(ownerUserId, dto.module as ModuleType, result.created.id, dto.source, dto.sourceItemId, payload.meta);

    return {
      importedItemId: result.created.id,
      importRecordId: result.record.id
    };
  }

  private async syncImportedComicChapters(
    ownerUserId: string,
    module: ModuleType,
    itemId: string,
    source: string,
    sourceItemId: string,
    existingMeta?: Record<string, unknown>
  ) {
    if (module !== "comic") {
      return;
    }
    const adapter = this.adaptersBySource[source];
    if (!adapter?.listChapters) {
      return;
    }

    try {
      const pageSize = 500;
      const chapters = await adapter.listChapters({
        ownerUserId,
        module,
        sourceItemId,
        page: 1,
        pageSize
      });
      const normalized = normalizeSourceChapters(chapters);
      const totalHint = readComicTotalChapters(existingMeta);
      const sourceDetailTotalHint = normalized.length === 0 || (totalHint ?? 0) <= normalized.length
        ? readComicTotalChapters((await adapter.getBySourceItemId?.({ ownerUserId, module, sourceItemId }).catch(() => null))?.meta)
        : null;
      const total = Math.max(normalized.length, totalHint ?? 0, sourceDetailTotalHint ?? 0);
      if (total <= 0) {
        return;
      }

      const syncedAt = new Date().toISOString();
      const chapterMetadata = {
        source,
        syncedAt,
        page: 1,
        pageSize,
        hasMore: chapters.length >= pageSize,
        total,
        items: normalized
      };
      const latestUpdate = summarizeComicChapterUpdates({ ...(existingMeta ?? {}), chapters: chapterMetadata });
      await this.repo.updateImportedMetadata(ownerUserId, itemId, {
        chapters: chapterMetadata,
        ...(latestUpdate
          ? {
              datetimeUpdated: latestUpdate.occurAt,
              ...(latestUpdate.episodeLabel ? { lastChapter: latestUpdate.episodeLabel } : {}),
              ...(latestUpdate.provider ? { sourceProvider: latestUpdate.provider } : {})
            }
          : {})
      });
      await this.repo.upsertImportedProgressTotal(ownerUserId, itemId, {
        total,
        unit: "章",
        status: "planned"
      });
    } catch {
      // Import should still succeed if a source blocks chapter requests.
    }
  }

  private async buildBangumiScheduleMetadata(sourceItemId: string) {
    const subjectId = parseBangumiSubjectId(sourceItemId);
    if (!subjectId) {
      return null;
    }

    try {
      const schedule = await fetchBgmListScheduleByBangumiSubject(subjectId);
      if (!schedule) {
        return null;
      }
      return {
        nextAiringEpisode: {
          occurAt: schedule.occurAt,
          episodeLabel: schedule.episodeLabel,
          provider: schedule.provider,
          recurrence: schedule.recurrence ?? `R/${schedule.occurAt}/P7D`
        }
      };
    } catch {
      return null;
    }
  }

  private async buildBangumiMetadataCache(module: ModuleType, sourceItemId: string) {
    if (module !== "anime" && module !== "comic" && module !== "novel") {
      return null;
    }

    const subjectId = parseBangumiSubjectId(sourceItemId);
    if (!subjectId) {
      return null;
    }

    try {
      const extract = await fetchBangumiSubjectExtract(subjectId);
      if (!extract) {
        return null;
      }
      return {
        bangumi: buildBangumiDetailCache(extract)
      };
    } catch {
      return null;
    }
  }

  async resolveImportedItem(ownerUserId: string, module: ModuleType, source: string, sourceItemId: string) {
    return {
      importedItemId: await this.repo.findImportedItemId(ownerUserId, module, source, sourceItemId)
    };
  }
}
