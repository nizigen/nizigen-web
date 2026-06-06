import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/modules/discover/services/discover-service", () => ({
  runDiscoverPreviewSourceFavoriteAction: vi.fn()
}));

vi.mock("@/modules/discover/api/discover-api", () => ({
  removeDiscoverSourceFavorite: vi.fn()
}));

vi.mock("@/modules/library/api/library-api", () => ({
  moveLibraryItemsToFolder: vi.fn(),
  removeLibraryItemFromFolder: vi.fn()
}));

vi.mock("@/modules/detail/shared/api/detail-api", () => ({
  createDetailMoment: vi.fn(),
  deleteDetailItem: vi.fn(),
  fetchDetailVm: vi.fn(),
  patchDetailFavorite: vi.fn(),
  patchDetailProgress: vi.fn(),
  patchDetailRating: vi.fn(),
  syncDetailChapters: vi.fn()
}));

describe("detail source favorite panel action", () => {
  const originalUseBackendMainPath = process.env.USE_BACKEND_MAIN_PATH;

  afterEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    if (originalUseBackendMainPath === undefined) {
      delete process.env.USE_BACKEND_MAIN_PATH;
      return;
    }
    process.env.USE_BACKEND_MAIN_PATH = originalUseBackendMainPath;
  });

  it("adds the current detail item to its source favorites", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const discoverService = await import("@/modules/discover/services/discover-service");
    vi.mocked(detailApi.fetchDetailVm).mockResolvedValue({
      id: "local-comic-id",
      module: "comic",
      title: "Source Comic",
      status: "planned",
      progressSummary: "未开始",
      favorite: true,
      tags: [],
      source: "jm",
      sourceItemId: "jm-12345",
      moments: []
    });
    vi.mocked(discoverService.runDiscoverPreviewSourceFavoriteAction).mockResolvedValue({
      ok: true,
      message: "已加入来源收藏"
    });

    const { runDetailWriteAction } = await import("@/modules/detail/shared/services/detail-service");
    await expect(runDetailWriteAction("user-1", "comic", "local-comic-id", "add-source-favorite")).resolves.toBe("已加入来源收藏");
    expect(discoverService.runDiscoverPreviewSourceFavoriteAction).toHaveBeenCalledWith("comic", "jm-12345", "jm", undefined);
  });

  it("adds the current detail item to a selected source favorite folder", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const discoverService = await import("@/modules/discover/services/discover-service");
    vi.mocked(detailApi.fetchDetailVm).mockResolvedValue({
      id: "local-comic-id",
      module: "comic",
      title: "Source Comic",
      status: "planned",
      progressSummary: "未开始",
      favorite: true,
      tags: [],
      source: "jm",
      sourceItemId: "jm-12345",
      moments: []
    });
    vi.mocked(discoverService.runDiscoverPreviewSourceFavoriteAction).mockResolvedValue({
      ok: true,
      message: "已加入来源收藏"
    });

    const { runDetailWriteAction } = await import("@/modules/detail/shared/services/detail-service");
    await expect(runDetailWriteAction("user-1", "comic", "local-comic-id", "add-source-favorite", { target: "7" })).resolves.toBe("已加入来源收藏");
    expect(discoverService.runDiscoverPreviewSourceFavoriteAction).toHaveBeenCalledWith("comic", "jm-12345", "jm", "7");
  });

  it("does not write source favorites when detail source identity is missing", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const discoverService = await import("@/modules/discover/services/discover-service");
    vi.mocked(detailApi.fetchDetailVm).mockResolvedValue({
      id: "local-comic-id",
      module: "comic",
      title: "Source Comic",
      status: "planned",
      progressSummary: "未开始",
      favorite: true,
      tags: [],
      source: "jm",
      sourceItemId: null,
      moments: []
    });

    const { runDetailWriteAction } = await import("@/modules/detail/shared/services/detail-service");
    await expect(runDetailWriteAction("user-1", "comic", "local-comic-id", "add-source-favorite")).resolves.toBe("加入来源收藏失败：来源条目信息不完整");
    expect(discoverService.runDiscoverPreviewSourceFavoriteAction).not.toHaveBeenCalled();
  });

  it("removes the current detail item from its source favorites", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const discoverApi = await import("@/modules/discover/api/discover-api");
    vi.mocked(detailApi.fetchDetailVm).mockResolvedValue({
      id: "local-comic-id",
      module: "comic",
      title: "Source Comic",
      status: "planned",
      progressSummary: "未开始",
      favorite: true,
      tags: [],
      source: "jm",
      sourceItemId: "jm-12345",
      moments: []
    });
    vi.mocked(discoverApi.removeDiscoverSourceFavorite).mockResolvedValue({
      source: "jm",
      sourceItemId: "jm-12345",
      favorited: false
    });

    const { runDetailWriteAction } = await import("@/modules/detail/shared/services/detail-service");
    await expect(runDetailWriteAction("user-1", "comic", "local-comic-id", "remove-source-favorite")).resolves.toBe("已从来源收藏移除。");
    expect(discoverApi.removeDiscoverSourceFavorite).toHaveBeenCalledWith({
      module: "comic",
      source: "jm",
      sourceItemId: "jm-12345",
      folderId: undefined
    });
  });

  it("removes the current detail item from a selected source favorite folder", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const discoverApi = await import("@/modules/discover/api/discover-api");
    vi.mocked(detailApi.fetchDetailVm).mockResolvedValue({
      id: "local-comic-id",
      module: "comic",
      title: "Source Comic",
      status: "planned",
      progressSummary: "未开始",
      favorite: true,
      tags: [],
      source: "ehentai",
      sourceItemId: "ehentai-https://e-hentai.org/g/123/abc/",
      moments: []
    });
    vi.mocked(discoverApi.removeDiscoverSourceFavorite).mockResolvedValue({
      source: "ehentai",
      sourceItemId: "ehentai-https://e-hentai.org/g/123/abc/",
      favorited: false
    });

    const { runDetailWriteAction } = await import("@/modules/detail/shared/services/detail-service");
    await expect(runDetailWriteAction("user-1", "comic", "local-comic-id", "remove-source-favorite", { target: "3" })).resolves.toBe("已从来源收藏移除。");
    expect(discoverApi.removeDiscoverSourceFavorite).toHaveBeenCalledWith({
      module: "comic",
      source: "ehentai",
      sourceItemId: "ehentai-https://e-hentai.org/g/123/abc/",
      folderId: "3"
    });
  });

  it("adds the current detail item to a local folder", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const libraryApi = await import("@/modules/library/api/library-api");
    vi.mocked(libraryApi.moveLibraryItemsToFolder).mockResolvedValue({ moved: 1 });

    const { runDetailWriteAction } = await import("@/modules/detail/shared/services/detail-service");
    await expect(runDetailWriteAction("user-1", "comic", "local-comic-id", "add-to-folder", { target: "folder-1" })).resolves.toBe("已加入本地目录。");
    expect(libraryApi.moveLibraryItemsToFolder).toHaveBeenCalledWith("comic", "folder-1", ["local-comic-id"]);
  });

  it("quick favorites the current detail item to the default local folder", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const libraryApi = await import("@/modules/library/api/library-api");
    vi.mocked(detailApi.patchDetailFavorite).mockResolvedValue({
      id: "favorite-id",
      favorite: true
    });
    vi.mocked(libraryApi.moveLibraryItemsToFolder).mockResolvedValue({ moved: 1 });

    const { runDetailWriteAction } = await import("@/modules/detail/shared/services/detail-service");
    await expect(runDetailWriteAction("user-1", "comic", "local-comic-id", "quick-favorite", { target: "folder-1" })).resolves.toBe("已快速收藏到默认目录。");
    expect(detailApi.patchDetailFavorite).toHaveBeenCalledWith("comic", "local-comic-id", true);
    expect(libraryApi.moveLibraryItemsToFolder).toHaveBeenCalledWith("comic", "folder-1", ["local-comic-id"]);
  });

  it("quick favorites the current detail item to local records when there is no local folder", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const libraryApi = await import("@/modules/library/api/library-api");
    vi.mocked(detailApi.patchDetailFavorite).mockResolvedValue({
      id: "favorite-id",
      favorite: true
    });

    const { runDetailWriteAction } = await import("@/modules/detail/shared/services/detail-service");
    await expect(runDetailWriteAction("user-1", "comic", "local-comic-id", "quick-favorite")).resolves.toBe("已快速收藏到本地记录。");
    expect(detailApi.patchDetailFavorite).toHaveBeenCalledWith("comic", "local-comic-id", true);
    expect(libraryApi.moveLibraryItemsToFolder).not.toHaveBeenCalled();
  });

  it("removes the current detail item from a local folder without deleting the item", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const libraryApi = await import("@/modules/library/api/library-api");
    vi.mocked(libraryApi.removeLibraryItemFromFolder).mockResolvedValue({ removed: 1 });

    const { runDetailWriteAction } = await import("@/modules/detail/shared/services/detail-service");
    await expect(runDetailWriteAction("user-1", "comic", "local-comic-id", "remove-from-folder", { target: "folder-1" })).resolves.toBe("已从本地目录移出，作品仍保留在内容库。");
    expect(libraryApi.removeLibraryItemFromFolder).toHaveBeenCalledWith("comic", "folder-1", "local-comic-id");
  });
});
