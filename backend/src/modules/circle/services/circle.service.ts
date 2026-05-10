import { Injectable, NotFoundException } from "@nestjs/common";
import { CreateCirclePostDto, CreateCircleShareDto } from "@/modules/circle/dto/circle-post.dto";
import { CircleRepository } from "@/modules/circle/repositories/circle.repository";
import { ObservabilityService } from "@/common/observability/observability.service";

@Injectable()
export class CircleService {
  constructor(
    private readonly repo: CircleRepository,
    private readonly observability: ObservabilityService
  ) {}

  async list(ownerUserId: string) {
    const rows = await this.repo.listPosts(ownerUserId);
    return rows.map((row) => ({
      id: row.id,
      contentText: row.contentText,
      mood: row.mood,
      tags: row.tagsJson,
      mediaUrls: row.media.map((m) => m.assetUrl),
      boundItem: row.boundModule
        ? {
            module: row.boundModule,
            itemId: row.boundItemId,
            title: row.boundItemTitleSnapshot
          }
        : null,
      createdAt: row.createdAt
    }));
  }

  async create(ownerUserId: string, dto: CreateCirclePostDto) {
    const post = await this.repo.createPost(ownerUserId, dto);
    return { id: post.id };
  }

  async remove(ownerUserId: string, id: string) {
    const result = await this.repo.softDeletePost(ownerUserId, id);
    if (!result.count) {
      throw new NotFoundException("NOT_FOUND");
    }
    return { id, deleted: true };
  }

  async createShare(ownerUserId: string, postId: string, dto: CreateCircleShareDto) {
    this.observability.increment("share_projection_requests");
    const share = await this.repo.createShareProjection(ownerUserId, postId, dto.expiresInDays ?? 7);
    if (!share) {
      this.observability.increment("share_projection_failures");
      throw new NotFoundException("NOT_FOUND");
    }

    return {
      postId,
      shareId: share.shareId,
      shareUrl: `/share/circle/${share.shareId}`,
      expiresAt: share.expiresAt
    };
  }
}
