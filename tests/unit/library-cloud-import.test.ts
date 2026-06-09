import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn()
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn()
}));

vi.mock("@/modules/discover/api/discover-api", () => ({
  addDiscoverSourceFavorite: vi.fn(),
  createDiscoverSourceFavoriteFolder: vi.fn(),
  deleteDiscoverSourceFavoriteFolder: vi.fn(),
  fetchDiscoverSourceFavorites: vi.fn(),
  fetchDiscoverPreviewItem: vi.fn(),
  importDiscoverItem: vi.fn(),
  removeDiscoverSourceFavorite: vi.fn(),
  resolveDiscoverImportedItem: vi.fn()
}));

vi.mock("@/modules/detail/shared/api/detail-api", () => ({
  fetchDetailVm: vi.fn(),
  patchDetailFavorite: vi.fn(),
  patchDetailProgress: vi.fn(),
  syncDetailChapters: vi.fn()
}));

vi.mock("@/modules/library/api/library-api", () => ({
  bindLibraryFolderSourceSync: vi.fn(),
  createLibraryFolder: vi.fn(),
  deleteLibraryFolder: vi.fn(),
  importLibraryFolderBackup: vi.fn(),
  moveLibraryItemsToFolder: vi.fn(),
  refreshLibraryItemsSource: vi.fn(),
  reorderLibraryFolderItems: vi.fn()
}));

describe("library cloud favorite import actions", () => {
  afterEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("treats duplicate bulk cloud imports as existing local items", async () => {
    const { ApiClientError } = await import("@/lib/api/client");
    const discoverApi = await import("@/modules/discover/api/discover-api");
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const libraryApi = await import("@/modules/library/api/library-api");
    const { submitBulkImportCloudFavoritesAction } = await import("@/app/library/actions");

    vi.mocked(discoverApi.fetchDiscoverPreviewItem).mockResolvedValue(null);
    vi.mocked(discoverApi.importDiscoverItem).mockRejectedValue(new ApiClientError(409, "P2002", "P2002"));
    vi.mocked(discoverApi.resolveDiscoverImportedItem).mockResolvedValue({ importedItemId: "local-comic-id" });
    vi.mocked(detailApi.syncDetailChapters).mockRejectedValue(new Error("source unavailable"));
    vi.mocked(libraryApi.moveLibraryItemsToFolder).mockResolvedValue({ moved: 1 });

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set("folderId", "folder-a");
    formData.set(
      "items",
      JSON.stringify([
        {
          source: "copy-manga",
          sourceItemId: "copy-1",
          title: "Duplicate Comic"
        }
      ])
    );

    await expect(submitBulkImportCloudFavoritesAction({ ok: true, message: "" }, formData)).resolves.toEqual({
      ok: true,
      message: "已导入 1 项到本地记录"
    });

    expect(discoverApi.resolveDiscoverImportedItem).toHaveBeenCalledWith({
      module: "comic",
      source: "copy-manga",
      sourceItemId: "copy-1"
    });
    expect(detailApi.patchDetailFavorite).toHaveBeenCalledWith("comic", "local-comic-id", true);
    expect(libraryApi.moveLibraryItemsToFolder).toHaveBeenCalledWith("comic", "folder-a", ["local-comic-id"]);
  });

  it("adds selected local library items to a folder without presenting it as a move", async () => {
    const libraryApi = await import("@/modules/library/api/library-api");
    const { submitMoveLibraryItemsAction } = await import("@/app/library/actions");

    vi.mocked(libraryApi.moveLibraryItemsToFolder).mockResolvedValue({ moved: 2 });

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set("folderId", "folder-a");
    formData.set("ids", JSON.stringify(["item-1", "item-2"]));

    await expect(submitMoveLibraryItemsAction({ ok: true, message: "" }, formData)).resolves.toEqual({
      ok: true,
      message: "已加入 2 项到目录"
    });
    expect(libraryApi.moveLibraryItemsToFolder).toHaveBeenCalledWith("comic", "folder-a", ["item-1", "item-2"]);
  });

  it("batch refreshes selected favorites source info while keeping reading progress", async () => {
    const libraryApi = await import("@/modules/library/api/library-api");
    const { submitRefreshLibraryItemsSourceAction } = await import("@/app/library/actions");

    vi.mocked(libraryApi.refreshLibraryItemsSource).mockResolvedValue({
      requestedCount: 2,
      itemCount: 2,
      refreshedCount: 2,
      skippedCount: 0,
      failedCount: 0,
      failures: []
    });

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set("ids", JSON.stringify(["item-1", "item-2"]));

    await expect(submitRefreshLibraryItemsSourceAction({ ok: true, message: "" }, formData)).resolves.toEqual({
      ok: true,
      message: "已刷新 2 项来源信息，保留阅读进度"
    });
    expect(libraryApi.refreshLibraryItemsSource).toHaveBeenCalledWith("comic", ["item-1", "item-2"]);
  });

  it("saves manual local folder item order", async () => {
    const libraryApi = await import("@/modules/library/api/library-api");
    const { submitReorderLibraryFolderItemsAction } = await import("@/app/library/actions");

    vi.mocked(libraryApi.reorderLibraryFolderItems).mockResolvedValue({
      updated: 2,
      itemIds: ["item-2", "item-1"]
    });

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set("folderId", "folder-a");
    formData.set("ids", JSON.stringify(["item-2", "item-1"]));

    await expect(submitReorderLibraryFolderItemsAction({ ok: true, message: "" }, formData)).resolves.toEqual({
      ok: true,
      message: "已保存 2 项的目录顺序"
    });
    expect(libraryApi.reorderLibraryFolderItems).toHaveBeenCalledWith("comic", "folder-a", ["item-2", "item-1"]);
  });

  it("reports skipped and failed counts when some favorites cannot refresh from source", async () => {
    const libraryApi = await import("@/modules/library/api/library-api");
    const { submitRefreshLibraryItemsSourceAction } = await import("@/app/library/actions");

    vi.mocked(libraryApi.refreshLibraryItemsSource).mockResolvedValue({
      requestedCount: 4,
      itemCount: 4,
      refreshedCount: 2,
      skippedCount: 1,
      failedCount: 1,
      failures: [{ title: "拉不到的作品", reason: "来源详情暂时拉不到" }]
    });

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set("ids", JSON.stringify(["a", "b", "c", "d"]));

    const result = await submitRefreshLibraryItemsSourceAction({ ok: true, message: "" }, formData);
    expect(result.ok).toBe(true);
    expect(result.message).toBe("已刷新 2 项来源信息，保留阅读进度，1 项暂不支持来源刷新，1 项暂时拉不到");
  });

  it("formats source refresh API errors into user language without raw codes", async () => {
    const { ApiClientError } = await import("@/lib/api/client");
    const libraryApi = await import("@/modules/library/api/library-api");
    const { submitRefreshLibraryItemsSourceAction } = await import("@/app/library/actions");

    vi.mocked(libraryApi.refreshLibraryItemsSource).mockRejectedValue(
      new ApiClientError(401, "SOURCE_LOGIN_REQUIRED", "SOURCE_LOGIN_REQUIRED")
    );

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set("ids", JSON.stringify(["a"]));

    const result = await submitRefreshLibraryItemsSourceAction({ ok: true, message: "" }, formData);
    expect(result.ok).toBe(false);
    expect(result.message.startsWith("刷新失败：")).toBe(true);
    expect(/SOURCE_LOGIN_REQUIRED|401/.test(result.message)).toBe(false);
  });

  it("imports a single folder JSON package into the current local folder", async () => {
    const libraryApi = await import("@/modules/library/api/library-api");
    const { importLibraryFolderBackupAction } = await import("@/app/library/actions");

    vi.mocked(libraryApi.importLibraryFolderBackup).mockResolvedValue({
      importedAt: "2026-06-06T08:00:00.000Z",
      folderItemCount: 2,
      itemCount: 2,
      progressCount: 1,
      ratingCount: 1,
      momentCount: 0,
      skippedItemCount: 0,
      skippedProgressCount: 0,
      skippedRatingCount: 0,
      skippedMomentCount: 0
    });
    const payload = {
      schemaVersion: 1,
      kind: "library-folder",
      exportedAt: "2026-06-06T07:00:00.000Z",
      folder: { id: "source-folder", module: "comic", name: "Reading", itemCount: 2, createdAt: "2026-06-06T07:00:00.000Z", updatedAt: "2026-06-06T07:00:00.000Z" },
      data: { items: [], progressRecords: [], ratings: [], moments: [] }
    };

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set("folderId", "folder-a");
    formData.set("backupFile", new File([JSON.stringify(payload)], "folder.json", { type: "application/json" }));

    await expect(importLibraryFolderBackupAction({ ok: true, message: "" }, formData)).resolves.toEqual({
      ok: true,
      message: "已导入目录 JSON：2 项已加入这个目录"
    });
    expect(libraryApi.importLibraryFolderBackup).toHaveBeenCalledWith("comic", "folder-a", payload);
  });

  it("syncs source reading progress when cloud favorites include progress metadata", async () => {
    const discoverApi = await import("@/modules/discover/api/discover-api");
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const libraryApi = await import("@/modules/library/api/library-api");
    const { bulkImportCloudFavoritesAction } = await import("@/app/library/actions");

    vi.mocked(discoverApi.fetchDiscoverPreviewItem).mockResolvedValue(null);
    vi.mocked(discoverApi.importDiscoverItem).mockResolvedValue({
      importedItemId: "local-comic-id",
      importRecordId: "import-record-id"
    });
    vi.mocked(detailApi.syncDetailChapters).mockResolvedValue({
      total: 12,
      fetched: 12,
      syncedAt: "2026-06-05T08:00:00.000Z"
    });
    vi.mocked(detailApi.fetchDetailVm).mockResolvedValue({
      progressUpdatedAt: "2026-06-05T08:01:00.000Z"
    } as Awaited<ReturnType<typeof detailApi.fetchDetailVm>>);
    vi.mocked(detailApi.patchDetailProgress).mockResolvedValue({
      id: "progress-id",
      updatedAt: "2026-06-05T08:02:00.000Z"
    });
    vi.mocked(libraryApi.moveLibraryItemsToFolder).mockResolvedValue({ moved: 1 });

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set("folderId", "folder-a");
    formData.set(
      "items",
      JSON.stringify([
        {
          source: "copy-manga",
          sourceItemId: "copy-1",
          title: "Progress Comic",
          meta: {
            sourceProgress: {
              current: 7,
              unit: "章",
              chapterTitle: "第 7 话"
            }
          }
        }
      ])
    );

    await bulkImportCloudFavoritesAction(formData);

    expect(detailApi.patchDetailProgress).toHaveBeenCalledWith("comic", "local-comic-id", {
      current: 7,
      total: 12,
      unit: "章",
      status: "in_progress",
      expectedUpdatedAt: "2026-06-05T08:01:00.000Z"
    });
  });

  it("binds a local folder to the selected source folder after bulk import", async () => {
    const discoverApi = await import("@/modules/discover/api/discover-api");
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const libraryApi = await import("@/modules/library/api/library-api");
    const { submitBulkImportCloudFavoritesAction } = await import("@/app/library/actions");

    vi.mocked(discoverApi.fetchDiscoverPreviewItem).mockResolvedValue(null);
    vi.mocked(discoverApi.importDiscoverItem).mockResolvedValue({
      importedItemId: "local-comic-id",
      importRecordId: "import-record-id"
    });
    vi.mocked(detailApi.syncDetailChapters).mockRejectedValue(new Error("source unavailable"));
    vi.mocked(libraryApi.moveLibraryItemsToFolder).mockResolvedValue({ moved: 1 });
    vi.mocked(libraryApi.bindLibraryFolderSourceSync).mockResolvedValue(null);

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set("folderId", "folder-a");
    formData.set("bindSourceFolder", "1");
    formData.set("sourceSyncSource", "jm");
    formData.set("sourceSyncFolderId", "7");
    formData.set("sourceSyncFolderName", "Reading");
    formData.set("sourceSyncPageLimit", "5");
    formData.set(
      "items",
      JSON.stringify([
        {
          source: "jm",
          sourceItemId: "jm-12345",
          title: "Folder Sync Comic"
        }
      ])
    );

    await expect(submitBulkImportCloudFavoritesAction({ ok: true, message: "" }, formData)).resolves.toEqual({
      ok: true,
      message: "已导入 1 项到本地记录，已绑定来源目录"
    });
    expect(libraryApi.bindLibraryFolderSourceSync).toHaveBeenCalledWith("comic", "folder-a", {
      source: "jm",
      sourceFolderId: "7",
      sourceFolderName: "Reading",
      pageLimit: 5
    });
  });

  it("syncs a bound source folder by importing recent source favorite pages", async () => {
    const discoverApi = await import("@/modules/discover/api/discover-api");
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const libraryApi = await import("@/modules/library/api/library-api");
    const { syncBoundSourceFolderAction } = await import("@/app/library/actions");

    vi.mocked(discoverApi.fetchDiscoverSourceFavorites)
      .mockResolvedValueOnce([
        {
          module: "comic",
          source: "jm",
          sourceItemId: "jm-1",
          title: "Bound Comic 1",
          tags: [],
          meta: {
            sourceProgress: {
              current: 3,
              unit: "章"
            }
          }
        },
        {
          module: "comic",
          source: "jm",
          sourceItemId: "jm-2",
          title: "Bound Comic 2",
          tags: [],
          meta: {}
        }
      ])
      .mockResolvedValueOnce([]);
    vi.mocked(discoverApi.fetchDiscoverPreviewItem).mockResolvedValue(null);
    vi.mocked(discoverApi.importDiscoverItem)
      .mockResolvedValueOnce({ importedItemId: "local-1", importRecordId: "record-1" })
      .mockResolvedValueOnce({ importedItemId: "local-2", importRecordId: "record-2" });
    vi.mocked(detailApi.syncDetailChapters).mockRejectedValue(new Error("source unavailable"));
    vi.mocked(detailApi.fetchDetailVm).mockResolvedValue({
      progressUpdatedAt: "2026-06-05T08:01:00.000Z"
    } as Awaited<ReturnType<typeof detailApi.fetchDetailVm>>);
    vi.mocked(detailApi.patchDetailProgress).mockResolvedValue({
      id: "progress-id",
      updatedAt: "2026-06-05T08:02:00.000Z"
    });
    vi.mocked(libraryApi.moveLibraryItemsToFolder).mockResolvedValue({ moved: 2 });

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set("folderId", "folder-a");
    formData.set("source", "jm");
    formData.set("sourceFolderId", "7");
    formData.set("sourceFolderName", "Reading");
    formData.set("pageLimit", "2");

    await expect(syncBoundSourceFolderAction({ ok: true, message: "" }, formData)).resolves.toEqual({
      ok: true,
      message: "已同步来源目录「Reading」：新增 2 项，已存在 0 项，失败 0 项，同步 1 项来源进度"
    });
    expect(discoverApi.fetchDiscoverSourceFavorites).toHaveBeenNthCalledWith(1, {
      module: "comic",
      source: "jm",
      folderId: "7",
      page: 1,
      pageSize: 30,
      sort: "recent_updated"
    });
    expect(discoverApi.fetchDiscoverSourceFavorites).toHaveBeenNthCalledWith(2, {
      module: "comic",
      source: "jm",
      folderId: "7",
      page: 2,
      pageSize: 30,
      sort: "recent_updated"
    });
    expect(libraryApi.moveLibraryItemsToFolder).toHaveBeenCalledWith("comic", "folder-a", ["local-1", "local-2"]);
    expect(libraryApi.bindLibraryFolderSourceSync).toHaveBeenCalledWith("comic", "folder-a", {
      source: "jm",
      sourceFolderId: "7",
      sourceFolderName: "Reading",
      pageLimit: 2,
      lastSyncedAt: expect.any(String),
      lastSyncSummary: {
        createdCount: 2,
        existingCount: 0,
        failedCount: 0,
        progressSyncedCount: 1,
        itemCount: 2
      }
    });
    const syncPayload = vi.mocked(libraryApi.bindLibraryFolderSourceSync).mock.calls[0]?.[2];
    expect(Number.isNaN(new Date(syncPayload.lastSyncedAt ?? "").getTime())).toBe(false);
  });

  it("keeps syncing a bound source folder when some items already exist or fail", async () => {
    const { ApiClientError } = await import("@/lib/api/client");
    const discoverApi = await import("@/modules/discover/api/discover-api");
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const libraryApi = await import("@/modules/library/api/library-api");
    const { syncBoundSourceFolderAction } = await import("@/app/library/actions");

    vi.mocked(discoverApi.fetchDiscoverSourceFavorites)
      .mockResolvedValueOnce([
        {
          module: "comic",
          source: "jm",
          sourceItemId: "jm-new",
          title: "New Comic",
          tags: [],
          meta: {
            sourceProgress: {
              current: 4,
              unit: "章"
            }
          }
        },
        {
          module: "comic",
          source: "jm",
          sourceItemId: "jm-existing",
          title: "Existing Comic",
          tags: [],
          meta: {}
        },
        {
          module: "comic",
          source: "jm",
          sourceItemId: "jm-broken",
          title: "Broken Comic",
          tags: [],
          meta: {}
        }
      ])
      .mockResolvedValueOnce([]);
    vi.mocked(discoverApi.fetchDiscoverPreviewItem).mockResolvedValue(null);
    vi.mocked(discoverApi.importDiscoverItem)
      .mockResolvedValueOnce({ importedItemId: "local-new", importRecordId: "record-new" })
      .mockRejectedValueOnce(new ApiClientError(409, "P2002", "P2002"))
      .mockRejectedValueOnce(new Error("source unavailable"));
    vi.mocked(discoverApi.resolveDiscoverImportedItem).mockResolvedValue({ importedItemId: "local-existing" });
    vi.mocked(detailApi.syncDetailChapters).mockRejectedValue(new Error("source unavailable"));
    vi.mocked(detailApi.fetchDetailVm).mockResolvedValue({
      progressUpdatedAt: "2026-06-05T08:01:00.000Z"
    } as Awaited<ReturnType<typeof detailApi.fetchDetailVm>>);
    vi.mocked(detailApi.patchDetailProgress).mockResolvedValue({
      id: "progress-id",
      updatedAt: "2026-06-05T08:02:00.000Z"
    });
    vi.mocked(libraryApi.moveLibraryItemsToFolder).mockResolvedValue({ moved: 2 });

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set("folderId", "folder-a");
    formData.set("source", "jm");
    formData.set("sourceFolderId", "7");
    formData.set("sourceFolderName", "Reading");
    formData.set("pageLimit", "2");

    await expect(syncBoundSourceFolderAction({ ok: true, message: "" }, formData)).resolves.toEqual({
      ok: true,
      message: "已同步来源目录「Reading」：新增 1 项，已存在 1 项，失败 1 项，同步 1 项来源进度",
      details: ["Broken Comic：来源详情或导入失败"]
    });
    expect(libraryApi.moveLibraryItemsToFolder).toHaveBeenCalledWith("comic", "folder-a", ["local-new", "local-existing"]);
    expect(libraryApi.bindLibraryFolderSourceSync).toHaveBeenCalledWith("comic", "folder-a", {
      source: "jm",
      sourceFolderId: "7",
      sourceFolderName: "Reading",
      pageLimit: 2,
      lastSyncedAt: expect.any(String),
      lastSyncSummary: {
        createdCount: 1,
        existingCount: 1,
        failedCount: 1,
        progressSyncedCount: 1,
        itemCount: 3
      }
    });
  });

  it("syncs source reading progress when saving a single cloud favorite", async () => {
    const discoverApi = await import("@/modules/discover/api/discover-api");
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const { saveCloudFavoriteToLibraryAction } = await import("@/app/library/actions");

    vi.mocked(discoverApi.fetchDiscoverPreviewItem).mockResolvedValue(null);
    vi.mocked(discoverApi.importDiscoverItem).mockResolvedValue({
      importedItemId: "local-comic-id",
      importRecordId: "import-record-id"
    });
    vi.mocked(detailApi.syncDetailChapters).mockResolvedValue({
      total: 20,
      fetched: 20,
      syncedAt: "2026-06-05T08:00:00.000Z"
    });
    vi.mocked(detailApi.fetchDetailVm).mockResolvedValue({
      progressUpdatedAt: "2026-06-05T08:01:00.000Z"
    } as Awaited<ReturnType<typeof detailApi.fetchDetailVm>>);
    vi.mocked(detailApi.patchDetailProgress).mockResolvedValue({
      id: "progress-id",
      updatedAt: "2026-06-05T08:02:00.000Z"
    });

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set("source", "copy-manga");
    formData.set("sourceItemId", "copy-1");
    formData.set("title", "Single Progress Comic");
    formData.set(
      "meta",
      JSON.stringify({
        sourceProgress: {
          current: 8,
          unit: "章",
          chapterTitle: "第 8 话"
        }
      })
    );

    await expect(saveCloudFavoriteToLibraryAction({ ok: true, message: "" }, formData)).resolves.toEqual({
      ok: true,
      message: "已保存到本地内容库，同步到第 8 章 / 共 20 章"
    });
    expect(detailApi.patchDetailProgress).toHaveBeenCalledWith("comic", "local-comic-id", {
      current: 8,
      total: 20,
      unit: "章",
      status: "in_progress",
      expectedUpdatedAt: "2026-06-05T08:01:00.000Z"
    });
  });

  it("keeps single favorite save failures in user language", async () => {
    const { ApiClientError } = await import("@/lib/api/client");
    const discoverApi = await import("@/modules/discover/api/discover-api");
    const { saveCloudFavoriteToLibraryAction } = await import("@/app/library/actions");

    vi.mocked(discoverApi.fetchDiscoverPreviewItem).mockResolvedValue(null);
    vi.mocked(discoverApi.importDiscoverItem).mockRejectedValue(new ApiClientError(500, "SEARCH_FAILED", "SEARCH_FAILED"));

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set("source", "jm");
    formData.set("sourceItemId", "jm-1");
    formData.set("title", "Broken Favorite");

    await expect(saveCloudFavoriteToLibraryAction({ ok: true, message: "" }, formData)).resolves.toEqual({
      ok: false,
      message: "保存失败：来源暂时返回异常，稍后再试。"
    });
  });

  it("does not turn source reading progress into total chapters", async () => {
    const discoverApi = await import("@/modules/discover/api/discover-api");
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const { bulkImportCloudFavoritesAction } = await import("@/app/library/actions");

    vi.mocked(discoverApi.fetchDiscoverPreviewItem).mockResolvedValue(null);
    vi.mocked(discoverApi.importDiscoverItem).mockResolvedValue({
      importedItemId: "local-comic-id",
      importRecordId: "import-record-id"
    });
    vi.mocked(detailApi.syncDetailChapters).mockResolvedValue({
      total: 1,
      fetched: 1,
      syncedAt: "2026-06-05T08:00:00.000Z"
    });
    vi.mocked(detailApi.fetchDetailVm).mockResolvedValue({
      progressUpdatedAt: "2026-06-05T08:01:00.000Z"
    } as Awaited<ReturnType<typeof detailApi.fetchDetailVm>>);
    vi.mocked(detailApi.patchDetailProgress).mockResolvedValue({
      id: "progress-id",
      updatedAt: "2026-06-05T08:02:00.000Z"
    });

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set(
      "items",
      JSON.stringify([
        {
          source: "copy-manga",
          sourceItemId: "copy-1",
          title: "Progress Comic",
          meta: {
            sourceProgress: {
              current: 106,
              unit: "章",
              chapterTitle: "第 106 话"
            }
          }
        }
      ])
    );

    await bulkImportCloudFavoritesAction(formData);

    expect(detailApi.patchDetailProgress).toHaveBeenCalledWith("comic", "local-comic-id", {
      current: 106,
      unit: "章",
      status: "in_progress",
      expectedUpdatedAt: "2026-06-05T08:01:00.000Z"
    });
  });

  it("syncs source progress even when chapter total sync fails", async () => {
    const discoverApi = await import("@/modules/discover/api/discover-api");
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const { submitBulkImportCloudFavoritesAction } = await import("@/app/library/actions");

    vi.mocked(discoverApi.fetchDiscoverPreviewItem).mockResolvedValue(null);
    vi.mocked(discoverApi.importDiscoverItem).mockResolvedValue({
      importedItemId: "local-comic-id",
      importRecordId: "import-record-id"
    });
    vi.mocked(detailApi.syncDetailChapters).mockRejectedValue(new Error("source unavailable"));
    vi.mocked(detailApi.fetchDetailVm).mockResolvedValue({
      progressUpdatedAt: "2026-06-05T08:01:00.000Z"
    } as Awaited<ReturnType<typeof detailApi.fetchDetailVm>>);
    vi.mocked(detailApi.patchDetailProgress).mockResolvedValue({
      id: "progress-id",
      updatedAt: "2026-06-05T08:02:00.000Z"
    });

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set(
      "items",
      JSON.stringify([
        {
          source: "copy-manga",
          sourceItemId: "copy-1",
          title: "Progress Comic",
          meta: {
            sourceProgress: {
              current: 7,
              unit: "章",
              chapterTitle: "第 7 话"
            }
          }
        }
      ])
    );

    await expect(submitBulkImportCloudFavoritesAction({ ok: true, message: "" }, formData)).resolves.toEqual({
      ok: true,
      message: "已导入 1 项到本地记录，同步 1 项来源进度"
    });
    expect(detailApi.patchDetailProgress).toHaveBeenCalledWith("comic", "local-comic-id", {
      current: 7,
      unit: "章",
      status: "in_progress",
      expectedUpdatedAt: "2026-06-05T08:01:00.000Z"
    });
  });

  it("removes a source favorite through the source account", async () => {
    const discoverApi = await import("@/modules/discover/api/discover-api");
    const { removeSourceFavoriteAction } = await import("@/app/library/actions");

    vi.mocked(discoverApi.removeDiscoverSourceFavorite).mockResolvedValue({
      source: "nhentai",
      sourceItemId: "nhentai-177013",
      favorited: false
    });

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set("source", "nhentai");
    formData.set("sourceItemId", "nhentai-177013");
    formData.set("title", "Favorite Gallery");

    await expect(removeSourceFavoriteAction({ ok: true, message: "" }, formData)).resolves.toEqual({
      ok: true,
      message: "已从来源收藏移除：Favorite Gallery"
    });
    expect(discoverApi.removeDiscoverSourceFavorite).toHaveBeenCalledWith({
      module: "comic",
      source: "nhentai",
      sourceItemId: "nhentai-177013",
      folderId: undefined
    });
  });

  it("creates a source favorite folder through the source account", async () => {
    const discoverApi = await import("@/modules/discover/api/discover-api");
    const { createSourceFavoriteFolderAction } = await import("@/app/library/actions");

    vi.mocked(discoverApi.createDiscoverSourceFavoriteFolder).mockResolvedValue({
      source: "jm",
      folderId: null,
      folderName: "Reading"
    });

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set("source", "jm");
    formData.set("name", "Reading");

    await expect(createSourceFavoriteFolderAction({ ok: true, message: "" }, formData)).resolves.toEqual({
      ok: true,
      message: "远端目录已创建：Reading"
    });
    expect(discoverApi.createDiscoverSourceFavoriteFolder).toHaveBeenCalledWith({
      module: "comic",
      source: "jm",
      name: "Reading"
    });
  });

  it("deletes a source favorite folder through the source account", async () => {
    const discoverApi = await import("@/modules/discover/api/discover-api");
    const { deleteSourceFavoriteFolderAction } = await import("@/app/library/actions");

    vi.mocked(discoverApi.deleteDiscoverSourceFavoriteFolder).mockResolvedValue({
      source: "jm",
      folderId: "7",
      folderName: null
    });

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set("source", "jm");
    formData.set("folderId", "7");
    formData.set("folderName", "Reading");

    await expect(deleteSourceFavoriteFolderAction({ ok: true, message: "" }, formData)).resolves.toEqual({
      ok: true,
      message: "远端目录已删除：Reading"
    });
    expect(discoverApi.deleteDiscoverSourceFavoriteFolder).toHaveBeenCalledWith({
      module: "comic",
      source: "jm",
      folderId: "7"
    });
  });
});
