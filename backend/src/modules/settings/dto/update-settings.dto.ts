import { IsIn, IsObject } from "class-validator";

export class UpdateSettingsSectionDto {
  @IsIn([
    "general",
    "appearance",
    "notifications",
    "dataBackup",
    "discoverSources",
    "accountSecurity",
    "cloudStorage"
  ])
  section!:
    | "general"
    | "appearance"
    | "notifications"
    | "dataBackup"
    | "discoverSources"
    | "accountSecurity"
    | "cloudStorage";

  @IsObject()
  payload!: Record<string, unknown>;
}
