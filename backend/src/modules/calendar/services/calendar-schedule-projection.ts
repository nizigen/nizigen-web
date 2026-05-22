import { nextWeeklyOccurrence, parseWeeklySeed } from "@/modules/discover/services/bgmlist-schedule-fetcher";

export type ProjectedCalendarOccurrence = {
  occurAt: string;
  occurDate: string;
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function toDateOnly(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}

function isInRange(occurDate: string, startDate: string, endDate: string): boolean {
  return occurDate >= startDate && occurDate <= endDate;
}

export function projectCalendarOccurrence(input: {
  occurAt: string;
  recurrence?: string;
  isUserAdjusted?: boolean;
  now?: Date;
}): ProjectedCalendarOccurrence {
  if (input.recurrence && !input.isUserAdjusted) {
    const seed = parseWeeklySeed(input.recurrence);
    if (seed) {
      const projected = nextWeeklyOccurrence(seed, input.now ?? new Date());
      if (projected) {
        return {
          occurAt: projected,
          occurDate: toDateOnly(projected)
        };
      }
    }
  }

  return {
    occurAt: input.occurAt,
    occurDate: toDateOnly(input.occurAt)
  };
}

export function projectCalendarOccurrenceInRange(input: {
  occurAt: string;
  recurrence?: string;
  isUserAdjusted?: boolean;
  startDate: string;
  endDate: string;
}): ProjectedCalendarOccurrence | null {
  if (!input.recurrence || input.isUserAdjusted) {
    const occurDate = toDateOnly(input.occurAt);
    if (!isInRange(occurDate, input.startDate, input.endDate)) {
      return null;
    }
    return {
      occurAt: input.occurAt,
      occurDate
    };
  }

  const seed = parseWeeklySeed(input.recurrence);
  if (!seed) {
    const occurDate = toDateOnly(input.occurAt);
    if (!isInRange(occurDate, input.startDate, input.endDate)) {
      return null;
    }
    return {
      occurAt: input.occurAt,
      occurDate
    };
  }

  const seedTime = seed.getTime();
  const rangeStart = Date.parse(`${input.startDate}T00:00:00.000Z`);
  const rangeEnd = Date.parse(`${input.endDate}T23:59:59.999Z`);
  const periods = seedTime < rangeStart ? Math.ceil((rangeStart - seedTime) / WEEK_MS) : 0;
  const occurAt = new Date(seedTime + periods * WEEK_MS).toISOString();
  const occurDate = toDateOnly(occurAt);
  if (!isInRange(occurDate, input.startDate, input.endDate) || Date.parse(occurAt) > rangeEnd) {
    return null;
  }

  return {
    occurAt,
    occurDate
  };
}
