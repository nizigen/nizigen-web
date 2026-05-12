import { IsOptional, IsString, IsIn } from "class-validator";

export class StartAuthDto {
  @IsString()
  @IsIn(["baidu"])
  providerType!: string;
}

export class PollTokenDto {
  @IsString()
  deviceCode!: string;

  @IsString()
  @IsIn(["baidu"])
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
