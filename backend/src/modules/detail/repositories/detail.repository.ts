import { Injectable } from "@nestjs/common";
import { ModuleType, Prisma } from "@prisma/client";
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

  getMoment(ownerUserId: string, itemId: string, momentId: string) {
    return this.prisma.itemMoment.findFirst({
      where: {
        id: momentId,
        ownerUserId,
        itemId,
        deletedAt: null
      }
    });
  }

  patchProgressWithLock(ownerUserId: string, itemId: string, input: {
    current: number;
    total?: number;
    unit: string;
    status: string;
    page?: number;
    maxPage?: number;
    chapterGroup?: string;
    readEpisodes?: string[];
    expectedUpdatedAt: Date;
  }) {
    return this.prisma.progressRecord.updateMany({
      where: {
        ownerUserId,
        itemId,
        deletedAt: null,
        updatedAt: input.expectedUpdatedAt
      },
      data: {
        current: input.current,
        total: input.total,
        unit: input.unit,
        status: input.status,
        ...(input.page !== undefined ? { page: input.page } : {}),
        ...(input.maxPage !== undefined ? { maxPage: input.maxPage } : {}),
        ...(input.chapterGroup !== undefined ? { chapterGroup: input.chapterGroup } : {}),
        ...(input.readEpisodes !== undefined ? { readEpisodesJson: input.readEpisodes as Prisma.InputJsonValue } : {}),
        updatedByUserId: ownerUserId
      }
    });
  }

  async createProgress(ownerUserId: string, itemId: string, input: {
    current: number;
    total?: number;
    unit: string;
    status: string;
    page?: number;
    maxPage?: number;
    chapterGroup?: string;
    readEpisodes?: string[];
  }) {
    const readEpisodesData =
      input.readEpisodes !== undefined ? { readEpisodesJson: input.readEpisodes as Prisma.InputJsonValue } : {};
    const existing = await this.prisma.progressRecord.findUnique({
      where: { ownerUserId_itemId: { ownerUserId, itemId } }
    });
    if (existing) {
      return this.prisma.progressRecord.update({
        where: { ownerUserId_itemId: { ownerUserId, itemId } },
        data: {
          current: input.current,
          total: input.total,
          unit: input.unit,
          status: input.status,
          ...(input.page !== undefined ? { page: input.page } : {}),
          ...(input.maxPage !== undefined ? { maxPage: input.maxPage } : {}),
          ...(input.chapterGroup !== undefined ? { chapterGroup: input.chapterGroup } : {}),
          ...readEpisodesData,
          deletedAt: null,
          updatedByUserId: ownerUserId,
          lastProgressAt: new Date()
        }
      });
    }

    return this.prisma.progressRecord.create({
      data: {
        ownerUserId,
        createdByUserId: ownerUserId,
        updatedByUserId: ownerUserId,
        itemId,
        current: input.current,
        total: input.total,
        unit: input.unit,
        status: input.status,
        ...(input.page !== undefined ? { page: input.page } : {}),
        ...(input.maxPage !== undefined ? { maxPage: input.maxPage } : {}),
        ...(input.chapterGroup !== undefined ? { chapterGroup: input.chapterGroup } : {}),
        ...readEpisodesData,
        lastProgressAt: new Date()
      }
    });
  }

  patchRatingWithLock(ownerUserId: string, itemId: string, score: number, expectedUpdatedAt: Date) {
    return this.prisma.itemRating.updateMany({
      where: {
        ownerUserId,
        itemId,
        deletedAt: null,
        updatedAt: expectedUpdatedAt
      },
      data: {
        score,
        updatedByUserId: ownerUserId
      }
    });
  }

  createRating(ownerUserId: string, itemId: string, score: number) {
    return this.prisma.itemRating.create({
      data: {
        ownerUserId,
        createdByUserId: ownerUserId,
        updatedByUserId: ownerUserId,
        itemId,
        score
      }
    });
  }

  createMoment(ownerUserId: string, item: { id: string; module: ModuleType }, input: { contentText?: string; anchor?: unknown; attachments?: Array<{ assetId: string; thumbnailUrl: string; caption?: string }> }) {
    const nextAnchor =
      input.attachments && input.attachments.length > 0
        ? {
            ...(input.anchor && typeof input.anchor === "object" ? (input.anchor as Record<string, unknown>) : {}),
            attachments: input.attachments
          }
        : (input.anchor ?? null);

    return this.prisma.itemMoment.create({
      data: {
        ownerUserId,
        createdByUserId: ownerUserId,
        updatedByUserId: ownerUserId,
        itemId: item.id,
        module: item.module,
        contentText: input.contentText,
        anchorJson: nextAnchor as never
      }
    });
  }

  async patchItemStatus(ownerUserId: string, itemId: string, status: string) {
    return this.prisma.contentItem.updateMany({
      where: {
        id: itemId,
        ownerUserId,
        deletedAt: null
      },
      data: {
        status,
        updatedByUserId: ownerUserId
      }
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

  async patchMoment(ownerUserId: string, itemId: string, momentId: string, input: { contentText?: string }) {
    const result = await this.prisma.itemMoment.updateMany({
      where: {
        id: momentId,
        ownerUserId,
        itemId,
        deletedAt: null
      },
      data: {
        contentText: input.contentText,
        updatedByUserId: ownerUserId
      }
    });
    if (!result.count) {
      return null;
    }
    return this.getMoment(ownerUserId, itemId, momentId);
  }

  deleteMoment(ownerUserId: string, itemId: string, momentId: string) {
    return this.prisma.itemMoment.updateMany({
      where: {
        id: momentId,
        ownerUserId,
        itemId,
        deletedAt: null
      },
      data: {
        deletedAt: new Date(),
        updatedByUserId: ownerUserId
      }
    });
  }

  patchFavorite(ownerUserId: string, itemId: string, favorite: boolean) {
    return this.prisma.contentItem.updateMany({
      where: {
        id: itemId,
        ownerUserId,
        deletedAt: null
      },
      data: {
        favorite,
        updatedByUserId: ownerUserId
      }
    });
  }

  async removeItem(ownerUserId: string, itemId: string) {
    const deletedAt = new Date();
    await this.prisma.$transaction([
      this.prisma.contentItem.updateMany({
        where: {
          id: itemId,
          ownerUserId,
          deletedAt: null
        },
        data: {
          deletedAt,
          updatedByUserId: ownerUserId,
          favorite: false
        }
      }),
      this.prisma.discoverImportRecord.updateMany({
        where: {
          ownerUserId,
          importedItemId: itemId,
          deletedAt: null
        },
        data: {
          deletedAt
        }
      }),
      this.prisma.progressRecord.updateMany({
        where: {
          ownerUserId,
          itemId,
          deletedAt: null
        },
        data: {
          deletedAt,
          updatedByUserId: ownerUserId
        }
      }),
      this.prisma.itemRating.updateMany({
        where: {
          ownerUserId,
          itemId,
          deletedAt: null
        },
        data: {
          deletedAt,
          updatedByUserId: ownerUserId
        }
      }),
      this.prisma.itemMoment.updateMany({
        where: {
          ownerUserId,
          itemId,
          deletedAt: null
        },
        data: {
          deletedAt,
          updatedByUserId: ownerUserId
        }
      })
    ]);
  }
}
