import { Type } from "class-transformer";
import { IsInt, IsNotEmpty, IsOptional, IsString, IsUrl, IsUUID, Min } from "class-validator";

export class ComicImageFavoriteQueryDto {
  @IsUUID()
  itemId!: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  chapterId?: string;
}

export class CreateComicImageFavoriteDto {
  @IsUUID()
  itemId!: string;

  @IsString()
  @IsNotEmpty()
  chapterId!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  chapterNumber?: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  pageIndex!: number;

  @IsString()
  @IsNotEmpty()
  imageUrl!: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  source?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  sourceItemId?: string;
}
