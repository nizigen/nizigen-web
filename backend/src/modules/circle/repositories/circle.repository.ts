import { Injectable } from "@nestjs/common";
import { MediaMode, Prisma } from "@prisma/client";
import { randomUUID } from "crypto";
import { PrismaService } from "@/infra/prisma/prisma.service";
import { CreateCirclePostDto } from "@/modules/circle/dto/circle-post.dto";

@Injectable()
export class CircleRepository {
  constructor(private readonly prisma: PrismaService) {}

  listPosts(ownerUserId: string) {
    return this.prisma.circlePost.findMany({
      where: { ownerUserId, deletedAt: null },
      include: { media: { where: { deletedAt: null }, orderBy: { orderIndex: "asc" } } },
      orderBy: { createdAt: "desc" }
    });
  }

  async createPost(ownerUserId: string, dto: CreateCirclePostDto) {
    return this.prisma.$transaction(async (tx) => {
      const post = await tx.circlePost.create({
        data: {
          ownerUserId,
          createdByUserId: ownerUserId,
          updatedByUserId: ownerUserId,
          contentText: dto.contentText,
          mood: dto.mood,
          tagsJson: dto.tags ?? [],
          boundModule: dto.boundItem?.module,
          boundItemId: dto.boundItem?.itemId,
          boundItemTitleSnapshot: dto.boundItem?.title,
          visibility: "private"
        }
      });
      const outboxMedia = (dto.media ?? []).map((item) => ({
        mode: item.mode,
        assetId: item.assetId,
        tempUploadKey: item.tempUploadKey,
        hash: item.hash,
        mimeType: item.mimeType,
        sizeBytes: item.sizeBytes
      }));

      for (const [index, item] of (dto.media ?? []).entries()) {
        const linkedAsset =
          item.mode === "album_ref" && item.assetId
            ? await tx.albumAsset.findFirst({
                where: {
                  id: item.assetId,
                  ownerUserId,
                  deletedAt: null
                }
              })
            : null;
        const assetUrl =
          item.mode === "album_ref"
            ? linkedAsset?.storageKey
              ? `/api/v1/storage/${linkedAsset.storageKey}/thumbnail`
              : ""
            : item.tempUploadKey ?? "";
        await tx.circleMedia.create({
          data: {
            ownerUserId,
            postId: post.id,
            mode: item.mode as MediaMode,
            assetId: item.assetId,
            assetUrl,
            thumbnailUrl: item.mode === "album_ref" ? assetUrl : undefined,
            width: linkedAsset?.width,
            height: linkedAsset?.height,
            orderIndex: index
          }
        });
      }

      await tx.outboxEvent.create({
        data: {
          ownerUserId,
          eventType: "circle_post_created",
          aggregateType: "circle_post",
          aggregateId: post.id,
          payloadJson: {
            postId: post.id,
            media: outboxMedia
          } as unknown as Prisma.InputJsonValue,
          status: "pending"
        }
      });

      return post;
    });
  }

  softDeletePost(ownerUserId: string, id: string) {
    return this.prisma.circlePost.updateMany({
      where: { id, ownerUserId, deletedAt: null },
      data: { deletedAt: new Date() }
    });
  }

  async patchPost(ownerUserId: string, id: string, input: { contentText?: string }) {
    const result = await this.prisma.circlePost.updateMany({
      where: { id, ownerUserId, deletedAt: null },
      data: {
        contentText: input.contentText,
        updatedByUserId: ownerUserId
      }
    });
    if (!result.count) {
      return null;
    }
    return this.getPost(ownerUserId, id);
  }

  getPost(ownerUserId: string, id: string) {
    return this.prisma.circlePost.findFirst({
      where: { id, ownerUserId, deletedAt: null },
      include: { media: { where: { deletedAt: null }, orderBy: { orderIndex: "asc" } } }
    });
  }

  async createShareProjection(ownerUserId: string, postId: string, expiresInDays = 7) {
    const post = await this.getPost(ownerUserId, postId);
    if (!post) {
      return null;
    }

    const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);
    const payload = {
      post: {
        id: post.id,
        contentText: post.contentText,
        mood: post.mood,
        tags: post.tagsJson,
        createdAt: post.createdAt,
        boundItem: post.boundModule
          ? {
              module: post.boundModule,
              itemId: post.boundItemId,
              title: post.boundItemTitleSnapshot
            }
          : null,
        media: post.media.map((m) => ({
          url: m.assetUrl,
          thumbnailUrl: m.thumbnailUrl,
          width: m.width,
          height: m.height,
          caption: m.caption,
          orderIndex: m.orderIndex
        }))
      }
    };

    return this.prisma.$transaction(async (tx) => {
      const projection = await tx.circleShareProjection.create({
        data: {
          ownerUserId,
          postId,
          shareId: randomUUID(),
          shareMode: "public_link",
          payloadJson: payload as Prisma.InputJsonValue,
          expiresAt,
          generatedAt: new Date()
        }
      });

      await tx.outboxEvent.create({
        data: {
          ownerUserId,
          eventType: "circle_share_generated",
          aggregateType: "circle_post",
          aggregateId: postId,
          payloadJson: {
            postId,
            shareId: projection.shareId,
            expiresAt: projection.expiresAt.toISOString()
          },
          status: "pending"
        }
      });

      return projection;
    });
  }
}
