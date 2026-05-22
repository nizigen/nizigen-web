import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import { PrismaService } from "@/infra/prisma/prisma.service";

@Injectable()
export class CalendarRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findScheduledItems(ownerUserId: string, module: ModuleType) {
    return this.prisma.contentItem.findMany({
      where: {
        ownerUserId,
        module,
        deletedAt: null
      },
      include: {
        progressRecords: {
          where: {
            ownerUserId,
            deletedAt: null
          },
          orderBy: { updatedAt: "desc" },
          take: 1
        }
      },
      orderBy: { updatedAt: "desc" }
    });
  }
}
