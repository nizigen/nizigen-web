const inMemoryStore = new Map<string, string>();
const managedKeysKey = "nizigen:local-store:keys";

function getBrowserStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readManagedKeys(storage: Storage): string[] {
  const raw = storage.getItem(managedKeysKey);
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((key): key is string => typeof key === "string" && key !== managedKeysKey) : [];
  } catch {
    return [];
  }
}

function rememberManagedKey(storage: Storage, key: string): void {
  const next = Array.from(new Set([...readManagedKeys(storage), key])).sort();
  storage.setItem(managedKeysKey, JSON.stringify(next));
}

export function getLocalValue<T>(key: string, fallback: T): T {
  const raw = getBrowserStorage()?.getItem(key) ?? inMemoryStore.get(key);
  if (raw === null || raw === undefined) {
    return fallback;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function setLocalValue<T>(key: string, value: T): void {
  const serialized = JSON.stringify(value);
  inMemoryStore.set(key, serialized);
  const storage = getBrowserStorage();
  if (storage) {
    storage.setItem(key, serialized);
    rememberManagedKey(storage, key);
  }
}

export function clearLocalStore(): void {
  const storage = getBrowserStorage();
  if (storage) {
    for (const key of readManagedKeys(storage)) {
      storage.removeItem(key);
    }
    storage.removeItem(managedKeysKey);
  }
  inMemoryStore.clear();
}

export function removeLocalValue(key: string): void {
  const storage = getBrowserStorage();
  if (storage) {
    storage.removeItem(key);
    const next = readManagedKeys(storage).filter((managedKey) => managedKey !== key);
    storage.setItem(managedKeysKey, JSON.stringify(next));
  }
  inMemoryStore.delete(key);
}

export function getLocalStoreSnapshot(): Record<string, unknown> {
  const snapshot: Record<string, unknown> = {};
  const storage = getBrowserStorage();
  if (storage) {
    for (const key of readManagedKeys(storage)) {
      const raw = storage.getItem(key);
      if (raw === null) {
        continue;
      }
      try {
        snapshot[key] = JSON.parse(raw) as unknown;
      } catch {
        snapshot[key] = raw;
      }
    }
  }
  for (const [key, raw] of inMemoryStore.entries()) {
    try {
      snapshot[key] = JSON.parse(raw) as unknown;
    } catch {
      snapshot[key] = raw;
    }
  }
  return snapshot;
}
