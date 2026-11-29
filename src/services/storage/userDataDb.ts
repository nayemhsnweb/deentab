import type { QuranBookmark } from "@/types/dashboard";

export interface QuranReadingProgress {
  surahNumber: number;
  ayahNumber: number;
  updatedAt: number;
}

export interface TasbihState {
  phraseId: string;
  count: number;
  target: number;
  updatedAt: number;
}

const DB_NAME = "deentab-userdata-v1";
const DB_VERSION = 1;
const STORE_BOOKMARKS = "bookmarks";
const STORE_STATE = "state";
const FALLBACK_BOOKMARKS_KEY = "deentab:userdata:bookmarks";
const FALLBACK_PROGRESS_KEY = "deentab:userdata:quran-progress";
const FALLBACK_TASBIH_KEY = "deentab:userdata:tasbih";

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openUserDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_BOOKMARKS)) {
          db.createObjectStore(STORE_BOOKMARKS, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORE_STATE)) {
          db.createObjectStore(STORE_STATE, { keyPath: "key" });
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

async function readStateValue<T>(key: string, fallbackKey: string): Promise<T | null> {
  const db = await openUserDb();
  if (db) {
    const value = await new Promise<T | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_STATE, "readonly");
        const req = tx.objectStore(STORE_STATE).get(key);
        req.onsuccess = () => {
          const row = req.result as { key: string; value: T } | undefined;
          resolve(row ? row.value : null);
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (value !== null) return value;
  }

  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const raw = window.localStorage.getItem(fallbackKey);
      return raw ? (JSON.parse(raw) as T) : null;
    }
  } catch {
    return null;
  }
  return null;
}

async function writeStateValue<T>(key: string, fallbackKey: string, value: T): Promise<void> {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(fallbackKey, JSON.stringify(value));
    }
  } catch {
    // Ignore fallback errors.
  }

  const db = await openUserDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_STATE, "readwrite");
        tx.objectStore(STORE_STATE).put({ key, value });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
}

export async function listQuranBookmarks(): Promise<QuranBookmark[]> {
  const db = await openUserDb();
  if (db) {
    const rows = await new Promise<QuranBookmark[] | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_BOOKMARKS, "readonly");
        const req = tx.objectStore(STORE_BOOKMARKS).getAll();
        req.onsuccess = () => {
          const items = (req.result as QuranBookmark[] | undefined) ?? [];
          resolve(items.sort((a, b) => b.createdAt - a.createdAt));
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (rows !== null) return rows;
  }

  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const raw = window.localStorage.getItem(FALLBACK_BOOKMARKS_KEY);
      const parsed = raw ? (JSON.parse(raw) as QuranBookmark[]) : [];
      return parsed.sort((a, b) => b.createdAt - a.createdAt);
    }
  } catch {
    return [];
  }
  return [];
}

export async function saveQuranBookmark(bookmark: QuranBookmark): Promise<void> {
  const db = await openUserDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_BOOKMARKS, "readwrite");
        tx.objectStore(STORE_BOOKMARKS).put(bookmark);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  const current = await listQuranBookmarks();
  const merged = [bookmark, ...current.filter((item) => item.id !== bookmark.id)];
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(FALLBACK_BOOKMARKS_KEY, JSON.stringify(merged));
    }
  } catch {
    // Ignore localStorage quota errors.
  }
}

export async function deleteQuranBookmark(id: string): Promise<void> {
  const db = await openUserDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_BOOKMARKS, "readwrite");
        tx.objectStore(STORE_BOOKMARKS).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const raw = window.localStorage.getItem(FALLBACK_BOOKMARKS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as QuranBookmark[];
        window.localStorage.setItem(
          FALLBACK_BOOKMARKS_KEY,
          JSON.stringify(parsed.filter((b) => b.id !== id)),
        );
      }
    }
  } catch {
    // Ignore cleanup errors.
  }
}

export function getLastReadProgress(): Promise<QuranReadingProgress | null> {
  return readStateValue<QuranReadingProgress>("quran-progress", FALLBACK_PROGRESS_KEY);
}

export function saveLastReadProgress(progress: QuranReadingProgress): Promise<void> {
  return writeStateValue("quran-progress", FALLBACK_PROGRESS_KEY, progress);
}

export function getTasbihState(): Promise<TasbihState | null> {
  return readStateValue<TasbihState>("tasbih", FALLBACK_TASBIH_KEY);
}

export function saveTasbihState(
  state: Omit<TasbihState, "updatedAt"> & { updatedAt?: number },
): Promise<void> {
  return writeStateValue("tasbih", FALLBACK_TASBIH_KEY, {
    ...state,
    updatedAt: state.updatedAt ?? Date.now(),
  });
}
