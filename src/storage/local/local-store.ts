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
