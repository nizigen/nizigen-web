export type CalendarScheduleMeta = {
  occurAt: string;
  episodeNumber?: number;
  episodeLabel?: string;
  provider?: string;
  recurrence?: string;
};

export type ComicChapterUpdateSummary = {
  occurAt: string;
  episodeLabel?: string;
  provider?: string;
};

export type CalendarScheduleMetaOptions = {
  sourceUpdates?: boolean;
};

function isRecord(input: unknown): input is Record<string, unknown> {
  return Boolean(input && typeof input === "object" && !Array.isArray(input));
}

function isIsoDateTime(input: string): boolean {
  const parsed = Date.parse(input);
  return Number.isFinite(parsed);
}

function readScheduleRecord(input: unknown): CalendarScheduleMeta | null {
  if (!isRecord(input) || typeof input.occurAt !== "string" || !isIsoDateTime(input.occurAt)) {
    return null;
  }

  return {
    occurAt: input.occurAt,
    episodeNumber: typeof input.episodeNumber === "number" ? input.episodeNumber : undefined,
    episodeLabel: typeof input.episodeLabel === "string" ? input.episodeLabel : undefined,
    provider: typeof input.provider === "string" ? input.provider : undefined,
    ...(typeof input.recurrence === "string" ? { recurrence: input.recurrence } : {})
  };
}

function normalizeDateTime(input: unknown): string | null {
  if (typeof input !== "string" || !input.trim()) {
    return null;
  }
  const raw = input.trim();
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00.000Z` : raw;
  if (!isIsoDateTime(normalized)) {
    return null;
  }
  return new Date(normalized).toISOString();
}

function readTrimmedString(input: unknown): string | null {
  return typeof input === "string" && input.trim() ? input.trim() : null;
}

function readChapterUpdateLabel(input: Record<string, unknown>): string | undefined {
  const normalized = isRecord(input.titleNormalized)
    ? readTrimmedString(input.titleNormalized.label)
    : null;
  return normalized ?? readTrimmedString(input.title) ?? readTrimmedString(input.number) ?? undefined;
}

export function summarizeComicChapterUpdates(meta: unknown): ComicChapterUpdateSummary | null {
  if (!isRecord(meta) || !isRecord(meta.chapters) || !Array.isArray(meta.chapters.items)) {
    return null;
  }

  let latest: ComicChapterUpdateSummary | null = null;
  for (const raw of meta.chapters.items) {
    if (!isRecord(raw)) {
      continue;
    }
    const occurAt = normalizeDateTime(raw.updatedAt);
    if (!occurAt) {
      continue;
    }
    if (!latest || Date.parse(occurAt) > Date.parse(latest.occurAt)) {
      latest = {
        occurAt,
        episodeLabel: readChapterUpdateLabel(raw),
        provider: readTrimmedString(meta.chapters.source) ?? readTrimmedString(meta.sourceProvider) ?? undefined
      };
    }
  }

  return latest;
}

function readTopLevelComicUpdateRecord(meta: Record<string, unknown>): CalendarScheduleMeta | null {
  const occurAt =
    normalizeDateTime(meta.datetimeUpdated) ??
    normalizeDateTime(meta.updatedAt) ??
    normalizeDateTime(meta.uploadedAt);
  if (!occurAt) {
    return null;
  }

  return {
    occurAt,
    episodeLabel:
      readTrimmedString(meta.lastChapter) ??
      readTrimmedString(meta.latestChapterName) ??
      readTrimmedString(meta.latestChapter) ??
      undefined,
    provider: readTrimmedString(meta.sourceProvider) ?? undefined
  };
}

function readComicUpdateRecord(meta: Record<string, unknown>): CalendarScheduleMeta | null {
  const candidates = [
    readTopLevelComicUpdateRecord(meta),
    summarizeComicChapterUpdates(meta)
  ].filter((item): item is CalendarScheduleMeta => Boolean(item));

  return candidates.sort((a, b) => Date.parse(b.occurAt) - Date.parse(a.occurAt))[0] ?? null;
}

export function readCalendarScheduleMeta(
  meta: unknown,
  options: CalendarScheduleMetaOptions = {}
): CalendarScheduleMeta | null {
  if (!isRecord(meta)) {
    return null;
  }

  return readScheduleRecord(meta.nextAiringEpisode) ?? (options.sourceUpdates ? readComicUpdateRecord(meta) : null);
}
