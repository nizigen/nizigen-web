import { Module } from "@nestjs/common";
import { AlbumController } from "@/modules/album/controllers/album.controller";
import { AlbumService } from "@/modules/album/services/album.service";
import { AlbumRepository } from "@/modules/album/repositories/album.repository";

@Module({
  controllers: [AlbumController],
  providers: [AlbumService, AlbumRepository]
})
export class AlbumModule {}
