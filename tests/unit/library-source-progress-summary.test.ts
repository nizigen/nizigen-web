import { describe, expect, it } from "vitest";
import { getSourceProgressSummaryFromMeta, hasSourceProgressMeta } from "@/modules/library/services/source-progress-summary";

describe("source progress summary", () => {
  it("shows current source progress as reading position", () => {
    expect(getSourceProgressSummaryFromMeta({ sourceProgress: { current: 106, unit: "章" } })).toBe("来源读到第 106 章");
  });

  it("uses the synced chapter title when present", () => {
    expect(getSourceProgressSummaryFromMeta({ sourceProgress: { current: 7, unit: "章", chapterTitle: "第 7 话" } })).toBe("来源读到：第 7 话");
  });

  it("ignores missing or invalid source progress", () => {
    expect(getSourceProgressSummaryFromMeta({})).toBeNull();
    expect(getSourceProgressSummaryFromMeta({ sourceProgress: { current: 0, unit: "章" } })).toBeNull();
  });

  it("reports whether source progress can be synced", () => {
    expect(hasSourceProgressMeta({ sourceProgress: { current: 12, unit: "章" } })).toBe(true);
    expect(hasSourceProgressMeta({ sourceProgress: { current: 0, unit: "章" } })).toBe(false);
  });
});
