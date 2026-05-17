export type DayOfWeekKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

const DOW_KEYS: DayOfWeekKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function toUtcDateOnly(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

// ISO 8601: week 1 contains the first Thursday of the year; weeks start on Monday.
function isoWeekParts(date: Date): { year: number; week: number } {
  const d = toUtcDateOnly(date);
  const dow = d.getUTCDay() || 7; // Sun=0 -> 7
  d.setUTCDate(d.getUTCDate() + 4 - dow); // shift to Thursday of the ISO week
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - yearStart) / 86400000 + 1) / 7);
  return { year: d.getUTCFullYear(), week };
}

export function formatIsoWeek(date: Date): string {
  const { year, week } = isoWeekParts(date);
  return `${year}-W${pad(week)}`;
}

export function getCurrentIsoWeek(): string {
  return formatIsoWeek(new Date());
}

export function parseIsoWeek(weekKey: string): { startDate: string; endDate: string } {
  const match = /^(\d{4})-W(\d{2})$/.exec(weekKey);
  if (!match) {
    throw new Error(`Invalid ISO week: ${weekKey}`);
  }
  const year = Number(match[1]);
  const week = Number(match[2]);
  if (week < 1 || week > 53) {
    throw new Error(`Invalid ISO week number: ${weekKey}`);
  }
  // ISO week 1 contains Jan 4. The Monday of that week is week 1's start.
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Dow = jan4.getUTCDay() || 7;
  const week1Monday = new Date(jan4);
  week1Monday.setUTCDate(jan4.getUTCDate() - (jan4Dow - 1));
  const monday = new Date(week1Monday);
  monday.setUTCDate(week1Monday.getUTCDate() + (week - 1) * 7);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  return {
    startDate: `${monday.getUTCFullYear()}-${pad(monday.getUTCMonth() + 1)}-${pad(monday.getUTCDate())}`,
    endDate: `${sunday.getUTCFullYear()}-${pad(sunday.getUTCMonth() + 1)}-${pad(sunday.getUTCDate())}`
  };
}

export function getWeekRange(weekKey: string): string[] {
  const { startDate } = parseIsoWeek(weekKey);
  const monday = new Date(`${startDate}T00:00:00Z`);
  const out: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setUTCDate(monday.getUTCDate() + i);
    out.push(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`);
  }
  return out;
}

export function getDayOfWeekKey(dateStr: string): DayOfWeekKey {
  const d = new Date(`${dateStr}T00:00:00Z`);
  const dow = d.getUTCDay(); // Sun=0..Sat=6
  return DOW_KEYS[(dow + 6) % 7]; // shift so Mon=0
}
