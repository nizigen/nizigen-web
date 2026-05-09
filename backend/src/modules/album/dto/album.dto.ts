import { Type } from "class-transformer";
import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from "class-validator";

export class CreateAlbumAssetDto {
  @IsString()
  @IsNotEmpty()
  hash!: string;

  @IsString()
  @IsNotEmpty()
  storageKey!: string;

  @IsString()
  @IsNotEmpty()
  cloudProvider!: string;

  @IsString()
  @IsNotEmpty()
  originalFilename!: string;

  @IsString()
  @IsNotEmpty()
  mimeType!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  sizeBytes!: number;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  width?: number;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  height?: number;

  @IsOptional()
  @IsString()
  sourceType?: string;
}
