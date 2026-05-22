import { Type } from "class-transformer";
import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, Min } from "class-validator";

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

  @IsOptional()
  @IsIn(["anime", "comic", "novel", "game", "goods", "circle"])
  module?: "anime" | "comic" | "novel" | "game" | "goods" | "circle";

  @IsOptional()
  @IsUUID()
  itemId?: string;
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
  module?: "anime" | "comic" | "novel" | "game" | "goods" | "circle";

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
  module?: "anime" | "comic" | "novel" | "game" | "goods" | "circle";

  @IsOptional()
  @IsString()
  itemId?: string;
}

export class VerifyCleanupPolicyDto {
  @IsOptional()
  @IsBoolean()
  cleanupDanglingReferences?: boolean;
}

export class AlbumListQueryDto {
  @IsOptional()
  @IsString()
  scope?: "active" | "trash";

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  pageSize?: number;

  @IsOptional()
  @IsString()
  sort?: string;
}

export class AlbumSystemQueryDto {
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  pageSize?: number;

  @IsOptional()
  @IsString()
  sort?: string;
}

export class DeleteAlbumFolderDto {
  @IsOptional()
  @IsBoolean()
  cleanupReferences?: boolean;
}
