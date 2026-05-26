import { Type } from "class-transformer";
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, Max, Min } from "class-validator";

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
  @IsIn(["recent_updated", "title", "rating_desc"])
  sort?: string;
}
