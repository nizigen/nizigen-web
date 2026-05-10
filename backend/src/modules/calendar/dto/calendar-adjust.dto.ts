import { IsDateString } from "class-validator";

export class CalendarAdjustDto {
  @IsDateString()
  occurAt!: string;
}

