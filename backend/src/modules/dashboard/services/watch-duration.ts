type DurationInput = {
  module: string;
  metadata: unknown;
  progress?: {
    current: number;
    unit: string;
  } | null;
};

function isRecord(input: unknown): input is Record<string, unknown> {
  return Boolean(input && typeof input === "object" && !Array.isArray(input));
}

function readNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

function readAnimeEpisodeMinutes(metadata: unknown): number {
  if (!isRecord(metadata)) {
    return 24;
  }

  const direct = readNumber(metadata.episodeDurationMinutes) ?? readNumber(metadata.durationMinutes);
  if (direct) {
    return direct;
  }

  const bangumi = metadata.bangumi;
  if (isRecord(bangumi)) {
    const fromBangumi = readNumber(bangumi.episodeDurationMinutes) ?? readNumber(bangumi.durationMinutes);
    if (fromBangumi) {
      return fromBangumi;
    }
  }

  return 24;
}

function readGamePlaytimeMinutes(metadata: unknown): number {
  if (!isRecord(metadata)) {
    return 0;
  }

  return readNumber(metadata.playtimeMinutes) ?? readNumber(metadata.playtime_minutes) ?? 0;
}

export function estimateWatchDurationMinutes(input: DurationInput): number {
  if (input.module === "anime") {
    const current = Number.isFinite(input.progress?.current) ? input.progress?.current ?? 0 : 0;
    return Math.max(0, Math.round(current * readAnimeEpisodeMinutes(input.metadata)));
  }

  if (input.module === "game") {
    return Math.round(readGamePlaytimeMinutes(input.metadata));
  }

  return 0;
}

