import { Injectable } from "@nestjs/common";
import { randomUUID } from "crypto";
import { MineRepository } from "@/modules/mine/repositories/mine.repository";
import {
  UpdateMineFavoritesDto,
  UpdateMineProfileDto,
  UpdateMineScopeDto,
  UpdateMineSharePolicyDto
} from "@/modules/mine/dto/update-mine.dto";

export function mergeMineShowcase(general: Record<string, unknown>, patch?: Record<string, unknown>) {
  const currentShowcase =
    general.showcase && typeof general.showcase === "object" && !Array.isArray(general.showcase)
      ? (general.showcase as Record<string, unknown>)
      : {};

  return {
    ...currentShowcase,
    ...(patch ?? {})
  };
}

@Injectable()
export class MineService {
  constructor(private readonly repo: MineRepository) {}

  async getProfile(ownerUserId: string) {
    const profile = await this.repo.getProfile(ownerUserId);
    const settings = await this.repo.getSettings(ownerUserId);

    return {
      profile: profile
        ? {
            displayName: profile.displayName,
            avatarUrl: profile.avatarUrl,
            headline: profile.headline,
            bio: profile.bio,
            identityTags: profile.identityTags
          }
        : null,
      sharePolicy: settings?.generalJson ?? {
        enabled: false,
        publicSections: [],
        shareId: null
      },
      favorites: settings?.appearanceJson ?? {},
      scope: settings?.notificationsJson ?? {},
      showcase: ((settings?.generalJson as Record<string, unknown> | null)?.showcase as Record<string, unknown> | undefined) ?? {}
    };
  }

  async patchProfile(ownerUserId: string, dto: UpdateMineProfileDto) {
    const current = await this.repo.getProfile(ownerUserId);
    const next = await this.repo.upsertProfile(ownerUserId, {
      displayName: dto.displayName ?? current?.displayName ?? "未命名用户",
      avatarUrl: dto.avatarUrl ?? current?.avatarUrl ?? null,
      headline: dto.headline ?? current?.headline ?? "ACGN User",
      bio: dto.bio ?? current?.bio ?? "",
      identityTags: (dto.identityTags ?? (current?.identityTags as string[] | null) ?? []) as never
    });

    return {
      displayName: next.displayName,
      avatarUrl: next.avatarUrl,
      headline: next.headline,
      bio: next.bio,
      identityTags: next.identityTags
    };
  }

  async patchSharePolicy(ownerUserId: string, dto: UpdateMineSharePolicyDto) {
    const settings = await this.repo.getSettings(ownerUserId);
    const general = (settings?.generalJson as Record<string, unknown> | null) ?? {};
    const merged = {
      ...general,
      enabled: dto.enabled ?? general.enabled ?? false,
      publicSections: dto.publicSections ?? general.publicSections ?? [],
      shareId: dto.shareId ?? general.shareId ?? null,
      shareToken: dto.enabled === false ? null : ((general.shareToken as string | undefined) ?? randomUUID()),
      shareUpdatedAt: new Date().toISOString()
    };

    await this.repo.upsertSettings(ownerUserId, {
      generalJson: merged as never,
      appearanceJson: settings?.appearanceJson ?? {},
      notificationsJson: settings?.notificationsJson ?? {},
      dataBackupJson: settings?.dataBackupJson ?? {},
      discoverSourcesJson: settings?.discoverSourcesJson ?? {},
      accountSecurityJson: settings?.accountSecurityJson ?? {},
      cloudStorageJson: settings?.cloudStorageJson ?? {}
    });

    return merged;
  }

  async getPublicPreview(ownerUserId: string) {
    const mine = await this.getProfile(ownerUserId);
    const policy = (mine.sharePolicy ?? {}) as { enabled?: boolean; publicSections?: string[] };
    const sections = new Set(Array.isArray(policy.publicSections) ? policy.publicSections : []);
    if (!policy.enabled) {
      return { enabled: false, sections: [] as string[], payload: {} };
    }

    const payload: Record<string, unknown> = {};
    if (sections.has("profile")) {
      payload.profile = mine.profile;
    }
    if (sections.has("favorites")) {
      payload.favorites = mine.favorites;
    }
    if (sections.has("scope")) {
      payload.scope = mine.scope;
    }

    return { enabled: true, sections: [...sections], payload };
  }

  async patchFavorites(ownerUserId: string, dto: UpdateMineFavoritesDto) {
    const settings = await this.repo.getSettings(ownerUserId);
    const favorites = dto.favorites ?? {};

    await this.repo.upsertSettings(ownerUserId, {
      generalJson: settings?.generalJson ?? {},
      appearanceJson: favorites as never,
      notificationsJson: settings?.notificationsJson ?? {},
      dataBackupJson: settings?.dataBackupJson ?? {},
      discoverSourcesJson: settings?.discoverSourcesJson ?? {},
      accountSecurityJson: settings?.accountSecurityJson ?? {},
      cloudStorageJson: settings?.cloudStorageJson ?? {}
    });

    return favorites;
  }

  async patchScope(ownerUserId: string, dto: UpdateMineScopeDto) {
    const settings = await this.repo.getSettings(ownerUserId);
    const scope = dto.scope ?? {};

    await this.repo.upsertSettings(ownerUserId, {
      generalJson: settings?.generalJson ?? {},
      appearanceJson: settings?.appearanceJson ?? {},
      notificationsJson: scope as never,
      dataBackupJson: settings?.dataBackupJson ?? {},
      discoverSourcesJson: settings?.discoverSourcesJson ?? {},
      accountSecurityJson: settings?.accountSecurityJson ?? {},
      cloudStorageJson: settings?.cloudStorageJson ?? {}
    });

    return scope;
  }

  async patchShowcase(ownerUserId: string, dto: { showcase?: Record<string, unknown> }) {
    const settings = await this.repo.getSettings(ownerUserId);
    const general = (settings?.generalJson as Record<string, unknown> | null) ?? {};
    const merged = {
      ...general,
      showcase: mergeMineShowcase(general, dto.showcase)
    };

    await this.repo.upsertSettings(ownerUserId, {
      generalJson: merged as never,
      appearanceJson: settings?.appearanceJson ?? {},
      notificationsJson: settings?.notificationsJson ?? {},
      dataBackupJson: settings?.dataBackupJson ?? {},
      discoverSourcesJson: settings?.discoverSourcesJson ?? {},
      accountSecurityJson: settings?.accountSecurityJson ?? {},
      cloudStorageJson: settings?.cloudStorageJson ?? {}
    });

    return merged.showcase;
  }
}
