import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/infra/prisma/prisma.service";

@Injectable()
export class DashboardRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getRecentItems(ownerUserId: string) {
    return this.prisma.contentItem.findMany({
      where: { ownerUserId, deletedAt: null },
      orderBy: { updatedAt: "desc" },
      take: 20
    });
  }

  async getProgressRecords(ownerUserId: string) {
    return this.prisma.progressRecord.findMany({
      where: { ownerUserId, deletedAt: null }
    });
  }
}
