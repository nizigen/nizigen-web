import { Type } from "class-transformer";
import { IsInt, IsNotEmpty, IsString, Min } from "class-validator";

export class ComicChapterQueryDto {
  @IsString()
  @IsNotEmpty()
  source!: string;

  @IsString()
  @IsNotEmpty()
  sourceItemId!: string;

  @IsString()
  @IsNotEmpty()
  chapterId!: string;
}

export class ComicImageQueryDto extends ComicChapterQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  page!: number;
}
