import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { PrismaService } from "@/infra/prisma/prisma.service";

@Injectable()
export class LibraryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listByModule(ownerUserId: string, module: ModuleType) {
    return this.prisma.contentItem.findMany({
      where: { ownerUserId, module, deletedAt: null },
      orderBy: { updatedAt: "desc" }
    });
  }

  async listRatings(ownerUserId: string) {
    return this.prisma.itemRating.findMany({ where: { ownerUserId, deletedAt: null } });
  }

  async listProgress(ownerUserId: string) {
    return this.prisma.progressRecord.findMany({ where: { ownerUserId, deletedAt: null } });
  }
}
