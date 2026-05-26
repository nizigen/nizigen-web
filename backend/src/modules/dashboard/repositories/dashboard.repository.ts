import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/infra/prisma/prisma.service";

@Injectable()
export class DashboardRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getRecentItems(ownerUserId: string) {
    return this.prisma.contentItem.findMany({
      where: { ownerUserId, deletedAt: null },
      orderBy: { updatedAt: "desc" },
      take: 20,
      include: {
        progressRecords: {
          where: { ownerUserId, deletedAt: null },
          orderBy: { updatedAt: "desc" },
          take: 1
        }
      }
    });
  }

  async getItemsForDuration(ownerUserId: string) {
    return this.prisma.contentItem.findMany({
      where: { ownerUserId, deletedAt: null },
      include: {
        progressRecords: {
          where: { ownerUserId, deletedAt: null },
          orderBy: { updatedAt: "desc" },
          take: 1
        }
      }
    });
  }

  async getProgressRecords(ownerUserId: string) {
    return this.prisma.progressRecord.findMany({
      where: { ownerUserId, deletedAt: null }
    });
  }
}
