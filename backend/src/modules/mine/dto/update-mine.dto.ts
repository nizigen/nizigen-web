import { IsArray, IsBoolean, IsObject, IsOptional, IsString } from "class-validator";

export class UpdateMineProfileDto {
  @IsOptional()
  @IsString()
  displayName?: string;

  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @IsOptional()
  @IsString()
  headline?: string;

  @IsOptional()
  @IsString()
  bio?: string;

  @IsOptional()
  @IsArray()
  identityTags?: string[];
}

export class UpdateMineSharePolicyDto {
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsArray()
  publicSections?: string[];

  @IsOptional()
  @IsString()
  shareId?: string;
}

export class UpdateMineFavoritesDto {
  @IsOptional()
  @IsObject()
  favorites?: Record<string, unknown>;
}

export class UpdateMineScopeDto {
  @IsOptional()
  @IsObject()
  scope?: Record<string, unknown>;
}

export class UpdateMineShowcaseDto {
  @IsOptional()
  @IsObject()
  showcase?: Record<string, unknown>;
}
