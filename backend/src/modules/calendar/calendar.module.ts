import { Module } from "@nestjs/common";
import { CalendarController } from "@/modules/calendar/controllers/calendar.controller";
import { CalendarService } from "@/modules/calendar/services/calendar.service";
import { CalendarRepository } from "@/modules/calendar/repositories/calendar.repository";
import { DiscoverRepository } from "@/modules/discover/repositories/discover.repository";
import { MangaDexAdapter } from "@/modules/discover/adapters/mangadex-adapter";

@Module({
  controllers: [CalendarController],
  providers: [CalendarService, CalendarRepository, DiscoverRepository, MangaDexAdapter]
})
export class CalendarModule {}
