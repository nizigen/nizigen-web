import { Module } from "@nestjs/common";
import { CircleController } from "@/modules/circle/controllers/circle.controller";
import { CircleService } from "@/modules/circle/services/circle.service";
import { CircleRepository } from "@/modules/circle/repositories/circle.repository";

@Module({
  controllers: [CircleController],
  providers: [CircleService, CircleRepository]
})
export class CircleModule {}
