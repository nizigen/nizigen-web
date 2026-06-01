import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "@/infra/prisma/prisma.service";

@Injectable()
export class ShareService {
  constructor(private readonly prisma: PrismaService) {}

  async getPublicShare(shareId: string) {
    const row = await this.prisma.circleShareProjection.findFirst({
      where: {
        shareId,
        revokedAt: null,
        deletedAt: null,
        expiresAt: { gt: new Date() }
      }
    });

    if (!row) {
      throw new NotFoundException("NOT_FOUND");
    }

    return {
      shareId: row.shareId,
      generatedAt: row.generatedAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
      payload: row.payloadJson
    };
  }

  async revoke(ownerUserId: string, postId: string) {
    const result = await this.prisma.circleShareProjection.updateMany({
      where: {
        ownerUserId,
        postId,
        revokedAt: null,
        deletedAt: null
      },
      data: {
        revokedAt: new Date()
      }
    });

    if (!result.count) {
      throw new NotFoundException("NOT_FOUND");
    }

    return { postId, revoked: true };
  }
}
