function toTime(value: unknown): number | null {
  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isNaN(time) ? null : time;
  }
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
}

export function shouldApplyImportedEntity(currentUpdatedAt: Date | string | null | undefined, importedUpdatedAt: unknown): boolean {
  const currentTime = toTime(currentUpdatedAt);
  if (currentTime === null) {
    return true;
  }
  const importedTime = toTime(importedUpdatedAt);
  if (importedTime === null) {
    return false;
  }
  return importedTime >= currentTime;
}
