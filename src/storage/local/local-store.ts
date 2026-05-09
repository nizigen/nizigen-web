const inMemoryStore = new Map<string, string>();

export function getLocalValue<T>(key: string, fallback: T): T {
  const raw = inMemoryStore.get(key);
  if (!raw) {
    return fallback;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function setLocalValue<T>(key: string, value: T): void {
  inMemoryStore.set(key, JSON.stringify(value));
}

export function clearLocalStore(): void {
  inMemoryStore.clear();
}

export function removeLocalValue(key: string): void {
  inMemoryStore.delete(key);
}

export function getLocalStoreSnapshot(): Record<string, unknown> {
  const snapshot: Record<string, unknown> = {};
  for (const [key, raw] of inMemoryStore.entries()) {
    try {
      snapshot[key] = JSON.parse(raw) as unknown;
    } catch {
      snapshot[key] = raw;
    }
  }
  return snapshot;
}
