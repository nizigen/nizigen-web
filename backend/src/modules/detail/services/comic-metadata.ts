function isRecord(input: unknown): input is Record<string, unknown> {
  return Boolean(input && typeof input === "object" && !Array.isArray(input));
}

function readPositiveNumber(input: unknown): number | null {
  return typeof input === "number" && Number.isFinite(input) && input > 0 ? input : null;
}

function readNestedPositiveNumber(input: unknown, key: string): number | null {
  if (!isRecord(input)) {
    return null;
  }
  return readPositiveNumber(input[key]);
}

export function isGenericComicReadEntryTitle(input: unknown): boolean {
  return typeof input === "string" && /^(?:开始阅读|開始閱讀|立即阅读|立即閱讀|开始看|開始看|阅读|閱讀|start reading|read now)$/i.test(input.trim());
}

export function hasGenericComicChapterPlaceholder(metadata: unknown): boolean {
  if (!isRecord(metadata) || !isRecord(metadata.chapters)) {
    return false;
  }
  const chapters = metadata.chapters;
  const items = Array.isArray(chapters.items) ? chapters.items : [];
  if (readPositiveNumber(chapters.total) !== 1 || items.length !== 1 || !isRecord(items[0])) {
    return false;
  }
  return isGenericComicReadEntryTitle(items[0].title);
}

export function readComicSourceProgressCurrent(metadata: unknown): number | null {
  if (!isRecord(metadata)) {
    return null;
  }
  return readNestedPositiveNumber(metadata.sourceProgress, "current");
}

export function readComicSourceProgress(metadata: unknown): { current: number; unit: string; chapterTitle?: string | null; chapterId?: string | null; updatedAt?: string | null } | null {
  if (!isRecord(metadata) || !isRecord(metadata.sourceProgress)) {
    return null;
  }
  const current = readPositiveNumber(metadata.sourceProgress.current);
  if (current === null) {
    return null;
  }
  return {
    current,
    unit: typeof metadata.sourceProgress.unit === "string" && metadata.sourceProgress.unit.trim() ? metadata.sourceProgress.unit.trim() : "章",
    chapterTitle: typeof metadata.sourceProgress.chapterTitle === "string" ? metadata.sourceProgress.chapterTitle : null,
    chapterId: typeof metadata.sourceProgress.chapterId === "string" ? metadata.sourceProgress.chapterId : null,
    updatedAt: typeof metadata.sourceProgress.updatedAt === "string" ? metadata.sourceProgress.updatedAt : null
  };
}

function hasSourceProgressOnlyChapterTotal(metadata: Record<string, unknown>, cachedTotal: number): boolean {
  if (!isRecord(metadata.chapters)) {
    return false;
  }
  const items = Array.isArray(metadata.chapters.items) ? metadata.chapters.items : [];
  const sourceCurrent = readComicSourceProgressCurrent(metadata);
  return (
    items.length === 0 &&
    sourceCurrent !== null &&
    cachedTotal === sourceCurrent &&
    readPositiveNumber(metadata.chapterCount) === null &&
    readPositiveNumber(metadata.totalChapters) === null
  );
}

export function readComicTotalChapters(metadata: unknown): number | null {
  if (!isRecord(metadata)) {
    return null;
  }

  const candidates: number[] = [];
  const chapters = metadata.chapters;
  const cachedTotal = readNestedPositiveNumber(chapters, "total");
  if (cachedTotal !== null && !hasGenericComicChapterPlaceholder(metadata) && !hasSourceProgressOnlyChapterTotal(metadata, cachedTotal)) {
    candidates.push(cachedTotal);
  }

  const chapterCount = readPositiveNumber(metadata.chapterCount);
  if (chapterCount !== null) {
    candidates.push(chapterCount);
  }

  const totalChapters = readPositiveNumber(metadata.totalChapters);
  if (totalChapters !== null) {
    candidates.push(totalChapters);
  }

  return candidates.length > 0 ? Math.max(...candidates) : null;
}
