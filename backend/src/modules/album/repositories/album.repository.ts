import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/infra/prisma/prisma.service";
import { CreateAlbumAssetDto } from "@/modules/album/dto/album.dto";

@Injectable()
export class AlbumRepository {
  constructor(private readonly prisma: PrismaService) {}

  listAssets(ownerUserId: string) {
    return this.prisma.albumAsset.findMany({
      where: { ownerUserId, deletedAt: null },
      orderBy: { createdAt: "desc" }
    });
  }

  createAsset(ownerUserId: string, dto: CreateAlbumAssetDto) {
    return this.prisma.albumAsset.create({
      data: {
        ownerUserId,
        createdByUserId: ownerUserId,
        updatedByUserId: ownerUserId,
        hash: dto.hash,
        storageKey: dto.storageKey,
        cloudProvider: dto.cloudProvider,
        originalFilename: dto.originalFilename,
        mimeType: dto.mimeType,
        sizeBytes: dto.sizeBytes,
        width: dto.width,
        height: dto.height,
        sourceType: dto.sourceType ?? "album_local_upload",
        importedAt: new Date()
      }
    });
  }

  trashAsset(ownerUserId: string, id: string) {
    return this.prisma.albumAsset.updateMany({
      where: { id, ownerUserId, deletedAt: null },
      data: { deletedAt: new Date() }
    });
  }

  restoreAsset(ownerUserId: string, id: string) {
    return this.prisma.albumAsset.updateMany({
      where: { id, ownerUserId },
      data: { deletedAt: null }
    });
  }

  purgeAsset(ownerUserId: string, id: string) {
    return this.prisma.albumAsset.deleteMany({ where: { id, ownerUserId } });
  }
}
