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
import { DiscoverSourceAdapter } from "@/modules/discover/adapters/discover-adapter.types";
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

@Injectable()
export class DiscoverService {
  private readonly adaptersBySource: Record<string, DiscoverSourceAdapter>;
  private readonly animeAggregateSources: string[];
  private readonly comicAggregateSources: string[];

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
    this.comicAggregateSources = [
      "bangumi",
      "anilist",
      "mangadex",
      "comick",
      "comic-walker",
      "shonen-jump-plus",
      "baozi"
    ];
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
    const hasSourceScopedQuery = Boolean(
      source || keyword?.trim() || filters?.tag || filters?.year || filters?.form || filters?.sort
    );
    const comicRemoteSources = new Set(this.comicAggregateSources);
    const shouldForceSourceResults =
      (sourceKey === "bangumi" && hasSourceScopedQuery) ||
      (sourceKey === "anilist" && (module === "anime" || module === "comic")) ||
      (module === "anime" && this.animeAggregateSources.includes(sourceKey)) ||
      (module === "comic" && comicRemoteSources.has(sourceKey)) ||
      (sourceKey === "lightnovelpub" && module === "novel") ||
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
    const page = filters?.page ?? 1;
    const perSourcePageSize = Math.max(1, Math.min(12, filters?.pageSize ?? 8));
    const results = await Promise.allSettled(
      this.animeAggregateSources.map(async (sourceKey) => {
        const adapter = this.adaptersBySource[sourceKey];
        if (!adapter) return [];
        const r = await adapter.search({
          ownerUserId,
          module,
          q: keyword,
          page,
          pageSize: perSourcePageSize,
          tag: filters?.tag,
          year: filters?.year,
          form: filters?.form,
          sort: filters?.sort
        });
        await this.repo.saveSourceHealthSnapshot(ownerUserId, sourceKey, {
          healthy: r.healthy,
          latencyMs: r.latencyMs,
          errorCode: r.errorCode,
          at: new Date().toISOString()
        });
        if (!r.healthy) {
          this.observability.increment("discover_failures");
        }
        return r.hits;
      })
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

  private async searchAllComicSources(
    ownerUserId: string,
    module: ModuleType,
    keyword?: string,
    filters?: { tag?: string; year?: string; form?: string; sort?: string; page?: number; pageSize?: number }
  ) {
    const page = filters?.page ?? 1;
    const perSourcePageSize = Math.max(1, Math.min(12, filters?.pageSize ?? 8));
    const results = await Promise.allSettled(
      this.comicAggregateSources.map(async (sourceKey) => {
        const adapter = this.adaptersBySource[sourceKey];
        if (!adapter) return [];
        const r = await adapter.search({
          ownerUserId,
          module,
          q: keyword,
          page,
          pageSize: perSourcePageSize,
          tag: filters?.tag,
          year: filters?.year,
          form: filters?.form,
          sort: filters?.sort
        });
        await this.repo.saveSourceHealthSnapshot(ownerUserId, sourceKey, {
          healthy: r.healthy,
          latencyMs: r.latencyMs,
          errorCode: r.errorCode,
          at: new Date().toISOString()
        });
        if (!r.healthy) {
          this.observability.increment("discover_failures");
        }
        return r.hits;
      })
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

  async getPreviewItem(ownerUserId: string, module: ModuleType, source: string, sourceItemId: string) {
    const adapter = this.adaptersBySource[source];
    if (adapter?.getBySourceItemId) {
      try {
        const hit = await adapter.getBySourceItemId({ ownerUserId, module, sourceItemId });
        if (hit) {
          return hit;
        }
      } catch {
        this.observability.increment("discover_failures");
      }
    }

    const cached = await this.repo.getPreviewCache(ownerUserId, module, source, sourceItemId);
    if (cached) {
      return cached;
    }

    const importedItemId = await this.repo.findImportedItemId(ownerUserId, module, source, sourceItemId);
    if (!importedItemId) {
      return null;
    }
    const rows = await this.repo.searchByModule(ownerUserId, module);
    const row = rows.find((entry) => entry.source === source && entry.sourceItemId === sourceItemId);
    if (!row) {
      return null;
    }
    return {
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
      meta: row.metadata
    };
  }

  async listSourceFavorites(
    ownerUserId: string,
    module: ModuleType,
    source: string,
    filters?: { sort?: string; page?: number; pageSize?: number }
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

    return {
      importedItemId: result.created.id,
      importRecordId: result.record.id
    };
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
