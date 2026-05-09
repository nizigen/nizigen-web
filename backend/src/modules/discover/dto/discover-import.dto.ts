import { IsIn, IsNotEmpty, IsObject, IsString } from "class-validator";

export class DiscoverImportDto {
  @IsString()
  @IsIn(["anime", "comic", "novel", "game", "goods"])
  module!: "anime" | "comic" | "novel" | "game" | "goods";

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
