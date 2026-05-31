function isRecord(input: unknown): input is Record<string, unknown> {
  return Boolean(input && typeof input === "object" && !Array.isArray(input));
}

function readNumber(input: unknown): number | null {
  return typeof input === "number" && Number.isFinite(input) && input > 0 ? input : null;
}

export function readAnimeTotalEpisodes(metadata: unknown): number | null {
  if (!isRecord(metadata)) {
    return null;
  }

  const direct = readNumber(metadata.totalEpisodes);
  if (direct !== null) {
    return direct;
  }

  const episodeCount = readNumber(metadata.episodeCount);
  if (episodeCount !== null) {
    return episodeCount;
  }

  const episodes = readNumber(metadata.episodes);
  if (episodes !== null) {
    return episodes;
  }

  const bangumi = metadata.bangumi;
  if (isRecord(bangumi)) {
    return readNumber(bangumi.totalEpisodes);
  }

  return null;
}
