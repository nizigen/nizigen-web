import { Module } from "@nestjs/common";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";
import { LibraryController } from "@/modules/library/controllers/library.controller";
import { LibraryService } from "@/modules/library/services/library.service";
import { LibraryRepository } from "@/modules/library/repositories/library.repository";

@Module({
  controllers: [LibraryController],
  providers: [LibraryService, LibraryRepository, DiscoverRepository]
})
export class LibraryModule {}
