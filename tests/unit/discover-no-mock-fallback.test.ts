import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/modules/discover/api/discover-api", () => ({
  addDiscoverSourceFavorite: vi.fn(),
  fetchDiscoverItems: vi.fn(),
  fetchDiscoverPreviewItem: vi.fn(),
  importDiscoverItem: vi.fn(),
  resolveDiscoverImportedItem: vi.fn()
}));

describe("discover remote result boundary", () => {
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

  it("does not replace empty remote results with mock discover items on the backend path", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const api = await import("@/modules/discover/api/discover-api");
    vi.mocked(api.fetchDiscoverItems).mockResolvedValue([]);

    const { getDiscoverVm } = await import("@/modules/discover/services/discover-service");
    const vm = await getDiscoverVm("game", "steam", "anything");

    expect(vm.state).toBe("empty");
    expect(vm.items).toEqual([]);
    expect(api.fetchDiscoverItems).toHaveBeenCalledWith("game", "steam", "anything", undefined);
  });

  it("treats the novel aggregate source as a real remote source", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const api = await import("@/modules/discover/api/discover-api");
    vi.mocked(api.fetchDiscoverItems).mockResolvedValue([
      {
        module: "novel",
        source: "vndb",
        sourceItemId: "vndb-1",
        title: "Rance X -Kessen-",
        tags: [],
        meta: {}
      }
    ]);

    const { getDiscoverVm } = await import("@/modules/discover/services/discover-service");
    const vm = await getDiscoverVm("novel", "all");

    expect(vm.state).toBe("ready");
    expect(vm.source).toBe("all");
    expect(vm.items).toHaveLength(1);
    expect(vm.items[0]?.source).toBe("vndb");
    expect(api.fetchDiscoverItems).toHaveBeenCalledWith("novel", "all", undefined, undefined);
  });

  it("keeps the local adapter only when the backend path is explicitly disabled", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "false";

    const { getDiscoverVm } = await import("@/modules/discover/services/discover-service");
    const vm = await getDiscoverVm("anime", "bangumi", "鬼人");

    expect(vm.state).toBe("ready");
    expect(vm.items).toHaveLength(1);
    expect(vm.items[0]?.title).toBe("鬼人幻灯抄");
    expect(vm.items[0]?.summary).not.toMatch(/mock|phase/i);
    expect(vm.items[0]?.summary).toContain("本地开发预览数据");
  });

  it("adds supported source favorites through the source account", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const api = await import("@/modules/discover/api/discover-api");
    vi.mocked(api.addDiscoverSourceFavorite).mockResolvedValue({
      source: "nhentai",
      sourceItemId: "nhentai-177013",
      favorited: true
    });

    const { runDiscoverPreviewSourceFavoriteAction } = await import("@/modules/discover/services/discover-service");
    await expect(runDiscoverPreviewSourceFavoriteAction("comic", "nhentai-177013", "nhentai")).resolves.toEqual({
      ok: true,
      message: "已加入来源收藏"
    });
    expect(api.addDiscoverSourceFavorite).toHaveBeenCalledWith({
      module: "comic",
      source: "nhentai",
      sourceItemId: "nhentai-177013"
    });
  });

  it("adds CopyManga source favorites through the source account", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const api = await import("@/modules/discover/api/discover-api");
    vi.mocked(api.addDiscoverSourceFavorite).mockResolvedValue({
      source: "copy-manga",
      sourceItemId: "copy-manga-one-piece",
      favorited: true
    });

    const { runDiscoverPreviewSourceFavoriteAction } = await import("@/modules/discover/services/discover-service");
    await expect(runDiscoverPreviewSourceFavoriteAction("comic", "copy-manga-one-piece", "copy-manga")).resolves.toEqual({
      ok: true,
      message: "已加入来源收藏"
    });
    expect(api.addDiscoverSourceFavorite).toHaveBeenCalledWith({
      module: "comic",
      source: "copy-manga",
      sourceItemId: "copy-manga-one-piece"
    });
  });

  it("adds Baozi source favorites through the source account", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const api = await import("@/modules/discover/api/discover-api");
    vi.mocked(api.addDiscoverSourceFavorite).mockResolvedValue({
      source: "baozi",
      sourceItemId: "baozi-one-piece",
      favorited: true
    });

    const { runDiscoverPreviewSourceFavoriteAction } = await import("@/modules/discover/services/discover-service");
    await expect(runDiscoverPreviewSourceFavoriteAction("comic", "baozi-one-piece", "baozi")).resolves.toEqual({
      ok: true,
      message: "已加入来源收藏"
    });
    expect(api.addDiscoverSourceFavorite).toHaveBeenCalledWith({
      module: "comic",
      source: "baozi",
      sourceItemId: "baozi-one-piece"
    });
  });

  it("adds E-Hentai source favorites through the source account", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const api = await import("@/modules/discover/api/discover-api");
    vi.mocked(api.addDiscoverSourceFavorite).mockResolvedValue({
      source: "ehentai",
      sourceItemId: "ehentai-https://e-hentai.org/g/123/abc/",
      favorited: true
    });

    const { runDiscoverPreviewSourceFavoriteAction } = await import("@/modules/discover/services/discover-service");
    await expect(runDiscoverPreviewSourceFavoriteAction("comic", "ehentai-https://e-hentai.org/g/123/abc/", "ehentai")).resolves.toEqual({
      ok: true,
      message: "已加入来源收藏"
    });
    expect(api.addDiscoverSourceFavorite).toHaveBeenCalledWith({
      module: "comic",
      source: "ehentai",
      sourceItemId: "ehentai-https://e-hentai.org/g/123/abc/"
    });
  });

  it("adds JM source favorites through the source account", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const api = await import("@/modules/discover/api/discover-api");
    vi.mocked(api.addDiscoverSourceFavorite).mockResolvedValue({
      source: "jm",
      sourceItemId: "jm-12345",
      favorited: true
    });

    const { runDiscoverPreviewSourceFavoriteAction } = await import("@/modules/discover/services/discover-service");
    await expect(runDiscoverPreviewSourceFavoriteAction("comic", "jm-12345", "jm")).resolves.toEqual({
      ok: true,
      message: "已加入来源收藏"
    });
    expect(api.addDiscoverSourceFavorite).toHaveBeenCalledWith({
      module: "comic",
      source: "jm",
      sourceItemId: "jm-12345"
    });
  });

  it("adds JM source favorites to the selected remote folder", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const api = await import("@/modules/discover/api/discover-api");
    vi.mocked(api.addDiscoverSourceFavorite).mockResolvedValue({
      source: "jm",
      sourceItemId: "jm-12345",
      favorited: true
    });

    const { runDiscoverPreviewSourceFavoriteAction } = await import("@/modules/discover/services/discover-service");
    await expect(runDiscoverPreviewSourceFavoriteAction("comic", "jm-12345", "jm", "7")).resolves.toEqual({
      ok: true,
      message: "已加入来源收藏"
    });
    expect(api.addDiscoverSourceFavorite).toHaveBeenCalledWith({
      module: "comic",
      source: "jm",
      sourceItemId: "jm-12345",
      folderId: "7"
    });
  });

  it("adds Picacg source favorites only after detail says it is not favorited", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const api = await import("@/modules/discover/api/discover-api");
    vi.mocked(api.fetchDiscoverPreviewItem).mockResolvedValue({
      module: "comic",
      source: "picacg",
      sourceItemId: "picacg-picacg-1",
      title: "Pica Item",
      tags: [],
      meta: {
        sourceFavorite: { favorited: false }
      }
    });
    vi.mocked(api.addDiscoverSourceFavorite).mockResolvedValue({
      source: "picacg",
      sourceItemId: "picacg-picacg-1",
      favorited: true
    });

    const { runDiscoverPreviewSourceFavoriteAction } = await import("@/modules/discover/services/discover-service");
    await expect(runDiscoverPreviewSourceFavoriteAction("comic", "picacg-picacg-1", "picacg")).resolves.toEqual({
      ok: true,
      message: "已加入来源收藏"
    });
    expect(api.fetchDiscoverPreviewItem).toHaveBeenCalledWith({
      module: "comic",
      source: "picacg",
      sourceItemId: "picacg-picacg-1"
    });
    expect(api.addDiscoverSourceFavorite).toHaveBeenCalledWith({
      module: "comic",
      source: "picacg",
      sourceItemId: "picacg-picacg-1"
    });
  });

  it("does not toggle Picacg source favorites when detail says it is already favorited", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const api = await import("@/modules/discover/api/discover-api");
    vi.mocked(api.fetchDiscoverPreviewItem).mockResolvedValue({
      module: "comic",
      source: "picacg",
      sourceItemId: "picacg-picacg-1",
      title: "Pica Item",
      tags: [],
      meta: {
        sourceFavorite: { favorited: true }
      }
    });

    const { runDiscoverPreviewSourceFavoriteAction } = await import("@/modules/discover/services/discover-service");
    await expect(runDiscoverPreviewSourceFavoriteAction("comic", "picacg-picacg-1", "picacg")).resolves.toEqual({
      ok: true,
      message: "已在来源收藏里"
    });
    expect(api.addDiscoverSourceFavorite).not.toHaveBeenCalled();
  });

  it("does not pretend unsupported sources can add source favorites", async () => {
    process.env.USE_BACKEND_MAIN_PATH = "true";
    const api = await import("@/modules/discover/api/discover-api");

    const { runDiscoverPreviewSourceFavoriteAction } = await import("@/modules/discover/services/discover-service");
    await expect(runDiscoverPreviewSourceFavoriteAction("comic", "mangadex-1", "mangadex")).resolves.toEqual({
      ok: false,
      message: "加入来源收藏失败：这个来源暂时不支持远端收藏"
    });
    expect(api.addDiscoverSourceFavorite).not.toHaveBeenCalled();
  });
});
