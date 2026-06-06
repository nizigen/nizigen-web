import { describe, expect, it } from "vitest";
import { getComicSourceCatalogEntry, supportsComicSourceFavoriteFolders } from "@/modules/discover/core/comic-source-catalog";

describe("comic source catalog favorite folder capability", () => {
  it("exposes remote favorite folder management only for supported sources", () => {
    expect(supportsComicSourceFavoriteFolders("jm")).toBe(true);
    expect(getComicSourceCatalogEntry("jm")?.features?.favoriteFolders).toBe(true);
    expect(supportsComicSourceFavoriteFolders("ehentai")).toBe(false);
    expect(supportsComicSourceFavoriteFolders("copy-manga")).toBe(false);
  });
});
