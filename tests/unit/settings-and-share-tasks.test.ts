import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { getDiscoverVm } from "@/modules/discover/services/discover-service";
import { resolveAlbumUploadProvider } from "@/modules/album/policy/storage-lane-policy";
import { revokeShareById } from "@/modules/share/revoke/revoke-service";
import { getPublicShareProjection, resetPublicShareStateForTests } from "@/modules/share/services/share-service";
import {
  clearSettingsCache,
  exportSettingsBackupJson,
  getDiscoverPreferredSource,
  getDiscoverSourceSettings,
  importSettingsBackupJson,
  resolveCloudProviderByLane,
  setCloudNsfwProvider,
  setDiscoverSourceEnabled,
  updateDiscoverSourcePriority
} from "@/modules/settings/services/settings-service";

describe("T4 and T5 unfinished tasks", () => {
  const originalUseBackendMainPath = process.env.USE_BACKEND_MAIN_PATH;

  beforeEach(() => {
    process.env.USE_BACKEND_MAIN_PATH = "false";
    clearSettingsCache();
    setCloudNsfwProvider("nsfw-dedicated");
    resetPublicShareStateForTests();
  });

  afterAll(() => {
    if (originalUseBackendMainPath === undefined) {
      delete process.env.USE_BACKEND_MAIN_PATH;
      return;
    }
    process.env.USE_BACKEND_MAIN_PATH = originalUseBackendMainPath;
  });

  it("T4-04: discover source settings affect subsequent discover queries", async () => {
    updateDiscoverSourcePriority("anime", ["anilist", "bangumi"]);
    expect(getDiscoverPreferredSource("anime")).toBe("anilist");

    const vmPreferred = await getDiscoverVm("anime");
    expect(vmPreferred.source).toBe("anilist");

    setDiscoverSourceEnabled("anime", "anilist", false);
    const vmFallback = await getDiscoverVm("anime", "anilist");
    expect(vmFallback.source).toBe("bangumi");
    expect(vmFallback.availableSources).toEqual(["bangumi"]);
  });

  it("T4-05: backup export/import/clear-cache works with schema check", () => {
    updateDiscoverSourcePriority("novel", ["vndb", "bangumi"]);
    const exported = exportSettingsBackupJson();
    clearSettingsCache();
    const summary = importSettingsBackupJson(exported);

    expect(summary.schemaVersion).toBe(1);
    expect(summary.created).toBe(2);
    expect(summary.updated).toBe(0);
    expect(summary.skipped).toBe(0);
    expect(getDiscoverSourceSettings().novel.priority).toEqual(["vndb", "bangumi"]);
  });

  it("T4-06: nsfw lane never falls back to normal provider", () => {
    setCloudNsfwProvider(undefined);
    expect(resolveCloudProviderByLane("nsfw")).toBeNull();
    expect(() => resolveAlbumUploadProvider("nsfw")).toThrowError("CLOUD_PROVIDER_NOT_CONFIGURED:nsfw");

    setCloudNsfwProvider("nsfw-dedicated");
    expect(resolveCloudProviderByLane("nsfw")).toBe("nsfw-dedicated");
    expect(resolveAlbumUploadProvider("nsfw")).toBe("nsfw-dedicated");
  });

  it("T5-08: revoked share becomes immediately inaccessible", () => {
    expect(getPublicShareProjection("share-11111111-1111-4111-8111-111111111199")).not.toBeNull();
    const revokeResult = revokeShareById("share-11111111-1111-4111-8111-111111111199");
    expect(revokeResult.revoked).toBe(true);
    expect(getPublicShareProjection("share-11111111-1111-4111-8111-111111111199")).toBeNull();
  });
});
