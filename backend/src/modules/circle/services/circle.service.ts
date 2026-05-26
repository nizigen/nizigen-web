import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "@/infra/prisma/prisma.service";
import { AlbumRepository } from "@/modules/album/repositories/album.repository";
import { CreateCirclePostDto, CreateCircleShareDto, PatchCirclePostDto } from "@/modules/circle/dto/circle-post.dto";
import { CircleRepository } from "@/modules/circle/repositories/circle.repository";
import { ObservabilityService } from "@/common/observability/observability.service";

export async function syncCircleAlbumReferences({
  ownerUserId,
  postId,
  media,
  albumRepo
}: {
  ownerUserId: string;
  postId: string;
  media: CreateCirclePostDto["media"];
  albumRepo: Pick<AlbumRepository, "ensureSystemReference">;
}) {
  const assetIds = (media ?? [])
    .filter((item) => item.mode === "album_ref" && Boolean(item.assetId))
    .map((item) => item.assetId as string);

  for (const assetId of assetIds) {
    await albumRepo.ensureSystemReference(ownerUserId, assetId, "circle", postId);
  }
}

@Injectable()
export class CircleService {
  constructor(
    private readonly repo: CircleRepository,
    private readonly albumRepo: AlbumRepository,
    private readonly prisma: PrismaService,
    private readonly observability: ObservabilityService
  ) {}

  async list(ownerUserId: string) {
    const rows = await this.repo.listPosts(ownerUserId);
    const assetIds = rows
      .flatMap((row) => row.media)
      .filter((media) => media.mode === "album_ref" && Boolean(media.assetId))
      .map((media) => media.assetId as string);
    const assetMap =
      assetIds.length > 0
        ? new Map(
            (
              await this.prisma.albumAsset.findMany({
                where: {
                  ownerUserId,
                  id: { in: assetIds },
                  deletedAt: null
                },
                select: {
                  id: true,
                  storageKey: true,
                  width: true,
                  height: true
                }
              })
            ).map((asset) => [asset.id, asset] as const)
          )
        : new Map();

    return rows.map((row) => ({
      id: row.id,
      contentText: row.contentText,
      mood: row.mood,
      tags: row.tagsJson,
      media: row.media.map((m) => {
        const linkedAsset = m.assetId ? assetMap.get(m.assetId) : undefined;
        const repairedUrl =
          m.mode === "album_ref" && linkedAsset?.storageKey ? `/api/v1/storage/${linkedAsset.storageKey}/thumbnail` : m.assetUrl;
        return {
          mode: m.mode,
          assetId: m.assetId,
          url: repairedUrl,
          thumbnailUrl: m.thumbnailUrl ?? repairedUrl,
          width: m.width ?? linkedAsset?.width,
          height: m.height ?? linkedAsset?.height
        };
      }),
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
    await syncCircleAlbumReferences({
      ownerUserId,
      postId: post.id,
      media: dto.media,
      albumRepo: this.albumRepo
    });
    const mediaPayload = (dto.media ?? []).map((item, index) => ({ ...item, index }));
    await this.prisma.outboxEvent.create({
      data: {
        ownerUserId,
        eventType: "circle_album_sync_requested",
        aggregateType: "circle_post",
        aggregateId: post.id,
        payloadJson: {
          postId: post.id,
          ownerUserId,
          boundItem: dto.boundItem
            ? {
                module: dto.boundItem.module,
                itemId: dto.boundItem.itemId
              }
            : undefined,
          media: mediaPayload
        } as Prisma.InputJsonValue,
        status: "pending",
        retryCount: 0,
        nextRetryAt: new Date()
      }
    });
    this.observability.increment("circle_album_sync_requested_total");
    return { id: post.id, syncStatus: "pending" as const };
  }

  async remove(ownerUserId: string, id: string) {
    const result = await this.repo.softDeletePost(ownerUserId, id);
    if (!result.count) {
      throw new NotFoundException("NOT_FOUND");
    }
    return { id, deleted: true };
  }

  async patch(ownerUserId: string, id: string, dto: PatchCirclePostDto) {
    const updated = await this.repo.patchPost(ownerUserId, id, {
      contentText: dto.contentText
    });
    if (!updated) {
      throw new NotFoundException("NOT_FOUND");
    }
    return {
      id: updated.id,
      contentText: updated.contentText
    };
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
