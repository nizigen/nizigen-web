import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn()
}));

vi.mock("@/modules/detail/shared/api/detail-api", () => ({
  patchDetailProgress: vi.fn()
}));

describe("comic reading progress action", () => {
  afterEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it("sends page, maxPage and the chapter id as readEpisodes when reading a chapter", async () => {
    vi.stubEnv("USE_BACKEND_MAIN_PATH", "true");
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const { submitComicReadingProgressAction } = await import("@/app/detail/actions");

    vi.mocked(detailApi.patchDetailProgress).mockResolvedValue({ id: "progress-id", updatedAt: "2026-06-06T08:00:00.000Z" });

    const result = await submitComicReadingProgressAction({
      module: "comic",
      id: "local-comic-id",
      current: 7,
      page: 3,
      maxPage: 18,
      chapterId: "chapter-007",
      expectedUpdatedAt: "2026-06-06T07:59:00.000Z"
    });

    expect(result.ok).toBe(true);
    expect(detailApi.patchDetailProgress).toHaveBeenCalledWith("comic", "local-comic-id", {
      current: 7,
      unit: "章",
      status: "in_progress",
      expectedUpdatedAt: "2026-06-06T07:59:00.000Z",
      page: 3,
      maxPage: 18,
      readEpisodes: ["chapter-007"]
    });
  });

  it("keeps backward compatible form progress payload without the new fields", async () => {
    vi.stubEnv("USE_BACKEND_MAIN_PATH", "true");
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const { submitDetailProgressAction } = await import("@/app/detail/actions");

    vi.mocked(detailApi.patchDetailProgress).mockResolvedValue({ id: "progress-id", updatedAt: "2026-06-06T08:00:00.000Z" });

    const formData = new FormData();
    formData.set("module", "comic");
    formData.set("id", "local-comic-id");
    formData.set("unit", "章");
    formData.set("status", "in_progress");
    formData.set("current", "5");
    formData.set("expectedUpdatedAt", "2026-06-06T07:59:00.000Z");

    await submitDetailProgressAction({ ok: false, message: "" }, formData);

    const payload = vi.mocked(detailApi.patchDetailProgress).mock.calls[0]?.[2];
    expect(payload).toMatchObject({ current: 5, unit: "章", status: "in_progress" });
    expect(payload).not.toHaveProperty("page");
    expect(payload).not.toHaveProperty("maxPage");
    expect(payload).not.toHaveProperty("readEpisodes");
  });

  it("formats reading progress failures in user language without raw codes", async () => {
    vi.stubEnv("USE_BACKEND_MAIN_PATH", "true");
    const { ApiClientError } = await import("@/lib/api/client");
    const detailApi = await import("@/modules/detail/shared/api/detail-api");
    const { submitComicReadingProgressAction } = await import("@/app/detail/actions");

    vi.mocked(detailApi.patchDetailProgress).mockRejectedValue(new ApiClientError(409, "OPTIMISTIC_LOCK_CONFLICT", "OPTIMISTIC_LOCK_CONFLICT"));

    const result = await submitComicReadingProgressAction({
      module: "comic",
      id: "local-comic-id",
      current: 1,
      page: 1,
      maxPage: 10,
      chapterId: "chapter-001"
    });

    expect(result.ok).toBe(false);
    expect(result.message.startsWith("阅读进度保存失败")).toBe(true);
  });
});
