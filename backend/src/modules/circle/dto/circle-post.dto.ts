import { IsArray, IsIn, IsOptional, IsString } from "class-validator";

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
