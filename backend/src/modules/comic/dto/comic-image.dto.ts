import { Type } from "class-transformer";
import { IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Min } from "class-validator";

export class ComicChapterQueryDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  source?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  sourceItemId?: string;

  @IsString()
  @IsNotEmpty()
  chapterId!: string;

  @IsOptional()
  @IsUUID()
  itemId?: string;
}

/**
 * A page request is either online (source + sourceItemId) or local (itemId).
 * Both carry chapterId + page. source/sourceItemId are optional so a downloaded
 * page can be served from disk by itemId alone; the controller resolves the local
 * branch first and falls through to the online branch when source params exist.
 */
export class ComicImageQueryDto {
  @IsString()
  @IsNotEmpty()
  chapterId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  page!: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  source?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  sourceItemId?: string;

  @IsOptional()
  @IsUUID()
  itemId?: string;
}
