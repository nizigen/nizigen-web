import { Module } from "@nestjs/common";
import { MineController } from "@/modules/mine/controllers/mine.controller";
import { MineService } from "@/modules/mine/services/mine.service";
import { MineRepository } from "@/modules/mine/repositories/mine.repository";

@Module({
  controllers: [MineController],
  providers: [MineService, MineRepository]
})
export class MineModule {}
