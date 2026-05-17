import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { DetailRepository } from "@/modules/detail/repositories/detail.repository";
import {
  CreateDetailMomentDto,
  PatchDetailFavoriteDto,
  PatchDetailProgressDto,
  PatchDetailRatingDto
} from "@/modules/detail/dto/detail-write.dto";
import {
  fetchBangumiSubjectExtract,
  parseBangumiSubjectId,
  type DetailCharacterRow,
  type DetailEpisodeRow
} from "@/modules/detail/services/bangumi-detail-fetcher";

@Injectable()
export class DetailService {
  constructor(private readonly repo: DetailRepository) {}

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
    let summary: string | null = null;
    let totalEpisodes: number | null = null;
    let episodes: DetailEpisodeRow[] = [];
    let characters: DetailCharacterRow[] = [];
    if (item.source === "bangumi" && (item.module === "anime" || item.module === "comic" || item.module === "novel")) {
      const subjectId = parseBangumiSubjectId(item.sourceItemId);
      if (subjectId) {
        try {
          const extract = await fetchBangumiSubjectExtract(subjectId);
          if (extract) {
            summary = extract.summary;
            totalEpisodes = extract.totalEpisodes;
            episodes = extract.episodes;
            characters = extract.characters;
          }
        } catch {
          // Swallow: enrichment is opportunistic, not blocking.
        }
      }
    }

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
      summary,
      totalEpisodes,
      episodes,
      characters,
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
      return { id: created.id, updatedAt: created.updatedAt.toISOString() };
    }

    const result = await this.repo.patchProgressWithLock(ownerUserId, id, {
      ...dto,
      expectedUpdatedAt: new Date(dto.expectedUpdatedAt)
    });
    if (!result.count) {
      throw new ConflictException("OPTIMISTIC_LOCK_CONFLICT");
    }
    const next = await this.repo.getProgress(ownerUserId, id);
    return { id: next?.id, updatedAt: next?.updatedAt.toISOString() };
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

  async patchFavorite(ownerUserId: string, module: ModuleType, id: string, dto: PatchDetailFavoriteDto) {
    const item = await this.repo.getItem(ownerUserId, module, id);
    if (!item) {
      throw new NotFoundException("NOT_FOUND");
    }

    await this.repo.patchFavorite(ownerUserId, id, dto.favorite);
    return { id, favorite: dto.favorite };
  }
}
