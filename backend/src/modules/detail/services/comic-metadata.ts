function isRecord(input: unknown): input is Record<string, unknown> {
  return Boolean(input && typeof input === "object" && !Array.isArray(input));
}

function readPositiveNumber(input: unknown): number | null {
  return typeof input === "number" && Number.isFinite(input) && input > 0 ? input : null;
}

export function readComicTotalChapters(metadata: unknown): number | null {
  if (!isRecord(metadata)) {
    return null;
  }

  const chapters = metadata.chapters;
  if (isRecord(chapters)) {
    const total = readPositiveNumber(chapters.total);
    if (total !== null) {
      return total;
    }
  }

  const chapterCount = readPositiveNumber(metadata.chapterCount);
  if (chapterCount !== null) {
    return chapterCount;
  }

  const totalChapters = readPositiveNumber(metadata.totalChapters);
  if (totalChapters !== null) {
    return totalChapters;
  }

  return null;
}
