export type CalendarScheduleMeta = {
  occurAt: string;
  episodeNumber?: number;
  episodeLabel?: string;
  provider?: string;
  recurrence?: string;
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

function readComicUpdateRecord(meta: Record<string, unknown>): CalendarScheduleMeta | null {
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
      typeof meta.lastChapter === "string"
        ? meta.lastChapter
        : typeof meta.latestChapterName === "string"
          ? meta.latestChapterName
          : typeof meta.latestChapter === "string"
            ? meta.latestChapter
            : undefined,
    provider: typeof meta.sourceProvider === "string" ? meta.sourceProvider : undefined
  };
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
