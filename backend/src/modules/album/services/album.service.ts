import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import {
  CreateAlbumAssetDto,
  CreateAlbumFolderDto,
  CreateAlbumReferenceDto
} from "@/modules/album/dto/album.dto";
import { AlbumRepository } from "@/modules/album/repositories/album.repository";

@Injectable()
export class AlbumService {
  constructor(private readonly repo: AlbumRepository) {}

  async list(ownerUserId: string) {
    return this.repo.listAssets(ownerUserId);
  }

  async create(ownerUserId: string, dto: CreateAlbumAssetDto) {
    const created = await this.repo.createAsset(ownerUserId, dto);
    return { id: created.id };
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
    try {
      const created = await this.repo.createReference(ownerUserId, assetId, dto);
      return { id: created.id };
    } catch {
      throw new ConflictException("ALBUM_REFERENCE_CONFLICT");
    }
  }
}
