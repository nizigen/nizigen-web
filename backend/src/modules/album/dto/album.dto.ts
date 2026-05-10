import { Type } from "class-transformer";
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Min } from "class-validator";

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

export class CreateAlbumFolderDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsString()
  parentId?: string;

  @IsOptional()
  @IsString()
  folderType?: "system" | "custom";

  @IsOptional()
  @IsString()
  module?: "anime" | "comic" | "novel" | "game" | "goods";

  @IsOptional()
  @IsString()
  itemId?: string;
}

export class CreateAlbumReferenceDto {
  @IsString()
  @IsNotEmpty()
  folderId!: string;

  @IsOptional()
  @IsString()
  refType?: "system" | "custom";

  @IsOptional()
  @IsString()
  module?: "anime" | "comic" | "novel" | "game" | "goods";

  @IsOptional()
  @IsString()
  itemId?: string;
}

export class VerifyCleanupPolicyDto {
  @IsOptional()
  @IsBoolean()
  cleanupDanglingReferences?: boolean;
}
