import { describe, expect, it } from "vitest";
import { computeDateRangeLabel } from "@/modules/album/services/album-service";

describe("computeDateRangeLabel", () => {
  it("returns empty string for no items", () => {
    expect(computeDateRangeLabel([])).toBe("");
  });

  it("returns single date when all items have same date", () => {
    const items = [{ importedAt: "2025-03-15T00:00:00Z" }];
    expect(computeDateRangeLabel(items)).toContain("2025年3月15日");
  });

  it("returns range for multiple dates", () => {
    const items = [{ importedAt: "2024-01-05T00:00:00Z" }, { importedAt: "2025-12-20T00:00:00Z" }];
    const result = computeDateRangeLabel(items);
    expect(result).toContain("2024年1月5日");
    expect(result).toContain("2025年12月20日");
    expect(result).toContain(" - ");
  });

  it("skips items without importedAt", () => {
    const items = [{ importedAt: "2025-06-01T00:00:00Z" }, { importedAt: undefined }];
    expect(computeDateRangeLabel(items)).toContain("2025年6月1日");
  });
});
