import { ConflictException, Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { DiscoverImportDto } from "@/modules/discover/dto/discover-import.dto";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";

@Injectable()
export class DiscoverService {
  constructor(private readonly repo: DiscoverRepository) {}

  async search(ownerUserId: string, module: ModuleType, keyword?: string) {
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
