import { Injectable } from "@nestjs/common";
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

      for (const [index, url] of (dto.mediaUrls ?? []).entries()) {
        await tx.circleMedia.create({
          data: {
            ownerUserId,
            postId: post.id,
            assetUrl: url,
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
            mediaUrls: dto.mediaUrls ?? []
          },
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

  getPost(ownerUserId: string, id: string) {
    return this.prisma.circlePost.findFirst({ where: { id, ownerUserId, deletedAt: null } });
  }
}
