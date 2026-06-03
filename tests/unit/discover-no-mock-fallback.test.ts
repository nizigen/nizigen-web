import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/modules/discover/api/discover-api", () => ({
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
});
