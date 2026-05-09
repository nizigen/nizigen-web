import { IsIn, IsOptional, IsString } from "class-validator";

export class CalendarQueryDto {
  @IsOptional()
  @IsIn(["past", "future"])
  axis?: "past" | "future";

  @IsOptional()
  @IsString()
  date?: string;

  @IsOptional()
  @IsIn(["month", "agenda"])
  view?: "month" | "agenda";
}
