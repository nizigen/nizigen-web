import { Module } from "@nestjs/common";
import { AlbumRepository } from "@/modules/album/repositories/album.repository";
import { CircleController } from "@/modules/circle/controllers/circle.controller";
import { CircleService } from "@/modules/circle/services/circle.service";
import { CircleRepository } from "@/modules/circle/repositories/circle.repository";

@Module({
  controllers: [CircleController],
  providers: [CircleService, CircleRepository, AlbumRepository]
})
export class CircleModule {}
