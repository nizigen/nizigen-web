import { IsIn, IsOptional, IsString } from "class-validator";

export class ComicSourceLoginDto {
  @IsString()
  source!: string;

  @IsIn(["none", "account-password", "webview", "cookies"])
  loginMode!: "none" | "account-password" | "webview" | "cookies";

  @IsOptional()
  @IsString()
  username?: string;

  @IsOptional()
  @IsString()
  secret?: string;

  @IsOptional()
  @IsString()
  baseUrl?: string;
}
