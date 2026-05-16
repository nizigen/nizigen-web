import { IsEnum, IsNotEmpty, IsObject, IsString } from "class-validator";
import { ModuleType } from "@prisma/client";

export class DiscoverImportDto {
  @IsEnum(ModuleType, { message: "INVALID_MODULE" })
  module!: ModuleType;

  @IsString()
  @IsNotEmpty()
  source!: string;

  @IsString()
  @IsNotEmpty()
  sourceItemId!: string;

  @IsObject()
  payload!: {
    title: string;
    subtitle?: string;
    coverUrl?: string;
    tags?: string[];
    summary?: string;
    meta?: Record<string, unknown>;
  };
}
