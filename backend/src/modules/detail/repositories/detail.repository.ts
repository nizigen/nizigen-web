import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { PrismaService } from "@/infra/prisma/prisma.service";

@Injectable()
export class DetailRepository {
  constructor(private readonly prisma: PrismaService) {}

  getItem(ownerUserId: string, module: ModuleType, id: string) {
    return this.prisma.contentItem.findFirst({
      where: { id, ownerUserId, module, deletedAt: null }
    });
  }

  getProgress(ownerUserId: string, itemId: string) {
    return this.prisma.progressRecord.findFirst({
      where: { ownerUserId, itemId, deletedAt: null }
    });
  }

  getRating(ownerUserId: string, itemId: string) {
    return this.prisma.itemRating.findFirst({
      where: { ownerUserId, itemId, deletedAt: null }
    });
  }

  getMoments(ownerUserId: string, itemId: string) {
    return this.prisma.itemMoment.findMany({
      where: { ownerUserId, itemId, deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 20
    });
  }
}
