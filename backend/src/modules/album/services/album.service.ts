import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import {
  CreateAlbumAssetDto,
  CreateAlbumFolderDto,
  CreateAlbumReferenceDto,
  VerifyCleanupPolicyDto
} from "@/modules/album/dto/album.dto";
import { AlbumRepository } from "@/modules/album/repositories/album.repository";
import { ObservabilityService } from "@/common/observability/observability.service";

@Injectable()
export class AlbumService {
  constructor(
    private readonly repo: AlbumRepository,
    private readonly observability: ObservabilityService
  ) {}

  async list(ownerUserId: string) {
    return this.repo.listAssets(ownerUserId);
  }

  async trash(ownerUserId: string, id: string) {
    const r = await this.repo.trashAsset(ownerUserId, id);
    if (!r.count) {
      throw new NotFoundException("NOT_FOUND");
    }
    return { id, trashed: true };
  }

  async restore(ownerUserId: string, id: string) {
    const r = await this.repo.restoreAsset(ownerUserId, id);
    if (!r.count) {
      throw new NotFoundException("NOT_FOUND");
    }
    return { id, restored: true };
  }

  async purge(ownerUserId: string, id: string) {
    const r = await this.repo.purgeAsset(ownerUserId, id);
    if (!r.count) {
      throw new NotFoundException("NOT_FOUND");
    }
    return { id, purged: true };
  }

  async listFolders(ownerUserId: string) {
    return this.repo.listFolders(ownerUserId);
  }

  async createFolder(ownerUserId: string, dto: CreateAlbumFolderDto) {
    const created = await this.repo.createFolder(ownerUserId, dto);
    return { id: created.id };
  }

  async listReferences(ownerUserId: string, assetId: string) {
    return this.repo.listReferences(ownerUserId, assetId);
  }

  async createReference(ownerUserId: string, assetId: string, dto: CreateAlbumReferenceDto) {
    const [asset, folder] = await Promise.all([
      this.repo.getAsset(ownerUserId, assetId),
      this.repo.getFolder(ownerUserId, dto.folderId)
    ]);
    if (!asset || !folder) {
      throw new NotFoundException("NOT_FOUND");
    }

    try {
      const created = await this.repo.createReference(ownerUserId, assetId, dto);
      return { id: created.id };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException("ALBUM_REFERENCE_CONFLICT");
      }
      throw error;
    }
  }

  async create(ownerUserId: string, dto: CreateAlbumAssetDto) {
    this.observability.increment("album_upload_requests");
    try {
      const created = await this.repo.createAsset(ownerUserId, dto);
      return { id: created.id };
    } catch (error) {
      this.observability.increment("album_upload_failures");
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException("ALBUM_ASSET_CONFLICT");
      }
      throw error;
    }
  }

  async verifyCleanupPolicy(ownerUserId: string, assetId: string, dto: VerifyCleanupPolicyDto) {
    const asset = await this.repo.getAsset(ownerUserId, assetId);
    if (!asset) {
      throw new NotFoundException("NOT_FOUND");
    }

    const referenceCount = await this.repo.countReferences(ownerUserId, assetId);
    const canPurge = referenceCount === 0;
    let cleanedReferences = 0;
    if (!canPurge && dto.cleanupDanglingReferences) {
      const result = await this.repo.cleanupReferences(ownerUserId, assetId);
      cleanedReferences = result.count;
    }

    return {
      assetId,
      canPurge: canPurge || cleanedReferences > 0,
      referenceCount,
      cleanedReferences
    };
  }
}
