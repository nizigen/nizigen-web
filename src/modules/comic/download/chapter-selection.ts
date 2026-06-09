export type DownloadableChapterInput = {
  sort: number;
  title?: string | null;
  sourceChapterId?: string | null;
  synthetic?: boolean;
};

export type DownloadableChapterOption = {
  id: string;
  sort: number;
  label: string;
};

function chapterLabel(sort: number, unit: string, title?: string | null): string {
  const base = `第 ${sort} ${unit}`;
  const trimmedTitle = title?.trim();
  if (!trimmedTitle || trimmedTitle === base) {
    return base;
  }
  return `${base} · ${trimmedTitle}`;
}

export function getDownloadableChapterOptions(
  chapters: readonly DownloadableChapterInput[],
  unit = "话"
): DownloadableChapterOption[] {
  const seen = new Set<string>();
  const options: DownloadableChapterOption[] = [];

  for (const chapter of chapters) {
    const id = chapter.sourceChapterId?.trim();
    if (!id || chapter.synthetic || seen.has(id)) {
      continue;
    }
    seen.add(id);
    options.push({
      id,
      sort: chapter.sort,
      label: chapterLabel(chapter.sort, unit, chapter.title)
    });
  }

  return options;
}
