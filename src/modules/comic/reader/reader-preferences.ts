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

export type ReaderImageFavoriteDraft = {
  itemId: string;
  chapterId: string;
  chapterNumber: number;
  pageIndex: number;
  imageUrl: string;
  source?: string;
  sourceItemId?: string;
};

export type ReaderChapterForNavigation = {
  sort: number;
  title: string;
  sourceChapterId?: string | null;
};

export type ReaderChapterNavItem = {
  href: string;
  title: string;
  chapterNumber: number;
};

export type ReaderChapterNavigation = {
  previous: ReaderChapterNavItem | null;
  next: ReaderChapterNavItem | null;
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

export function buildReaderImageFavoriteDraft(input: {
  itemId: string;
  chapterId: string;
  chapterNumber: number;
  page: ReaderPage | null | undefined;
  source?: string;
  sourceItemId?: string;
}): ReaderImageFavoriteDraft | null {
  if (!input.page) {
    return null;
  }
  return {
    itemId: input.itemId,
    chapterId: input.chapterId,
    chapterNumber: input.chapterNumber,
    pageIndex: input.page.index,
    imageUrl: input.page.imageUrl,
    ...(input.source ? { source: input.source } : {}),
    ...(input.sourceItemId ? { sourceItemId: input.sourceItemId } : {})
  };
}

export function toggleReaderMode(mode: ReaderMode): ReaderMode {
  return mode === "vertical" ? "horizontal" : "vertical";
}

export function toggleReaderDirection(direction: ReaderDirection): ReaderDirection {
  return direction === "ltr" ? "rtl" : "ltr";
}

function buildReaderHref(input: {
  itemId: string;
  source: string;
  sourceItemId: string;
  chapterId: string;
  chapterNumber: number;
}): string {
  const query = new URLSearchParams({
    source: input.source,
    sourceItemId: input.sourceItemId,
    chapter: String(input.chapterNumber)
  });
  return `/reader/comic/${encodeURIComponent(input.itemId)}/${encodeURIComponent(input.chapterId)}?${query.toString()}`;
}

export function buildLocalReaderHref(input: { itemId: string; chapterId: string; chapterNumber?: number }): string {
  const base = `/reader/comic/${encodeURIComponent(input.itemId)}/${encodeURIComponent(input.chapterId)}`;
  if (!input.chapterNumber || !Number.isFinite(input.chapterNumber) || input.chapterNumber <= 0) {
    return base;
  }
  const query = new URLSearchParams({ chapter: String(input.chapterNumber) });
  return `${base}?${query.toString()}`;
}

function toNavigationItem(input: {
  itemId: string;
  source: string;
  sourceItemId: string;
  chapter: ReaderChapterForNavigation | null;
}): ReaderChapterNavItem | null {
  if (!input.chapter?.sourceChapterId) {
    return null;
  }
  return {
    href: buildReaderHref({
      itemId: input.itemId,
      source: input.source,
      sourceItemId: input.sourceItemId,
      chapterId: input.chapter.sourceChapterId,
      chapterNumber: input.chapter.sort
    }),
    title: input.chapter.title,
    chapterNumber: input.chapter.sort
  };
}

export function buildReaderChapterNavigation(input: {
  itemId: string;
  source: string;
  sourceItemId: string;
  currentChapterId: string;
  currentChapterNumber: number;
  chapters: ReaderChapterForNavigation[];
}): ReaderChapterNavigation {
  const chapters = [...input.chapters]
    .filter((chapter) => chapter.sourceChapterId)
    .sort((left, right) => left.sort - right.sort);
  const currentIndex = chapters.findIndex((chapter) => chapter.sourceChapterId === input.currentChapterId);
  const currentNumberIndex =
    currentIndex >= 0 ? currentIndex : chapters.findIndex((chapter) => chapter.sort === input.currentChapterNumber);
  if (currentNumberIndex < 0) {
    return { previous: null, next: null };
  }
  return {
    previous: toNavigationItem({ ...input, chapter: chapters[currentNumberIndex - 1] ?? null }),
    next: toNavigationItem({ ...input, chapter: chapters[currentNumberIndex + 1] ?? null })
  };
}

function toLocalNavigationItem(input: {
  itemId: string;
  chapter: ReaderChapterForNavigation | null;
}): ReaderChapterNavItem | null {
  if (!input.chapter?.sourceChapterId) {
    return null;
  }
  return {
    href: buildLocalReaderHref({
      itemId: input.itemId,
      chapterId: input.chapter.sourceChapterId,
      chapterNumber: input.chapter.sort
    }),
    title: input.chapter.title,
    chapterNumber: input.chapter.sort
  };
}

export function buildLocalReaderChapterNavigation(input: {
  itemId: string;
  currentChapterId: string;
  currentChapterNumber: number;
  chapters: ReaderChapterForNavigation[];
}): ReaderChapterNavigation {
  const chapters = [...input.chapters]
    .filter((chapter) => chapter.sourceChapterId)
    .sort((left, right) => left.sort - right.sort);
  const currentIndex = chapters.findIndex((chapter) => chapter.sourceChapterId === input.currentChapterId);
  const currentNumberIndex =
    currentIndex >= 0 ? currentIndex : chapters.findIndex((chapter) => chapter.sort === input.currentChapterNumber);
  if (currentNumberIndex < 0) {
    return { previous: null, next: null };
  }
  return {
    previous: toLocalNavigationItem({ itemId: input.itemId, chapter: chapters[currentNumberIndex - 1] ?? null }),
    next: toLocalNavigationItem({ itemId: input.itemId, chapter: chapters[currentNumberIndex + 1] ?? null })
  };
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
