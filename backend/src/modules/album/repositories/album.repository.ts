import { Injectable } from "@nestjs/common";
import { PrismaService } from "@/infra/prisma/prisma.service";
import {
  CreateAlbumAssetDto,
  CreateAlbumFolderDto,
  CreateAlbumReferenceDto
} from "@/modules/album/dto/album.dto";

@Injectable()
export class AlbumRepository {
  constructor(private readonly prisma: PrismaService) {}

  listAssets(ownerUserId: string) {
    return this.prisma.albumAsset.findMany({
      where: { ownerUserId, deletedAt: null },
      orderBy: { createdAt: "desc" }
    });
  }

  async createAsset(ownerUserId: string, dto: CreateAlbumAssetDto) {
    const existing = await this.prisma.albumAsset.findFirst({
      where: { ownerUserId, hash: dto.hash, deletedAt: null }
    });
    if (existing) {
      return existing;
    }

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

  listFolders(ownerUserId: string) {
    return this.prisma.albumFolder.findMany({
      where: { ownerUserId, deletedAt: null },
      orderBy: [{ folderType: "asc" }, { createdAt: "asc" }]
    });
  }

  createFolder(ownerUserId: string, dto: CreateAlbumFolderDto) {
    return this.prisma.albumFolder.create({
      data: {
        ownerUserId,
        name: dto.name,
        folderType: dto.folderType ?? "custom",
        parentId: dto.parentId,
        module: dto.module,
        itemId: dto.itemId
      }
    });
  }

  listReferences(ownerUserId: string, assetId: string) {
    return this.prisma.albumReference.findMany({
      where: { ownerUserId, assetId, deletedAt: null },
      include: { folder: true },
      orderBy: { createdAt: "desc" }
    });
  }

  createReference(ownerUserId: string, assetId: string, dto: CreateAlbumReferenceDto) {
    return this.prisma.albumReference.create({
      data: {
        ownerUserId,
        assetId,
        folderId: dto.folderId,
        refType: dto.refType ?? "custom",
        module: dto.module,
        itemId: dto.itemId
      }
    });
  }
}
