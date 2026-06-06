import { ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsNumber, IsObject, IsOptional, IsString, Max, Min } from "class-validator";

export class PatchDetailProgressDto {
  @IsNumber()
  @Min(0)
  current!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  total?: number;

  @IsString()
  unit!: string;

  @IsString()
  status!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  page?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  maxPage?: number;

  @IsOptional()
  @IsString()
  chapterGroup?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(5000)
  readEpisodes?: string[];

  @IsDateString()
  expectedUpdatedAt!: string;
}

export class PatchDetailRatingDto {
  @IsNumber()
  @Min(0)
  @Max(10)
  score!: number;

  @IsOptional()
  @IsObject()
  dimensions?: Record<string, unknown>;

  @IsDateString()
  expectedUpdatedAt!: string;
}

export class CreateDetailMomentDto {
  @IsOptional()
  @IsString()
  contentText?: string;

  @IsOptional()
  @IsObject()
  anchor?: Record<string, unknown>;

  @IsOptional()
  @IsObject({ each: true })
  attachments?: Array<{
    assetId: string;
    thumbnailUrl: string;
    caption?: string;
    ocrText?: string;
  }>;
}

export class PatchDetailMomentDto {
  @IsOptional()
  @IsString()
  contentText?: string;
}

export class PatchDetailFavoriteDto {
  @IsBoolean()
  favorite!: boolean;
}
