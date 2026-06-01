import { afterEach, beforeEach, describe, expect, it } from "vitest";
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
});
