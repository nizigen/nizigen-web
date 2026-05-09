import { Injectable } from "@nestjs/common";
import { MineRepository } from "@/modules/mine/repositories/mine.repository";
import { UpdateSettingsSectionDto } from "@/modules/settings/dto/update-settings.dto";

@Injectable()
export class SettingsService {
  constructor(private readonly repo: MineRepository) {}

  async getSettings(ownerUserId: string) {
    const settings = await this.repo.getSettings(ownerUserId);
    if (!settings) {
      return {
        general: {},
        appearance: {},
        notifications: {},
        dataBackup: {},
        discoverSources: {},
        accountSecurity: {},
        cloudStorage: {}
      };
    }

    return {
      general: settings.generalJson,
      appearance: settings.appearanceJson,
      notifications: settings.notificationsJson,
      dataBackup: settings.dataBackupJson,
      discoverSources: settings.discoverSourcesJson,
      accountSecurity: settings.accountSecurityJson,
      cloudStorage: settings.cloudStorageJson
    };
  }

  async patchSection(ownerUserId: string, dto: UpdateSettingsSectionDto) {
    const current = await this.getSettings(ownerUserId);
    const next = {
      ...current,
      [dto.section]: dto.payload
    };

    await this.repo.upsertSettings(ownerUserId, {
      generalJson: next.general as never,
      appearanceJson: next.appearance as never,
      notificationsJson: next.notifications as never,
      dataBackupJson: next.dataBackup as never,
      discoverSourcesJson: next.discoverSources as never,
      accountSecurityJson: next.accountSecurity as never,
      cloudStorageJson: next.cloudStorage as never
    });

    return next;
  }
}
