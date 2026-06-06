import type { ComicChapterManifest } from "@/modules/comic/api/comic-api";

export type ReaderMode = "vertical" | "horizontal";
export type ReaderDirection = "ltr" | "rtl";

export type ReaderPreferences = {
  mode: ReaderMode;
  direction: ReaderDirection;
};

export const DEFAULT_READER_PREFERENCES: ReaderPreferences = {
  mode: "vertical",
  direction: "ltr"
};

export const READER_PREFERENCES_STORAGE_KEY = "comic-reader-preferences";

export type ReaderPage = {
  index: number;
  imageUrl: string;
};

/**
 * Maps a chapter manifest into an ordered list of reader pages (sorted by page index).
 * The viewer renders each `imageUrl` directly via `<img>` — they already point at the
 * owner-scoped streaming proxy, never the source site.
 */
export function manifestToReaderPages(manifest: ComicChapterManifest): ReaderPage[] {
  return [...manifest.pages]
    .sort((a, b) => a.index - b.index)
    .map((page) => ({ index: page.index, imageUrl: page.imageUrl }));
}

/**
 * In horizontal paged mode, RTL flips the visual order of pages (right-to-left manga).
 * Vertical mode always reads top-to-bottom regardless of direction.
 */
export function orderPagesForDisplay(pages: ReaderPage[], mode: ReaderMode, direction: ReaderDirection): ReaderPage[] {
  if (mode === "horizontal" && direction === "rtl") {
    return [...pages].reverse();
  }
  return pages;
}

export function toggleReaderMode(mode: ReaderMode): ReaderMode {
  return mode === "vertical" ? "horizontal" : "vertical";
}

export function toggleReaderDirection(direction: ReaderDirection): ReaderDirection {
  return direction === "ltr" ? "rtl" : "ltr";
}

function isReaderMode(value: unknown): value is ReaderMode {
  return value === "vertical" || value === "horizontal";
}

function isReaderDirection(value: unknown): value is ReaderDirection {
  return value === "ltr" || value === "rtl";
}

export function parseReaderPreferences(raw: string | null): ReaderPreferences {
  if (!raw) {
    return DEFAULT_READER_PREFERENCES;
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") {
      return DEFAULT_READER_PREFERENCES;
    }
    const candidate = parsed as Record<string, unknown>;
    return {
      mode: isReaderMode(candidate.mode) ? candidate.mode : DEFAULT_READER_PREFERENCES.mode,
      direction: isReaderDirection(candidate.direction) ? candidate.direction : DEFAULT_READER_PREFERENCES.direction
    };
  } catch {
    return DEFAULT_READER_PREFERENCES;
  }
}
