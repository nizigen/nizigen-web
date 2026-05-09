import { IsIn, IsOptional, IsString } from "class-validator";

export class LibraryQueryDto {
  @IsOptional()
  @IsIn(["recent_updated", "title", "rating_desc"])
  sort?: "recent_updated" | "title" | "rating_desc";

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  tag?: string;
}
