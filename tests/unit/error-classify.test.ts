import { describe, expect, it } from "vitest";
import { classifyError } from "@/lib/errors/classify";

describe("classifyError", () => {
  it("classifies forbidden owner scope", () => {
    expect(classifyError(new Error("FORBIDDEN_OWNER_SCOPE"))).toBe("forbidden");
  });

  it("classifies network errors", () => {
    expect(classifyError(new Error("Network timeout"))).toBe("network");
    expect(classifyError("network unavailable")).toBe("network");
  });

  it("classifies not found", () => {
    expect(classifyError(new Error("Item not found"))).toBe("not_found");
  });

  it("falls back to unknown", () => {
    expect(classifyError(123)).toBe("unknown");
  });
});
