import { Module } from "@nestjs/common";
import { CalendarController } from "@/modules/calendar/controllers/calendar.controller";
import { CalendarService } from "@/modules/calendar/services/calendar.service";
import { CalendarRepository } from "@/modules/calendar/repositories/calendar.repository";

@Module({
  controllers: [CalendarController],
  providers: [CalendarService, CalendarRepository]
})
export class CalendarModule {}
