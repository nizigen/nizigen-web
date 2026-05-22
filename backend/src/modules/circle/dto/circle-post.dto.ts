import { Type } from "class-transformer";
import { IsArray, IsIn, IsInt, IsOptional, IsString, Min, ValidateNested } from "class-validator";

class CircleMediaItemDto {
  @IsIn(["upload", "album_ref"])
  mode!: "upload" | "album_ref";

  @IsOptional()
  @IsString()
  assetId?: string;

  @IsOptional()
  @IsString()
  tempUploadKey?: string;

  @IsOptional()
  @IsString()
  hash?: string;

  @IsOptional()
  @IsString()
  mimeType?: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  sizeBytes?: number;
}

export class CreateCirclePostDto {
  @IsOptional()
  @IsString()
  contentText?: string;

  @IsOptional()
  @IsIn(["happy", "calm", "sad", "excited", "tired"])
  mood?: "happy" | "calm" | "sad" | "excited" | "tired";

  @IsOptional()
  @IsArray()
  tags?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CircleMediaItemDto)
  media?: CircleMediaItemDto[];

  @IsOptional()
  boundItem?: {
    module: "anime" | "comic" | "novel" | "game" | "goods" | "circle";
    itemId: string;
    title: string;
  };
}

export class CreateCircleShareDto {
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  expiresInDays?: number;
}

export class PatchCirclePostDto {
  @IsOptional()
  @IsString()
  contentText?: string;
}
