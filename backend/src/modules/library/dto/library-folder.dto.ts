import { Type } from "class-transformer";
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, Max, Min, ValidateNested } from "class-validator";

export class CreateLibraryFolderDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsUUID()
  parentId?: string;
}

export class MoveLibraryItemsDto {
  @IsArray()
  @ArrayMaxSize(100)
  @IsUUID(undefined, { each: true })
  itemIds!: string[];

  @IsString()
  @IsNotEmpty()
  folderId!: string;
}

export class RefreshLibraryItemsSourceDto {
  @IsArray()
  @ArrayMaxSize(100)
  @IsUUID(undefined, { each: true })
  itemIds!: string[];
}

export class ReorderLibraryFolderItemsDto {
  @IsArray()
  @ArrayMaxSize(100)
  @IsUUID(undefined, { each: true })
  itemIds!: string[];
}

export class LibraryFolderSourceSyncSummaryDto {
  @Type(() => Number)
  @Min(0)
  @Max(30000)
  createdCount!: number;

  @Type(() => Number)
  @Min(0)
  @Max(30000)
  existingCount!: number;

  @Type(() => Number)
  @Min(0)
  @Max(30000)
  failedCount!: number;

  @Type(() => Number)
  @Min(0)
  @Max(30000)
  progressSyncedCount!: number;

  @Type(() => Number)
  @Min(0)
  @Max(30000)
  itemCount!: number;
}

export class BindLibraryFolderSourceSyncDto {
  @IsString()
  @IsNotEmpty()
  source!: string;

  @IsString()
  @IsNotEmpty()
  sourceFolderId!: string;

  @IsOptional()
  @IsString()
  sourceFolderName?: string;

  @Type(() => Number)
  @Min(1)
  @Max(20)
  pageLimit!: number;

  @IsOptional()
  @IsString()
  lastSyncedAt?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => LibraryFolderSourceSyncSummaryDto)
  lastSyncSummary?: LibraryFolderSourceSyncSummaryDto;
}

export class DeleteLibraryFolderDto {
  @IsOptional()
  @IsBoolean()
  cleanupReferences?: boolean;
}

export class LibraryFolderItemsQueryDto {
  @Type(() => Number)
  @IsOptional()
  @Min(1)
  page?: number;

  @Type(() => Number)
  @IsOptional()
  @Min(1)
  @Max(100)
  pageSize?: number;

  @IsOptional()
  @IsIn(["recent_updated", "oldest_updated", "manual", "title", "rating_desc"])
  sort?: string;
}
