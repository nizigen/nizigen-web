import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  clearDetailMomentDraft,
  getDetailMomentDraft,
  getDetailMomentDraftKey,
  saveDetailMomentDraft
} from "@/modules/detail/local/detail-moment-drafts";
import {
  detailOfflineSnapshotsKey,
  getDetailOfflineSnapshot,
  getDetailOfflineSnapshots,
  recordDetailOfflineSnapshot
} from "@/modules/detail/local/detail-offline-snapshots";
import { getRecentDetailVisits, recordRecentDetailVisit } from "@/modules/detail/local/recent-detail-visits";
import { clearLocalStore, getLocalStoreSnapshot, getLocalValue, removeLocalValue, setLocalValue } from "@/storage/local/local-store";

function createStorageStub(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => Array.from(values.keys())[index] ?? null,
    removeItem: (key) => values.delete(key),
    setItem: (key, value) => {
      values.set(key, value);
    }
  };
}

describe("local store", () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: { localStorage: createStorageStub() }
    });
  });

  afterEach(() => {
    clearLocalStore();
    if (originalWindow === undefined) {
      Reflect.deleteProperty(globalThis, "window");
      return;
    }
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: originalWindow
    });
  });

  it("persists managed values into browser localStorage", () => {
    setLocalValue("settings:test", { theme: "dark" });

    expect(window.localStorage.getItem("settings:test")).toBe(JSON.stringify({ theme: "dark" }));
    expect(getLocalValue("settings:test", { theme: "light" })).toEqual({ theme: "dark" });
    expect(getLocalStoreSnapshot()).toMatchObject({
      "settings:test": { theme: "dark" }
    });
  });

  it("removes browser values from managed snapshots", () => {
    setLocalValue("settings:test", { theme: "dark" });
    removeLocalValue("settings:test");

    expect(window.localStorage.getItem("settings:test")).toBeNull();
    expect(getLocalValue("settings:test", { theme: "light" })).toEqual({ theme: "light" });
    expect(getLocalStoreSnapshot()).not.toHaveProperty("settings:test");
  });

  it("keeps recent detail visits in browser localStorage", () => {
    recordRecentDetailVisit({ id: "anime-1", module: "anime", title: "First Anime" }, new Date("2026-06-01T01:00:00.000Z"));
    recordRecentDetailVisit({ id: "comic-1", module: "comic", title: "Comic" }, new Date("2026-06-01T02:00:00.000Z"));
    recordRecentDetailVisit({ id: "anime-1", module: "anime", title: "First Anime" }, new Date("2026-06-01T03:00:00.000Z"));

    expect(getRecentDetailVisits()).toEqual([
      {
        id: "anime-1",
        module: "anime",
        title: "First Anime",
        visitedAt: "2026-06-01T03:00:00.000Z"
      },
      {
        id: "comic-1",
        module: "comic",
        title: "Comic",
        visitedAt: "2026-06-01T02:00:00.000Z"
      }
    ]);
    expect(getLocalStoreSnapshot()).toHaveProperty("detail:recent-visits");
  });

  it("persists and clears detail moment drafts", () => {
    const saved = saveDetailMomentDraft(
      "anime",
      "anime-1",
      {
        contentText: "  draft line",
        selectedEpisode: " 6 ",
        syncToCircle: true
      },
      new Date("2026-06-01T04:00:00.000Z")
    );

    expect(saved).toEqual({
      contentText: "draft line",
      selectedEpisode: "6",
      syncToCircle: true,
      updatedAt: "2026-06-01T04:00:00.000Z"
    });
    expect(getDetailMomentDraft("anime", "anime-1")).toEqual(saved);
    expect(getLocalStoreSnapshot()).toHaveProperty(getDetailMomentDraftKey("anime", "anime-1"));

    clearDetailMomentDraft("anime", "anime-1");
    expect(getDetailMomentDraft("anime", "anime-1")).toBeNull();
  });

  it("records detail offline snapshots in recency order", () => {
    recordDetailOfflineSnapshot(
      {
        id: "anime-1",
        module: "anime",
        title: "  First Anime  ",
        subtitle: "  副标题  ",
        coverUrl: "  https://example.test/cover.jpg  ",
        status: "in_progress",
        progressSummary: "  6/12 episode  ",
        score: 8.5,
        favorite: true,
        summary: "  核心简介  "
      },
      new Date("2026-06-01T05:00:00.000Z")
    );
    recordDetailOfflineSnapshot(
      {
        id: "comic-1",
        module: "comic",
        title: "Comic",
        status: "",
        progressSummary: "",
        favorite: false
      },
      new Date("2026-06-01T06:00:00.000Z")
    );

    expect(getDetailOfflineSnapshots()).toEqual([
      {
        id: "comic-1",
        module: "comic",
        title: "Comic",
        status: "unknown",
        progressSummary: "未记录",
        favorite: false,
        updatedAt: "2026-06-01T06:00:00.000Z"
      },
      {
        id: "anime-1",
        module: "anime",
        title: "First Anime",
        subtitle: "副标题",
        coverUrl: "https://example.test/cover.jpg",
        status: "in_progress",
        progressSummary: "6/12 episode",
        score: 8.5,
        favorite: true,
        summary: "核心简介",
        updatedAt: "2026-06-01T05:00:00.000Z"
      }
    ]);
    expect(getDetailOfflineSnapshot("anime", "anime-1")?.summary).toBe("核心简介");
    expect(getLocalStoreSnapshot()).toHaveProperty(detailOfflineSnapshotsKey);
  });
});
