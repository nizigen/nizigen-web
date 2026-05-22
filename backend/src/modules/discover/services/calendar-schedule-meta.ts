export type CalendarScheduleMeta = {
  occurAt: string;
  episodeNumber?: number;
  episodeLabel?: string;
  provider?: string;
  recurrence?: string;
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

export function readCalendarScheduleMeta(meta: unknown): CalendarScheduleMeta | null {
  if (!isRecord(meta)) {
    return null;
  }

  return readScheduleRecord(meta.nextAiringEpisode);
}
