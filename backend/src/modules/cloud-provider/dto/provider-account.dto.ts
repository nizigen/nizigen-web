import { IsIn, IsOptional, IsString, IsUrl } from "class-validator";

export class StartAuthDto {
  @IsString()
  @IsIn(["baidu", "google-drive"])
  providerType!: string;
}

export class PollTokenDto {
  @IsString()
  deviceCode!: string;

  @IsString()
  @IsIn(["baidu", "google-drive"])
  providerType!: string;
}

export class UpdateProviderLabelDto {
  @IsOptional()
  @IsString()
  label?: string;
}

export class ListFilesDto {
  @IsOptional()
  @IsString()
  dir?: string;

  @IsOptional()
  @IsString()
  page?: string;
}

export class UploadTextDto {
  @IsString()
  path!: string;

  @IsString()
  content!: string;
}

export class DownloadTextDto {
  @IsString()
  path!: string;
}

export class WebDavSyncDto {
  @IsUrl({ require_tld: false })
  endpoint!: string;

  @IsString()
  username!: string;

  @IsString()
  password!: string;

  @IsString()
  path!: string;

  @IsOptional()
  @IsString()
  content?: string;
}
