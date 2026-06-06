function readRecord(input: unknown): Record<string, unknown> | null {
  return input && typeof input === "object" && !Array.isArray(input) ? input as Record<string, unknown> : null;
}

function repairMojibakeText(input: string): string {
  if (!/[ÃÂâçèé]/.test(input)) {
    return input;
  }
  try {
    const bytes = Uint8Array.from([...input].map((char) => char.charCodeAt(0) & 0xff));
    const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return /[\u4e00-\u9fff]/.test(decoded) ? decoded : input;
  } catch {
    return input;
  }
}

export function getSourceProgressSummaryFromMeta(meta: unknown): string | null {
  const progress = readRecord(readRecord(meta)?.sourceProgress);
  if (!progress) {
    return null;
  }
  const current = typeof progress.current === "number" ? progress.current : Number.parseInt(String(progress.current ?? ""), 10);
  if (!Number.isFinite(current) || current <= 0) {
    return null;
  }
  const unit = typeof progress.unit === "string" && progress.unit.trim() ? progress.unit.trim() : "章";
  const chapterTitle = typeof progress.chapterTitle === "string" && progress.chapterTitle.trim()
    ? repairMojibakeText(progress.chapterTitle.trim())
    : null;
  return chapterTitle ? `来源读到：${chapterTitle}` : `来源读到第 ${current} ${unit}`;
}

export function hasSourceProgressMeta(meta: unknown): boolean {
  return getSourceProgressSummaryFromMeta(meta) !== null;
}
