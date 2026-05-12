import { describe, expect, it, vi } from "vitest";
import { runSaveWithSingleRetry } from "@/hooks/useAutoSaveField";

describe("useAutoSaveField helper", () => {
  it("succeeds without retry when first save succeeds", async () => {
    const onSave = vi.fn().mockResolvedValue({ ok: true });
    const result = await runSaveWithSingleRetry(onSave, "hello");
    expect(result).toEqual({ ok: true, retried: false });
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("retries once when first call throws and second succeeds", async () => {
    const onSave = vi.fn().mockRejectedValueOnce(new Error("network")).mockResolvedValueOnce({ ok: true });
    const result = await runSaveWithSingleRetry(onSave, "hello");
    expect(result).toEqual({ ok: true, retried: true });
    expect(onSave).toHaveBeenCalledTimes(2);
  });

  it("returns error when both attempts fail", async () => {
    const onSave = vi.fn().mockResolvedValue({ ok: false, message: "BAD_REQUEST" });
    const result = await runSaveWithSingleRetry(onSave, "hello");
    expect(result).toEqual({ ok: false, retried: true, message: "BAD_REQUEST" });
    expect(onSave).toHaveBeenCalledTimes(2);
  });

  it("returns network error when retry throws", async () => {
    const onSave = vi.fn().mockRejectedValue(new Error("network"));
    const result = await runSaveWithSingleRetry(onSave, "hello");
    expect(result).toEqual({ ok: false, retried: true, message: "网络错误" });
    expect(onSave).toHaveBeenCalledTimes(2);
  });
});