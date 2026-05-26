import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { getDiscoverVm } from "@/modules/discover/services/discover-service";
import { ANIME_SOURCE_CATALOG } from "@/modules/discover/core/anime-source-catalog";
import { COMIC_SOURCE_CATALOG } from "@/modules/discover/core/comic-source-catalog";
import { NOVEL_SOURCE_CATALOG } from "@/modules/discover/core/novel-source-catalog";
import { resolveAlbumUploadProvider } from "@/modules/album/policy/storage-lane-policy";
import { getSourceLoginFieldsForSettingsCard } from "@/components/settings/SectionControls";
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
    expect(vmFallback.availableSources[0]).toBe("bangumi");
    expect(vmFallback.availableSources).not.toContain("anilist");
  });

  it("comic source settings include the multi-source comic lane", async () => {
    const comicSettings = getDiscoverSourceSettings().comic;
    expect(comicSettings.priority).toEqual(COMIC_SOURCE_CATALOG.map((source) => source.source));
    expect(getDiscoverPreferredSource("comic")).toBe("all");
    expect(comicSettings.enabled["mangadex"]).toBe(true);
    expect(comicSettings.enabled["comick"]).toBe(true);
    expect(comicSettings.enabled["comic-walker"]).toBe(true);
    expect(comicSettings.enabled["shonen-jump-plus"]).toBe(true);
    expect(comicSettings.enabled["copy-manga"]).toBe(true);
    expect(comicSettings.enabled["kavita"]).toBe(true);
    expect(comicSettings.sourceConfigs?.["mangadex"]?.rawConfig?.key).toBe("manga_dex");
    expect(comicSettings.accounts?.["picacg"]?.loginMode).toBe("none");
    expect(COMIC_SOURCE_CATALOG).toHaveLength(34);

    const vm = await getDiscoverVm("comic");
    expect(vm.source).toBe("all");
    expect(vm.availableSources).toContain("mangadex");
    expect(vm.availableSources).toContain("comick");
    expect(vm.availableSources).toContain("comic-walker");
    expect(vm.availableSources).toContain("shonen-jump-plus");
    expect(vm.availableSources).toContain("copy-manga");
  });

  it("Copy Manga login card follows Venera account/password login shape", () => {
    const copyManga = COMIC_SOURCE_CATALOG.find((source) => source.source === "copy-manga");
    expect(copyManga?.settingsKeys).toContain("base_url");
    expect(getSourceLoginFieldsForSettingsCard("copy-manga", "account-password", [], copyManga?.settingsKeys)).toEqual([
      "username",
      "password"
    ]);
    const baseUrlSources = COMIC_SOURCE_CATALOG.filter((source) => source.settingsKeys?.includes("base_url"));
    expect(baseUrlSources.length).toBeGreaterThan(0);
    for (const source of baseUrlSources) {
      expect(getSourceLoginFieldsForSettingsCard(source.source, "account-password", [], source.settingsKeys)).toEqual([
        "username",
        "password"
      ]);
    }
  });

  it("anime and light novel source settings include imported source catalogs", async () => {
    const settings = getDiscoverSourceSettings();
    expect(settings.anime.priority).toEqual(ANIME_SOURCE_CATALOG.map((source) => source.source));
    expect(settings.anime.priority[0]).toBe("all");
    expect(getDiscoverPreferredSource("anime")).toBe("all");
    expect(settings.novel.priority).toEqual(NOVEL_SOURCE_CATALOG.map((source) => source.source));
    expect(settings.anime.sourceConfigs?.mikan?.rawConfig?.upstream).toBe("animeko");
    expect(settings.anime.sourceConfigs?.hianime?.rawConfig?.upstream).toBe("aniyomi");
    expect(settings.novel.sourceConfigs?.linovelib?.rawConfig?.upstream).toBe("lnreader");
    expect(settings.novel.sourceConfigs?.wenku8?.rawConfig?.upstream).toBe("lnreader");
    expect(settings.novel.accounts?.sfacg?.loginMode).toBe("none");

    const animeVm = await getDiscoverVm("anime", "animepahe");
    const novelVm = await getDiscoverVm("novel", "linovelib");
    expect(animeVm.source).toBe("animepahe");
    expect(animeVm.availableSources).toContain("dmhy");
    expect(animeVm.items).toEqual([]);
    expect(novelVm.source).toBe("linovelib");
    expect(novelVm.availableSources).toContain("wenku8");
    expect(novelVm.items).toEqual([]);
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
    expect(getDiscoverSourceSettings().novel.priority.slice(0, 2)).toEqual(["vndb", "bangumi"]);
    expect(getDiscoverSourceSettings().novel.priority).toContain("linovelib");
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
