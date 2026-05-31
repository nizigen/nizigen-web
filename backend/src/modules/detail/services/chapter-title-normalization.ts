export type ChapterTitleNormalization = {
  number: string | null;
  label: string | null;
  normalizedTitle: string;
  aliases: string[];
};

type ChapterTitleInput = {
  title: string;
  number?: string | null;
  sort?: number | null;
};

const prefixPatterns = [
  /^(?:chapter|chap|ch|episode|ep)\s*\.?\s*([0-9]+(?:\.[0-9]+)?)(?:\s*[:\uFF1A\-_\u2013\u2014]\s*)?/i,
  /^\u7B2C\s*([0-9]+(?:\.[0-9]+)?)\s*[\u8BDD\u8A71\u56DE\u7AE0\u8282\u7BC7\u96C6\u5377](?:\s*[:\uFF1A\-_\u2013\u2014]\s*)?/,
  /^([0-9]+(?:\.[0-9]+)?)(?:\s*[:\uFF1A\-_\u2013\u2014]\s*)/
];

function compactText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function normalizeNumber(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") {
    return null;
  }
  const raw = String(value).trim();
  if (!raw) {
    return null;
  }
  const match = raw.match(/[0-9]+(?:\.[0-9]+)?/);
  if (!match) {
    return null;
  }
  const parsed = Number.parseFloat(match[0]);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return Number.isInteger(parsed) ? String(parsed) : String(parsed);
}

function parseTitlePrefix(title: string): { number: string | null; rest: string } {
  for (const pattern of prefixPatterns) {
    const match = title.match(pattern);
    if (!match) {
      continue;
    }
    const number = normalizeNumber(match[1]);
    const rest = compactText(title.slice(match[0].length));
    return { number, rest };
  }
  return { number: null, rest: title };
}

function unique(values: Array<string | null | undefined>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const normalized = typeof value === "string" ? compactText(value) : "";
    if (!normalized || seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);
    result.push(normalized);
  }
  return result;
}

export function normalizeChapterTitle(input: ChapterTitleInput): ChapterTitleNormalization {
  const title = compactText(input.title);
  const parsed = parseTitlePrefix(title);
  const number = normalizeNumber(input.number) ?? parsed.number ?? normalizeNumber(input.sort);
  const label = number ? `\u7B2C ${number} \u8BDD` : null;
  const rest = parsed.rest && parsed.rest !== title ? parsed.rest : "";
  const normalizedTitle = label ? compactText(rest ? `${label} ${rest}` : label) : title;

  return {
    number,
    label,
    normalizedTitle,
    aliases: unique([
      title,
      normalizedTitle,
      number ? `Chapter ${number}` : null,
      number ? `Ch. ${number}` : null,
      label
    ])
  };
}
