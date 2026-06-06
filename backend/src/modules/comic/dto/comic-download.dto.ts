import { Type } from "class-transformer";
import { ArrayMaxSize, IsArray, IsBoolean, IsInt, IsOptional, IsString, IsUUID, Min } from "class-validator";

export class CreateDownloadDto {
  @IsUUID()
  itemId!: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(1000)
  @IsString({ each: true })
  chapterIds?: string[];

  @IsOptional()
  @IsBoolean()
  whole?: boolean;
}

export class ReorderDownloadDto {
  @IsOptional()
  @IsBoolean()
  moveToFront?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  order?: number;
}
