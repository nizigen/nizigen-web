import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { getDiscoverVm } from "@/modules/discover/services/discover-service";
import { ANIME_SOURCE_CATALOG } from "@/modules/discover/core/anime-source-catalog";
import { COMIC_SOURCE_CATALOG } from "@/modules/discover/core/comic-source-catalog";
import { NOVEL_SOURCE_CATALOG } from "@/modules/discover/core/novel-source-catalog";
import { buildDiscoverSourceGroups } from "@/modules/discover/core/source-groups";
import { resolveAlbumUploadProvider } from "@/modules/album/policy/storage-lane-policy";
import { getFeatureBadges, getSourceLoginFieldsForSettingsCard } from "@/components/settings/SectionControls";
import {
  formatLibraryAlbumFileScope,
  formatLibraryBackupMetadata,
  formatLibraryBackupJsonParseFailure,
  formatLibraryImportScope,
  formatLibraryBackupRemoteAccessFailure,
  formatLibraryBackupValidationFailure,
  formatLibraryRestoreResult,
  isLibraryBackupOlderThan,
  summarizeLibraryBackupPayload
} from "@/modules/settings/backup/library-backup-summary";
import { getBrowserLocalSummary } from "@/modules/settings/backup/browser-local-summary";
import {
  formatLibraryBackupOperationLabel,
  getLibraryRestoreDrillPanel,
  getLibraryBackupStatusCopy,
  getLibraryBackupStatusPanels,
  getLibraryMigrationReadiness,
  normalizeLibraryBackupAttemptStatusInput,
  normalizeLibraryBackupOperationStatusInput
} from "@/modules/settings/backup/library-backup-status";
import { getReportNotificationCadence } from "@/modules/settings/services/report-notification-cadence";
import { revokeShareById } from "@/modules/share/revoke/revoke-service";
import {
  buildPublicCircleShareAppEditMaterials,
  buildPublicCircleShareCopyVariants,
  buildPublicCircleShareExpiryStatus,
  getPublicShareProjection,
  resetPublicShareStateForTests,
  toPublicCircleShareRaw
} from "@/modules/share/services/share-service";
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
import { buildMinePublicReadiness, buildMinePublicTasteSummary, getMinePublicSectionLabels, getMineVm } from "@/modules/mine/services/mine-service";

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
    expect(comicSettings.enabled["kavita"]).toBe(false);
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
    expect(vm.availableSources).toContain("kavita");
    expect(vm.availableSources).toEqual(COMIC_SOURCE_CATALOG.map((source) => source.source));
  });

  it("discover source groups preserve every source while lowering advanced-source noise", () => {
    const settings = getDiscoverSourceSettings();
    const groups = buildDiscoverSourceGroups("comic", COMIC_SOURCE_CATALOG.map((source) => source.source), settings);
    const groupedSources = groups.flatMap((group) => group.sources);

    expect(groupedSources).toHaveLength(COMIC_SOURCE_CATALOG.length);
    expect(groupedSources).toEqual(expect.arrayContaining(COMIC_SOURCE_CATALOG.map((source) => source.source)));
    expect(groups.find((group) => group.key === "recommended")?.sources).toContain("all");
    expect(groups.find((group) => group.key === "recommended")?.sources).toContain("mangadex");
    expect(groups.find((group) => group.key === "recommended")?.sources).toContain("copy-manga");
    expect(groups.find((group) => group.key === "advanced")?.sources).not.toContain("copy-manga");
    expect(groups.find((group) => group.key === "advanced")?.sources).toContain("kavita");
  });

  it("logged-in discover source group is deduped from advanced sources", () => {
    const settings = getDiscoverSourceSettings();
    const loggedInSettings = {
      ...settings,
      comic: {
        ...settings.comic,
        accounts: {
          ...settings.comic.accounts,
          komiic: {
            loginMode: "account-password" as const,
            secretSet: true,
            status: "logged-in" as const
          }
        }
      }
    };
    const groups = buildDiscoverSourceGroups("comic", COMIC_SOURCE_CATALOG.map((source) => source.source), loggedInSettings);

    expect(groups.find((group) => group.key === "logged-in")?.sources).toContain("komiic");
    expect(groups.find((group) => group.key === "advanced")?.sources).not.toContain("komiic");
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

  it("settings source badges expose remote favorite folder capability in user language", () => {
    const jm = COMIC_SOURCE_CATALOG.find((source) => source.source === "jm");
    const ehentai = COMIC_SOURCE_CATALOG.find((source) => source.source === "ehentai");
    const mangadex = COMIC_SOURCE_CATALOG.find((source) => source.source === "mangadex");

    expect(getFeatureBadges(mangadex)).toContain("图片");
    expect(getFeatureBadges(jm)).toContain("远端目录");
    expect(getFeatureBadges(ehentai)).not.toContain("远端目录");
    expect(getFeatureBadges(ehentai)).not.toContain("评分");
    expect(getFeatureBadges(ehentai)).not.toContain("归档下载");
    expect(getFeatureBadges(jm)).not.toContain("favoriteFolders");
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
    expect(animeVm.availableSources).toContain("gogoanime");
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

  it("library backup preflight summarizes restorable data and album records", () => {
    const summary = summarizeLibraryBackupPayload({
      schemaVersion: 1,
      exportedAt: "2026-05-31T00:00:00.000Z",
      data: {
        items: [{ id: "item-1" }, { id: "item-2" }],
        progressRecords: [{ id: "progress-1" }],
        ratings: [{ id: "rating-1" }],
        moments: [{ id: "moment-1" }],
        albumAssets: [
          { id: "asset-1", storageKey: "uploads/a.png" },
          { id: "asset-2", localFileDeletedAt: "2026-06-01T00:00:00.000Z" }
        ],
        albumFolders: [{ id: "folder-1" }],
        albumReferences: [{ id: "ref-1" }]
      }
    });

    expect(summary.valid).toBe(true);
    expect(summary.itemCount).toBe(2);
    expect(summary.albumAssetCount).toBe(2);
    expect(summary.albumAssetStorageKeyCount).toBe(1);
    expect(summary.albumAssetLocalFileDeletedCount).toBe(1);
    expect(formatLibraryImportScope(summary)).toContain("将作为相册记录写回");
    expect(formatLibraryAlbumFileScope(summary)).toBe(
      "备份文件不内嵌图片原文件；1/2 个图片记录有可追踪文件位置，1 个缺少可追踪文件位置，1 个标记本地文件已删除。"
    );
    expect(
      formatLibraryRestoreResult(summary, {
        itemCount: 2,
        progressCount: 1,
        ratingCount: 1,
        momentCount: 1,
        albumAssetCount: 1,
        albumFolderCount: 1,
        albumReferenceCount: 1
      })
    ).toBe(
      "已写回 2 个条目，1 条进度，1 条评分，1 条感想；已写回相册记录：1 个图片资产记录，1 个相册，1 条相册引用；图片文件是否可打开取决于原图片位置或云端文件是否仍可访问"
    );
    expect(
      formatLibraryRestoreResult(summary, {
        itemCount: 1,
        progressCount: 0,
        ratingCount: 1,
        momentCount: 0,
        skippedItemCount: 1,
        skippedProgressCount: 1,
        skippedRatingCount: 0,
        skippedMomentCount: 1,
        albumAssetCount: 1,
        albumFolderCount: 0,
        albumReferenceCount: 0,
        skippedAlbumAssetCount: 0,
        skippedAlbumFolderCount: 1,
        skippedAlbumReferenceCount: 1
      })
    ).toBe(
      "已写回 1 个条目，0 条进度，1 条评分，0 条感想；已写回相册记录：1 个图片资产记录，0 个相册，0 条相册引用，已保护跳过 1 个相册，1 条相册引用；已保护跳过较新的现有数据：1 个条目，1 条进度，1 条感想；图片文件是否可打开取决于原图片位置或云端文件是否仍可访问"
    );
    expect(formatLibraryBackupMetadata(summary)).toBe("备份版本 1，导出时间 2026-05-31T00:00:00.000Z");
    expect(formatLibraryBackupJsonParseFailure("Google Drive 中的内容库备份文件")).toBe(
      "Google Drive 中的内容库备份文件不是有效备份文件，无法恢复"
    );
    expect(formatLibraryBackupRemoteAccessFailure("GOOGLE_DRIVE_BACKUP_NOT_FOUND", "Google Drive 中的内容库备份文件")).toBe(
      "Google Drive 中的内容库备份文件没有找到"
    );
    expect(formatLibraryBackupRemoteAccessFailure("PROVIDER_ACCOUNT_NOT_FOUND", "Baidu Netdisk 中的内容库备份文件")).toBe(
      "Baidu Netdisk 中的内容库备份文件暂时无法访问：网盘还没有绑定，或授权已经失效，请先重新连接后再恢复"
    );
    expect(formatLibraryBackupRemoteAccessFailure("WEBDAV_DOWNLOAD_FAILED:403", "WebDAV 中的内容库备份文件")).toBe(
      "WebDAV 中的内容库备份文件没有读取权限，请检查授权范围、账号权限或 WebDAV 路径权限"
    );
    expect(formatLibraryBackupRemoteAccessFailure("SOMETHING_ELSE", "WebDAV 中的内容库备份文件")).toBeNull();
    expect(formatLibraryBackupValidationFailure(summarizeLibraryBackupPayload({ schemaVersion: 2, data: {} }))).toBe(
      "内容库备份文件版本不支持：备份版本 2"
    );
    expect(formatLibraryBackupValidationFailure(summarizeLibraryBackupPayload({ schemaVersion: 1 }))).toBe(
      "内容库备份文件不完整：缺少可恢复内容"
    );
    expect(isLibraryBackupOlderThan(summary, "2026-06-01T00:00:00.000Z")).toBe(true);
    expect(isLibraryBackupOlderThan(summary, "2026-05-30T00:00:00.000Z")).toBe(false);
    expect(formatLibraryBackupOperationLabel("cloud_pull")).toBe("网盘恢复");
    expect(formatLibraryBackupOperationLabel("unknown")).toBe("内容库备份");
    expect(
      getBrowserLocalSummary({
        "detail:offline-snapshots": [
          {
            id: "anime-1",
            module: "anime",
            title: "  First Anime  ",
            progressSummary: "  6/12 episode  ",
            updatedAt: "2026-06-01T05:00:00.000Z"
          }
        ],
        "detail:recent-visits": [{ id: "anime-1" }, { id: "comic-1" }],
        "detail:moment-draft:anime:anime-1": { contentText: "draft" },
        "settings.discover.sources": {}
      })
    ).toMatchObject({
      managedKeyCount: 4,
      detailSnapshotCount: 1,
      recentVisitCount: 2,
      momentDraftCount: 1,
      detailSnapshotPreviews: [
        {
          key: "anime:anime-1",
          module: "anime",
          title: "First Anime",
          progressSummary: "6/12 episode",
          updatedAt: "2026-06-01T05:00:00.000Z"
        }
      ],
      summaryText: "当前浏览器已保存：详情快照 1 条，最近访问 2 条，感想草稿 1 条。"
    });
    expect(getBrowserLocalSummary({}).summaryText).toBe("当前浏览器还没有保存可展示的临时状态。");
    expect(getLibraryBackupStatusCopy("completed")).toEqual({
      title: "最近一次已完成操作",
      note: "只记录已经完成的内容库导出、导入、同步或恢复。"
    });
    expect(getLibraryBackupStatusCopy("failed-attempt")).toEqual({
      title: "最近一次未完成恢复尝试",
      note: "这条提示不影响上方的最近成功记录。"
    });
  });

  it("library backup status panels keep success and failed-attempt trust signals separate", () => {
    const longTarget = "WebDAV:nizigen/backups/2026/06/01/library-backup-with-a-very-long-path-that-must-remain-readable.json";
    const dataBackup = {
      lastLibraryBackupOperation: {
        kind: "cloud_push",
        target: "Baidu Netdisk:/apps/nizigen/library-backup.json",
        completedAt: "2026-06-01T01:00:00.000Z",
        message: "内容库备份包含 2 个条目，1 条进度"
      },
      lastLibraryBackupAttempt: {
        kind: "webdav_pull",
        target: longTarget,
        completedAt: "2026-06-01T02:00:00.000Z",
        message: "WebDAV 中的内容库备份文件没有读取权限，请检查授权范围、账号权限或 WebDAV 路径权限"
      }
    };
    const panels = getLibraryBackupStatusPanels(dataBackup);

    expect(panels.completed).toMatchObject({
      kind: "completed",
      title: "最近一次已完成操作",
      note: "只记录已经完成的内容库导出、导入、同步或恢复。",
      operationLabel: "网盘同步",
      target: "Baidu Netdisk:/apps/nizigen/library-backup.json"
    });
    expect(panels.failedAttempt).toMatchObject({
      kind: "failed-attempt",
      title: "最近一次未完成恢复尝试",
      note: "这条提示不影响上方的最近成功记录。",
      operationLabel: "WebDAV 恢复",
      target: longTarget
    });

    expect(getLibraryBackupStatusPanels(dataBackup, { hideFailedAttempt: true }).failedAttempt).toBeNull();
  });

  it("library restore drill panel distinguishes backup-only and verified restore states", () => {
    expect(getLibraryRestoreDrillPanel({})).toMatchObject({
      state: "not-run",
      title: "还没有恢复演练记录",
      badge: "未演练"
    });
    expect(
      getLibraryRestoreDrillPanel({
        lastLibraryBackupOperation: {
          kind: "cloud_push",
          target: "Google Drive:/apps/nizigen/library-backup.json",
          completedAt: "2026-06-01T01:00:00.000Z",
          message: "内容库备份包含 2 个条目"
        }
      })
    ).toMatchObject({
      state: "not-run",
      badge: "网盘同步",
      message: "最近完成的是网盘同步，说明备份已生成；还没有看到一次成功恢复演练。"
    });
    expect(
      getLibraryRestoreDrillPanel({
        lastLibraryBackupOperation: {
          kind: "cloud_pull",
          target: "Google Drive:/apps/nizigen/library-backup.json",
          completedAt: "2026-06-01T02:00:00.000Z",
          message: "已写回 2 个条目"
        }
      })
    ).toMatchObject({
      state: "verified",
      title: "最近恢复演练已完成",
      badge: "网盘恢复",
      target: "Google Drive:/apps/nizigen/library-backup.json"
    });
    expect(
      getLibraryRestoreDrillPanel({
        lastLibraryBackupOperation: {
          kind: "cloud_pull",
          target: "Google Drive:/apps/nizigen/library-backup.json",
          completedAt: "2026-06-01T02:00:00.000Z",
          message: "已写回 2 个条目"
        },
        lastLibraryBackupAttempt: {
          kind: "webdav_pull",
          target: "WebDAV:nizigen/library-backup.json",
          completedAt: "2026-06-01T03:00:00.000Z",
          message: "WebDAV 中的内容库备份文件没有读取权限"
        }
      })
    ).toMatchObject({
      state: "attention",
      title: "恢复演练需要关注",
      badge: "WebDAV 恢复",
      message: "WebDAV 中的内容库备份文件没有读取权限"
    });
  });

  it("library migration readiness summarizes backup, drill, and browser-local gaps", () => {
    expect(getLibraryMigrationReadiness({}, 2)).toMatchObject({
      title: "迁移前检查",
      summary: "已完成 0/3 项迁移准备",
      readyCount: 0,
      totalCount: 3
    });

    const readiness = getLibraryMigrationReadiness(
      {
        lastLibraryBackupOperation: {
          kind: "cloud_pull",
          target: "Google Drive:/apps/nizigen/library-backup.json",
          completedAt: "2026-06-01T02:00:00.000Z",
          message: "已写回 2 个条目"
        }
      },
      0
    );

    expect(readiness.summary).toBe("已完成 3/3 项迁移准备");
    expect(readiness.items.map((item) => item.label)).toEqual(["内容库迁移包", "恢复演练", "浏览器临时状态"]);
    expect(readiness.items.every((item) => item.ready)).toBe(true);
  });

  it("report notification cadence keeps monthly and annual reports out of the dashboard", () => {
    const cadence = getReportNotificationCadence();

    expect(cadence.map((item) => item.label)).toEqual(["月度记录", "年度记录"]);
    expect(cadence.map((item) => item.trigger)).toEqual(["每月 1 日", "每年 1 月 1 日"]);
    expect(cadence.map((item) => item.boundary).join(" ")).toContain("不在 Dashboard 常驻展示");
  });

  it("library backup status recording input is trimmed, bounded, and kind-scoped", () => {
    const longTarget = `  ${"target/".repeat(40)}  `;
    const longMessage = `  ${"restore-result-".repeat(60)}  `;
    const normalizedOperation = normalizeLibraryBackupOperationStatusInput({
      kind: "cloud_pull",
      target: longTarget,
      message: longMessage
    });
    const normalizedAttempt = normalizeLibraryBackupAttemptStatusInput({
      kind: "webdav_pull",
      target: longTarget,
      message: longMessage
    });

    expect(normalizedOperation).toMatchObject({
      kind: "cloud_pull",
      target: "target/".repeat(40).slice(0, 180),
      message: "restore-result-".repeat(60).slice(0, 500)
    });
    expect(normalizedOperation?.target).toHaveLength(180);
    expect(normalizedOperation?.message).toHaveLength(500);
    expect(normalizedAttempt?.kind).toBe("webdav_pull");
    expect(normalizeLibraryBackupOperationStatusInput({ kind: "webdav_delete", target: "x", message: "y" })).toBeNull();
    expect(normalizeLibraryBackupAttemptStatusInput({ kind: "cloud_push", target: "x", message: "y" })).toBeNull();
    expect(normalizeLibraryBackupOperationStatusInput({ kind: "cloud_pull", target: " ", message: "y" })).toBeNull();
    expect(normalizeLibraryBackupOperationStatusInput({ kind: "cloud_pull", target: "x", message: "" })).toBeNull();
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

  it("public Circle share raw projection keeps only share-safe fields", () => {
    const projection = getPublicShareProjection("share-11111111-1111-4111-8111-111111111199");
    expect(projection).not.toBeNull();

    const rawText = JSON.stringify(toPublicCircleShareRaw(projection!));

    expect(rawText).toContain("nizigen.publicCircleShare.v1");
    expect(rawText).toContain("contentText");
    expect(rawText).not.toContain("shareId");
    expect(rawText).not.toContain("ownerUserId");
    expect(rawText).not.toContain("createdByUserId");
    expect(rawText).not.toContain("updatedByUserId");
    expect(rawText).not.toContain("postId");
    expect(rawText).not.toContain("itemId");
    expect(rawText).not.toContain("deletedAt");
  });

  it("public Circle share expiry status is visible without exposing private fields", () => {
    const projection = getPublicShareProjection("share-11111111-1111-4111-8111-111111111199");
    expect(projection).not.toBeNull();

    const status = buildPublicCircleShareExpiryStatus(projection!);
    const rawText = JSON.stringify(toPublicCircleShareRaw(projection!));

    expect(status).toMatchObject({
      label: "有效期至",
      detail: "2099-12-31T23:59:59.000Z"
    });
    expect(rawText).toContain("expiresAt");
    expect(rawText).not.toContain("revokedAt");
    expect(rawText).not.toContain("ownerUserId");
  });

  it("public Circle share expiry fallback stays explicit for legacy projections", () => {
    const status = buildPublicCircleShareExpiryStatus({
      shareId: "legacy-share",
      generatedAt: "2026-06-01T00:00:00.000Z",
      contentText: "legacy share",
      media: [],
      tags: [],
      createdAt: "2026-06-01T00:00:00.000Z"
    });

    expect(status).toEqual({
      label: "有效期未返回",
      detail: "当前公开投影没有返回过期时间；建议重新生成带有效期的公开链接。"
    });
  });

  it("public Circle share copy variants use only public share fields", () => {
    const projection = getPublicShareProjection("share-11111111-1111-4111-8111-111111111199");
    expect(projection).not.toBeNull();

    const variants = buildPublicCircleShareCopyVariants(projection!);
    const copyText = variants.map((variant) => variant.text).join("\n");

    expect(variants.map((variant) => variant.label)).toEqual(["短句文案", "长文文案"]);
    expect(copyText).toContain(projection!.contentText.slice(0, 8));
    expect(copyText).toContain(projection!.boundItem?.itemTitleSnapshot);
    expect(copyText).not.toContain("ownerUserId");
    expect(copyText).not.toContain("postId");
    expect(copyText).not.toContain("itemId");
  });

  it("public Circle share app edit materials stay browser-native and public-field only", () => {
    const projection = getPublicShareProjection("share-11111111-1111-4111-8111-111111111199");
    expect(projection).not.toBeNull();

    const materials = buildPublicCircleShareAppEditMaterials(projection!);
    const text = materials.map((material) => `${material.note}\n${material.text}`).join("\n");

    expect(materials.map((material) => material.label)).toEqual(["微信 / QQ", "抖音 / 小红书"]);
    expect(text).toContain("目标 App");
    expect(text).toContain(projection!.contentText.slice(0, 8));
    expect(text).toContain(projection!.boundItem?.itemTitleSnapshot);
    expect(text).not.toContain("ownerUserId");
    expect(text).not.toContain("postId");
    expect(text).not.toContain("itemId");
    expect(text).not.toContain("shareId");
  });

  it("Mine public identity section labels match the share policy projection", () => {
    expect(getMinePublicSectionLabels(["hero", "persona", "external", "favorites", "scope"])).toEqual([
      "身份资料",
      "身份标签",
      "测试结果橱窗",
      "偏好信息",
      "内容范围"
    ]);
  });

  it("Mine public identity readiness uses only public profile fields", () => {
    const readiness = buildMinePublicReadiness(getMineVm());

    expect(readiness).toMatchObject({
      title: "公开资料完整度",
      summary: "已通过 6/6 项分享前检查",
      completedCount: 6,
      totalCount: 6
    });
    expect(readiness.checks.map((check) => check.label)).toEqual([
      "公开页状态",
      "身份资料",
      "身份标签",
      "测试结果橱窗",
      "偏好信息",
      "内容范围"
    ]);
    expect(readiness.checks.map((check) => check.detail).join(" ")).not.toContain("shareId");
  });

  it("Mine public taste summary is derived from public sections", () => {
    const summary = buildMinePublicTasteSummary(getMineVm());

    expect(summary.title).toBe("公开口味摘要素材");
    expect(summary.summary).toContain("动画");
    expect(summary.evidence).toEqual([
      "身份标签：结果党 / 截图控 / 角色厨",
      "范围标签：剧情党 / 角色党 / 收藏向",
      "角色：空银子 / 雷姆",
      "作品：Fate / 鬼灭之刃"
    ]);
    expect(`${summary.summary} ${summary.evidence.join(" ")}`).not.toContain("mine-demo-share");
  });
});
