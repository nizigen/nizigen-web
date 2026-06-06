import { describe, expect, it } from "vitest";
import { formatSourceFavoriteErrorMessage } from "@/modules/library/services/source-favorite-errors";

describe("source favorite error messages", () => {
  it("does not expose source fetch implementation codes", () => {
    expect(formatSourceFavoriteErrorMessage("SEARCH_FAILED")).toBe("来源暂时返回异常，稍后再试。");
    expect(formatSourceFavoriteErrorMessage("FAVORITES_FETCH_FAILED")).toBe("来源暂时返回异常，稍后再试。");
  });

  it("shows account and network failures in user language", () => {
    expect(formatSourceFavoriteErrorMessage("HTTP_401")).toBe("需要重新登录这个来源账号。");
    expect(formatSourceFavoriteErrorMessage("NETWORK_FAILED")).toBe("来源网络暂时不稳定，稍后再试。");
  });

  it("falls back to a generic source favorite message", () => {
    expect(formatSourceFavoriteErrorMessage("P2002")).toBe("来源收藏暂时不可用，稍后再试。");
  });
});
