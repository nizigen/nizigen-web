import { Type } from "class-transformer";
import { IsArray, IsIn, IsInt, IsOptional, IsString, Min } from "class-validator";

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
  mediaUrls?: string[];

  @IsOptional()
  boundItem?: {
    module: "anime" | "comic" | "novel" | "game" | "goods";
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
