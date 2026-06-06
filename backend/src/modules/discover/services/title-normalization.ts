type ImportPayload = {
  title: string;
  subtitle?: string | null;
  tags?: string[];
  meta?: Record<string, unknown>;
};

type TitleCandidates = Record<string, string>;

function normalizeText(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const normalized = value.replace(/\s+/g, " ").trim();
  return normalized.length > 0 ? normalized : null;
}

function readStringList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map(normalizeText).filter((item): item is string => Boolean(item));
}

function readCandidateMap(value: unknown): TitleCandidates {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return Object.entries(value as Record<string, unknown>).reduce<TitleCandidates>((acc, [key, raw]) => {
    const candidate = normalizeText(raw);
    if (candidate) {
      acc[key] = candidate;
    }
    return acc;
  }, {});
}

function unique(values: string[]): string[] {
  const seen = new Set<string>();
  return values.filter((value) => {
    const key = value.toLocaleLowerCase();
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

export function normalizeImportTitleMetadata<T extends ImportPayload>(payload: T): T {
  const meta = payload.meta ?? {};
  const existingCandidates = readCandidateMap(meta.titleCandidates);
  const title = normalizeText(payload.title);
  const subtitle = normalizeText(payload.subtitle);
  const tags = unique([...readStringList(meta.tags), ...readStringList(payload.tags)]);
  const candidateValues = unique([
    ...Object.values(existingCandidates),
    ...readStringList(meta.aliases),
    ...readStringList(meta.titleAliases),
    ...(title ? [title] : []),
    ...(subtitle ? [subtitle] : [])
  ]);

  const aliases = unique(candidateValues.filter((value) => value !== title));

  return {
    ...payload,
    meta: {
      ...meta,
      ...(tags.length > 0 ? { tags } : {}),
      aliases,
      titleCandidates: existingCandidates
    }
  };
}
