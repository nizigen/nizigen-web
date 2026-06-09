import { describe, expect, it } from "vitest";
import { filterAndSortCards, getLibraryCardProgressText, getLibraryCardReadState, libraryCardMatchesSearchQuery, type LibraryCardVm } from "@/modules/library/services/library-service";

function comicCard(input: Partial<LibraryCardVm>): LibraryCardVm {
  return {
    id: input.id ?? "comic-1",
    module: "comic",
    title: input.title ?? "Comic",
    status: input.status ?? "in_progress",
    statusLabel: "在看",
    progressLabel: input.progressLabel ?? "0 章",
    updatedAt: "2026-06-05T00:00:00.000Z",
    ...input
  };
}

describe("library comic read filter state", () => {
  it("marks a comic unread only when a trusted total exists and progress is below it", () => {
    expect(getLibraryCardReadState(comicCard({ progressCurrent: 3, progressTotal: 10 }))).toBe("unread");
  });

  it("marks a comic read when progress reaches the trusted total", () => {
    expect(getLibraryCardReadState(comicCard({ progressCurrent: 10, progressTotal: 10 }))).toBe("read");
    expect(getLibraryCardReadState(comicCard({ progressCurrent: 12, progressTotal: 10 }))).toBe("read");
  });

  it("does not guess read state when total chapters are unknown", () => {
    expect(getLibraryCardReadState(comicCard({ progressCurrent: 106, progressTotal: undefined }))).toBeNull();
    expect(getLibraryCardReadState(comicCard({ progressCurrent: 106, progressTotal: 0 }))).toBeNull();
  });

  it("shows source progress as current reading position when total chapters are unknown", () => {
    expect(getLibraryCardProgressText(comicCard({ progressCurrent: 106, progressTotal: undefined, progressLabel: "106 章" }))).toBe("读到第 106 章");
  });

  it("keeps current over total text when a trusted total exists", () => {
    expect(getLibraryCardProgressText(comicCard({ progressCurrent: 6, progressTotal: 22, progressLabel: "6/22 章" }))).toBe("6/22");
  });

  it("matches local library search against title, author aliases, tags, and simplified/traditional variants", () => {
    const card = comicCard({
      title: "戀愛從「想要觸摸」開始",
      subtitle: "尾田榮一郎",
      tags: ["校園", "戀愛"],
      aliases: ["恋爱从想要触摸开始", "尾田荣一郎"]
    });

    expect(libraryCardMatchesSearchQuery(card, "恋爱")).toBe(true);
    expect(libraryCardMatchesSearchQuery(card, "校園")).toBe(true);
    expect(libraryCardMatchesSearchQuery(card, "尾田荣一郎")).toBe(true);
    expect(libraryCardMatchesSearchQuery(card, "不存在")).toBe(false);
  });

  it("can reverse folder ordering from newest-first to oldest-first without mutating cards", () => {
    const older = comicCard({ id: "older", title: "Older", updatedAt: "2026-06-01T00:00:00.000Z" });
    const newer = comicCard({ id: "newer", title: "Newer", updatedAt: "2026-06-06T00:00:00.000Z" });
    const input = [older, newer];

    expect(filterAndSortCards(input, "recent_updated", {}).map((card) => card.id)).toEqual(["newer", "older"]);
    expect(filterAndSortCards(input, "oldest_updated", {}).map((card) => card.id)).toEqual(["older", "newer"]);
    expect(input.map((card) => card.id)).toEqual(["older", "newer"]);
  });

  it("keeps API folder order when manual sorting is selected", () => {
    const first = comicCard({ id: "first", title: "B", updatedAt: "2026-06-06T00:00:00.000Z" });
    const second = comicCard({ id: "second", title: "A", updatedAt: "2026-06-01T00:00:00.000Z" });
    const input = [first, second];

    expect(filterAndSortCards(input, "manual", {}).map((card) => card.id)).toEqual(["first", "second"]);
    expect(input.map((card) => card.id)).toEqual(["first", "second"]);
  });
});
