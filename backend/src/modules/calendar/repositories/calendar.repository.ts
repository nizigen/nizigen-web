import { Injectable } from "@nestjs/common";
import { ModuleType, Prisma } from "@prisma/client";
import { PrismaService } from "@/infra/prisma/prisma.service";

@Injectable()
export class CalendarRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findImportedItemIds(ownerUserId: string, module: ModuleType, source: string, sourceItemIds: string[]) {
    if (sourceItemIds.length === 0) {
      return new Map<string, string>();
    }
    const records = await this.prisma.discoverImportRecord.findMany({
      where: {
        ownerUserId,
        module,
        source,
        sourceItemId: { in: sourceItemIds },
        deletedAt: null
      },
      select: {
        sourceItemId: true,
        importedItemId: true
      }
    });
    return new Map(
      records
        .filter((record): record is { sourceItemId: string; importedItemId: string } => Boolean(record.importedItemId))
        .map((record) => [record.sourceItemId, record.importedItemId])
    );
  }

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

  async patchItemMetadata(ownerUserId: string, itemId: string, metadataPatch: Record<string, unknown>) {
    const item = await this.prisma.contentItem.findFirst({
      where: {
        id: itemId,
        ownerUserId,
        deletedAt: null
      },
      select: {
        metadata: true
      }
    });
    const current = item?.metadata && typeof item.metadata === "object" ? (item.metadata as Record<string, unknown>) : {};
    return this.prisma.contentItem.updateMany({
      where: {
        id: itemId,
        ownerUserId,
        deletedAt: null
      },
      data: {
        metadata: {
          ...current,
          ...metadataPatch
        } as Prisma.InputJsonValue,
        updatedByUserId: ownerUserId
      }
    });
  }
}
