import { ConflictException, Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { DiscoverSourceAdapter } from "@/modules/discover/adapters/discover-adapter.types";
import {
  AniListAdapter,
  BangumiAdapter,
  defaultSourceForModule,
  IgdbAdapter,
  ImageSearchAdapter,
  SteamAdapter
} from "@/modules/discover/adapters/stub-adapters";
import { DiscoverImportDto } from "@/modules/discover/dto/discover-import.dto";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";
import { ObservabilityService } from "@/common/observability/observability.service";

@Injectable()
export class DiscoverService {
  private readonly adaptersBySource: Record<string, DiscoverSourceAdapter>;

  constructor(
    private readonly repo: DiscoverRepository,
    private readonly observability: ObservabilityService,
    bangumi: BangumiAdapter,
    anilist: AniListAdapter,
    steam: SteamAdapter,
    igdb: IgdbAdapter,
    imageSearch: ImageSearchAdapter
  ) {
    this.adaptersBySource = {
      [bangumi.source]: bangumi,
      [anilist.source]: anilist,
      [steam.source]: steam,
      [igdb.source]: igdb,
      [imageSearch.source]: imageSearch
    };
  }

  async search(ownerUserId: string, module: ModuleType, keyword?: string, source?: string) {
    this.observability.increment("discover_requests");
    const sourceKey = source ?? defaultSourceForModule(module);
    const adapter = this.adaptersBySource[sourceKey];
    if (adapter) {
      try {
        const r = await adapter.search({ ownerUserId, module, q: keyword, page: 1, pageSize: 20 });
        await this.repo.saveSourceHealthSnapshot(ownerUserId, sourceKey, {
          healthy: r.healthy,
          latencyMs: r.latencyMs,
          errorCode: r.errorCode,
          at: new Date().toISOString()
        });
        if (!r.healthy) {
          this.observability.increment("discover_failures");
        }
        if (r.healthy && r.hits.length > 0) {
          return r.hits;
        }
      } catch {
        this.observability.increment("discover_failures");
      }
    }

    const rows = await this.repo.searchByModule(ownerUserId, module, keyword);
    return rows.map((row) => ({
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
    }));
  }

  async import(ownerUserId: string, dto: DiscoverImportDto) {
    const conflict = await this.repo.findImportConflict(ownerUserId, dto.module as ModuleType, dto.source, dto.sourceItemId);
    if (conflict) {
      throw new ConflictException("DISCOVER_IMPORT_DUPLICATE");
    }

    const result = await this.repo.importWithOutbox(ownerUserId, {
      module: dto.module as ModuleType,
      source: dto.source,
      sourceItemId: dto.sourceItemId,
      payload: dto.payload
    });

    return {
      importedItemId: result.created.id,
      importRecordId: result.record.id
    };
  }
}
