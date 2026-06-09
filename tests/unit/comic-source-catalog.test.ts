import { describe, expect, it } from "vitest";
import {
  getComicSourceCatalogEntry,
  supportsComicSourceFavoriteFolders,
  supportsComicSourceImageReading
} from "@/modules/discover/core/comic-source-catalog";

describe("comic source catalog favorite folder capability", () => {
  it("exposes remote favorite folder management only for supported sources", () => {
    expect(supportsComicSourceFavoriteFolders("jm")).toBe(true);
    expect(supportsComicSourceFavoriteFolders("komiic")).toBe(true);
    expect(supportsComicSourceFavoriteFolders("wnacg")).toBe(true);
    expect(getComicSourceCatalogEntry("jm")?.features?.favoriteFolders).toBe(true);
    expect(getComicSourceCatalogEntry("komiic")?.features?.favoriteFolders).toBe(true);
    expect(getComicSourceCatalogEntry("wnacg")?.features?.favoriteFolders).toBe(true);
    expect(supportsComicSourceFavoriteFolders("ehentai")).toBe(false);
    expect(supportsComicSourceFavoriteFolders("copy-manga")).toBe(false);
  });

  it("exposes image reading only for sources wired to the reader proxy", () => {
    expect(supportsComicSourceImageReading("mangadex")).toBe(true);
    expect(supportsComicSourceImageReading("copy-manga")).toBe(true);
    expect(supportsComicSourceImageReading("nhentai")).toBe(true);
    expect(supportsComicSourceImageReading("picacg")).toBe(true);
    expect(supportsComicSourceImageReading("baozi")).toBe(true);
    expect(supportsComicSourceImageReading("ehentai")).toBe(true);
    expect(supportsComicSourceImageReading("komiic")).toBe(true);
    expect(supportsComicSourceImageReading("manhuagui")).toBe(true);
    expect(supportsComicSourceImageReading("hot-manga")).toBe(true);
    expect(supportsComicSourceImageReading("manwaba")).toBe(true);
    expect(supportsComicSourceImageReading("wnacg")).toBe(true);
    expect(supportsComicSourceImageReading("hitomi")).toBe(true);
    expect(supportsComicSourceImageReading("ykmh")).toBe(true);
    expect(supportsComicSourceImageReading("zaimanhua")).toBe(true);
    expect(supportsComicSourceImageReading("jcomic")).toBe(true);
    expect(supportsComicSourceImageReading("mh1234")).toBe(true);
    expect(supportsComicSourceImageReading("hcomic")).toBe(true);
    expect(supportsComicSourceImageReading("happy")).toBe(true);
    expect(supportsComicSourceImageReading("manhuaren")).toBe(true);
    expect(supportsComicSourceImageReading("mxs")).toBe(true);
    expect(supportsComicSourceImageReading("goda")).toBe(true);
    expect(supportsComicSourceImageReading("mh18")).toBe(true);
    expect(supportsComicSourceImageReading("ikmmh")).toBe(true);
    expect(supportsComicSourceImageReading("ccc")).toBe(false);
    expect(supportsComicSourceImageReading("jm")).toBe(false);
  });

  it("keeps Manwaba source favorites hidden until remote favorites are wired", () => {
    const manwaba = getComicSourceCatalogEntry("manwaba");

    expect(manwaba?.features?.detail).toBe(true);
    expect(manwaba?.features?.chapters).toBe(true);
    expect(manwaba?.features?.images).toBe(true);
    expect(manwaba?.features?.favorites).toBeUndefined();
    expect(manwaba?.enabledByDefault).toBe(false);
  });

  it("exposes ZaiManhua favorites, chapters, and image reading", () => {
    const zaimanhua = getComicSourceCatalogEntry("zaimanhua");

    expect(zaimanhua?.features?.favorites).toBe(true);
    expect(zaimanhua?.features?.favoriteList).toBe(true);
    expect(zaimanhua?.features?.detail).toBe(true);
    expect(zaimanhua?.features?.chapters).toBe(true);
    expect(zaimanhua?.features?.images).toBe(true);
  });

  it("exposes CCC favorites and chapters without image reading", () => {
    const ccc = getComicSourceCatalogEntry("ccc");

    expect(ccc?.features?.favorites).toBe(true);
    expect(ccc?.features?.favoriteList).toBe(true);
    expect(ccc?.features?.detail).toBe(true);
    expect(ccc?.features?.chapters).toBe(true);
    expect(ccc?.features?.images).toBeUndefined();
  });

  it("exposes IKMMH favorites, chapters, and image reading", () => {
    const ikmmh = getComicSourceCatalogEntry("ikmmh");

    expect(ikmmh?.features?.favorites).toBe(true);
    expect(ikmmh?.features?.favoriteList).toBe(true);
    expect(ikmmh?.features?.detail).toBe(true);
    expect(ikmmh?.features?.chapters).toBe(true);
    expect(ikmmh?.features?.images).toBe(true);
  });

  it("keeps favorite badges implementation-driven for recently connected sources", () => {
    const hotManga = getComicSourceCatalogEntry("hot-manga");
    const komiic = getComicSourceCatalogEntry("komiic");
    const wnacg = getComicSourceCatalogEntry("wnacg");
    const manhuagui = getComicSourceCatalogEntry("manhuagui");

    expect(hotManga?.features?.favorites).toBe(true);
    expect(hotManga?.features?.favoriteList).toBe(true);
    expect(hotManga?.features?.detail).toBe(true);
    expect(hotManga?.features?.chapters).toBe(true);
    expect(hotManga?.features?.images).toBe(true);
    expect(komiic?.features?.favorites).toBe(true);
    expect(komiic?.features?.favoriteList).toBe(true);
    expect(komiic?.features?.favoriteFolders).toBe(true);
    expect(wnacg?.features?.favorites).toBe(true);
    expect(wnacg?.features?.favoriteList).toBe(true);
    expect(wnacg?.features?.favoriteFolders).toBe(true);
    expect(manhuagui?.features?.favorites).toBeUndefined();
    expect(manhuagui?.features?.favoriteList).toBeUndefined();
  });
});
