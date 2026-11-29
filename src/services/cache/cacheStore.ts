import type { ServiceResult } from "@/types/api";

export const CACHE_TTL_MS = {
  PRAYER_DAY: 24 * 60 * 60 * 1000,
  DAILY_AYAH: 24 * 60 * 60 * 1000,
  DAILY_HADITH: 24 * 60 * 60 * 1000,
  EDITIONS: 7 * 24 * 60 * 60 * 1000,
  SURAH_LIST: 30 * 24 * 60 * 60 * 1000,
  SURAH_CONTENT: 30 * 24 * 60 * 60 * 1000,
  METHODS: 30 * 24 * 60 * 60 * 1000,
  QIBLA: 30 * 24 * 60 * 60 * 1000,
  HADITH_COLLECTIONS: 14 * 24 * 60 * 60 * 1000,
} as const;

export interface CacheEntry<T> {
  key: string;
  value: T;
  cachedAt: number;
  expiresAt: number;
}

export type CacheLookup<T> =
  | { status: "miss" }
  | { status: "fresh"; entry: CacheEntry<T> }
  | { status: "stale"; entry: CacheEntry<T> };

const DB_NAME = "deentab-cache-v1";
const DB_VERSION = 1;
const STORE_NAME = "entries";
const FALLBACK_STORAGE_PREFIX = "deentab:cache:";

const memoryFallback = new Map<string, CacheEntry<unknown>>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") {
    return Promise.resolve(null);
  }
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "key" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

async function readRawEntry<T>(key: string): Promise<CacheEntry<T> | null> {
  const db = await openCacheDb();
  if (db) {
    const idbEntry = await new Promise<CacheEntry<T> | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readonly");
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(key);
        req.onsuccess = () => {
          const result = req.result as CacheEntry<T> | undefined;
          resolve(result ?? null);
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (idbEntry) return idbEntry;
  }

  const mem = memoryFallback.get(key) as CacheEntry<T> | undefined;
  if (mem) return mem;

  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const raw = window.localStorage.getItem(`${FALLBACK_STORAGE_PREFIX}${key}`);
      if (raw) {
        return JSON.parse(raw) as CacheEntry<T>;
      }
    }
  } catch {
    return null;
  }

  return null;
}

async function writeRawEntry<T>(entry: CacheEntry<T>): Promise<void> {
  memoryFallback.set(entry.key, entry as CacheEntry<unknown>);

  const db = await openCacheDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        store.put(entry);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
    return;
  }

  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(`${FALLBACK_STORAGE_PREFIX}${entry.key}`, JSON.stringify(entry));
    }
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

export async function getCachedEntry<T>(
  key: string,
  nowMs: number = Date.now(),
): Promise<CacheLookup<T>> {
  const entry = await readRawEntry<T>(key);
  if (!entry || typeof entry.cachedAt !== "number" || typeof entry.expiresAt !== "number") {
    return { status: "miss" };
  }

  if (nowMs < entry.expiresAt) {
    return { status: "fresh", entry };
  }
  return { status: "stale", entry };
}

export async function setCachedEntry<T>(
  key: string,
  value: T,
  ttlMs: number,
  nowMs: number = Date.now(),
): Promise<CacheEntry<T>> {
  const entry: CacheEntry<T> = {
    key,
    value,
    cachedAt: nowMs,
    expiresAt: nowMs + ttlMs,
  };
  await writeRawEntry(entry);
  return entry;
}

export async function removeCachedEntry(key: string): Promise<void> {
  memoryFallback.delete(key);

  const db = await openCacheDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.removeItem(`${FALLBACK_STORAGE_PREFIX}${key}`);
    }
  } catch {
    // Ignore cleanup errors.
  }
}

export async function clearAllCache(): Promise<void> {
  memoryFallback.clear();

  const db = await openCacheDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const keysToDelete: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(FALLBACK_STORAGE_PREFIX)) {
          keysToDelete.push(k);
        }
      }
      for (const k of keysToDelete) {
        window.localStorage.removeItem(k);
      }
    }
  } catch {
    // Ignore storage cleanup errors.
  }
}

export function resetCacheForTesting(): void {
  memoryFallback.clear();
  dbPromise = null;
}

export async function getOrFetchWithCache<T>(
  cacheKey: string,
  ttlMs: number,
  fetcher: () => Promise<T>,
  options?: { onStale?: (entry: CacheEntry<T>) => void },
): Promise<ServiceResult<T>> {
  const cached = await getCachedEntry<T>(cacheKey);
  if (cached.status === "fresh") {
    return {
      data: cached.entry.value,
      fromCache: true,
      isStale: false,
      cachedAt: cached.entry.cachedAt,
    };
  }

  if (cached.status === "stale") {
    options?.onStale?.(cached.entry);
  }

  try {
    const fresh = await fetcher();
    const stored = await setCachedEntry(cacheKey, fresh, ttlMs);
    return {
      data: fresh,
      fromCache: false,
      isStale: false,
      cachedAt: stored.cachedAt,
    };
  } catch (error) {
    if (cached.status === "stale") {
      return {
        data: cached.entry.value,
        fromCache: true,
        isStale: true,
        cachedAt: cached.entry.cachedAt,
        warning: error instanceof Error ? error.message : "Network unavailable",
      };
    }
    throw error;
  }
}
