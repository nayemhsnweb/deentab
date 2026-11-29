import type { QuickLink } from "@/types/dashboard";
import { DEFAULT_SETTINGS, type DeenTabSettings } from "@/types/settings";
import { validateQuickLinkUrl } from "@/utils/url";

export const SETTINGS_STORAGE_KEY = "deentab:settings:v1";
export const QUICK_LINKS_STORAGE_KEY = "deentab:quick-links:v1";

export interface DeenTabBackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  settings: DeenTabSettings;
  quickLinks: QuickLink[];
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function hasChromeStorageLocal(): boolean {
  return (
    typeof chrome !== "undefined" &&
    typeof chrome.storage !== "undefined" &&
    typeof chrome.storage.local !== "undefined"
  );
}

export function normalizeSettings(raw: unknown): DeenTabSettings {
  if (!isObject(raw)) return DEFAULT_SETTINGS;
  const candidate = raw as Partial<DeenTabSettings>;
  return {
    language: candidate.language === "bn" ? "bn" : "en",
    theme:
      candidate.theme === "light" || candidate.theme === "system" || candidate.theme === "dark"
        ? candidate.theme
        : DEFAULT_SETTINGS.theme,
    backgroundStyle:
      candidate.backgroundStyle === "gradient" || candidate.backgroundStyle === "geometry"
        ? candidate.backgroundStyle
        : DEFAULT_SETTINGS.backgroundStyle,
    reducedMotion:
      candidate.reducedMotion === "reduce" ||
      candidate.reducedMotion === "no-preference" ||
      candidate.reducedMotion === "system"
        ? candidate.reducedMotion
        : DEFAULT_SETTINGS.reducedMotion,
    clockFormat:
      candidate.clockFormat === "24h" || candidate.clockFormat === "12h"
        ? candidate.clockFormat
        : DEFAULT_SETTINGS.clockFormat,
    showSeconds:
      typeof candidate.showSeconds === "boolean"
        ? candidate.showSeconds
        : DEFAULT_SETTINGS.showSeconds,
    search: {
      engine:
        candidate.search?.engine === "duckduckgo" ||
        candidate.search?.engine === "bing" ||
        candidate.search?.engine === "google"
          ? candidate.search.engine
          : DEFAULT_SETTINGS.search.engine,
    },
    location: {
      mode: candidate.location?.mode === "geolocation" ? "geolocation" : "manual",
      city:
        typeof candidate.location?.city === "string" && candidate.location.city.trim()
          ? candidate.location.city.trim()
          : DEFAULT_SETTINGS.location.city,
      country:
        typeof candidate.location?.country === "string" && candidate.location.country.trim()
          ? candidate.location.country.trim()
          : DEFAULT_SETTINGS.location.country,
      latitude:
        typeof candidate.location?.latitude === "number" &&
        Number.isFinite(candidate.location.latitude)
          ? candidate.location.latitude
          : undefined,
      longitude:
        typeof candidate.location?.longitude === "number" &&
        Number.isFinite(candidate.location.longitude)
          ? candidate.location.longitude
          : undefined,
      timezone:
        typeof candidate.location?.timezone === "string" && candidate.location.timezone.trim()
          ? candidate.location.timezone.trim()
          : DEFAULT_SETTINGS.location.timezone,
    },
    prayer: {
      calculationMethod:
        typeof candidate.prayer?.calculationMethod === "number" &&
        Number.isInteger(candidate.prayer.calculationMethod)
          ? candidate.prayer.calculationMethod
          : DEFAULT_SETTINGS.prayer.calculationMethod,
      asrSchool: candidate.prayer?.asrSchool === "standard" ? "standard" : "hanafi",
      adjustmentsMinutes: isObject(candidate.prayer?.adjustmentsMinutes)
        ? {
            ...DEFAULT_SETTINGS.prayer.adjustmentsMinutes,
            ...candidate.prayer.adjustmentsMinutes,
          }
        : DEFAULT_SETTINGS.prayer.adjustmentsMinutes,
    },
    quran: {
      arabicEdition:
        typeof candidate.quran?.arabicEdition === "string" && candidate.quran.arabicEdition.trim()
          ? candidate.quran.arabicEdition.trim()
          : DEFAULT_SETTINGS.quran.arabicEdition,
      bengaliEdition:
        typeof candidate.quran?.bengaliEdition === "string" && candidate.quran.bengaliEdition.trim()
          ? candidate.quran.bengaliEdition.trim()
          : DEFAULT_SETTINGS.quran.bengaliEdition,
      englishEdition:
        typeof candidate.quran?.englishEdition === "string" && candidate.quran.englishEdition.trim()
          ? candidate.quran.englishEdition.trim()
          : DEFAULT_SETTINGS.quran.englishEdition,
      audioEdition:
        typeof candidate.quran?.audioEdition === "string" && candidate.quran.audioEdition.trim()
          ? candidate.quran.audioEdition.trim()
          : DEFAULT_SETTINGS.quran.audioEdition,
    },
    dashboard: {
      showSearchBar:
        typeof candidate.dashboard?.showSearchBar === "boolean"
          ? candidate.dashboard.showSearchBar
          : DEFAULT_SETTINGS.dashboard.showSearchBar,
      showDua:
        typeof candidate.dashboard?.showDua === "boolean"
          ? candidate.dashboard.showDua
          : DEFAULT_SETTINGS.dashboard.showDua,
      showQuickLinks:
        typeof candidate.dashboard?.showQuickLinks === "boolean"
          ? candidate.dashboard.showQuickLinks
          : DEFAULT_SETTINGS.dashboard.showQuickLinks,
      showHadith:
        typeof candidate.dashboard?.showHadith === "boolean"
          ? candidate.dashboard.showHadith
          : DEFAULT_SETTINGS.dashboard.showHadith,
    },
  };
}

export function normalizeQuickLinks(raw: unknown): QuickLink[] | null {
  if (!Array.isArray(raw)) return null;
  const validated: QuickLink[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!isObject(item)) continue;
    if (
      typeof item.id !== "string" ||
      typeof item.title !== "string" ||
      typeof item.url !== "string"
    ) {
      continue;
    }
    const urlCheck = validateQuickLinkUrl(item.url);
    if (!urlCheck.valid || !item.title.trim()) {
      continue;
    }
    validated.push({
      id: item.id,
      title: item.title.trim(),
      url: urlCheck.normalizedUrl,
      sortOrder: typeof item.sortOrder === "number" ? item.sortOrder : i,
      createdAt: typeof item.createdAt === "number" ? item.createdAt : Date.now(),
    });
  }
  return validated;
}

function readLocalStorageJson(key: string): unknown {
  try {
    if (typeof window === "undefined" || !window.localStorage) return undefined;
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : undefined;
  } catch {
    return undefined;
  }
}

function writeLocalStorageJson(key: string, value: unknown): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage restriction errors.
  }
}

export async function readStorageItem<T>(key: string): Promise<T | undefined> {
  if (hasChromeStorageLocal()) {
    try {
      const result = await chrome.storage.local.get(key);
      if (key in result && result[key] !== undefined) {
        return result[key] as T;
      }
      // Migrate from localStorage if present from earlier version.
      const legacy = readLocalStorageJson(key);
      if (legacy !== undefined) {
        await chrome.storage.local.set({ [key]: legacy });
        return legacy as T;
      }
      return undefined;
    } catch {
      return readLocalStorageJson(key) as T | undefined;
    }
  }
  return readLocalStorageJson(key) as T | undefined;
}

export async function writeStorageItem<T>(key: string, value: T): Promise<void> {
  writeLocalStorageJson(key, value);
  if (hasChromeStorageLocal()) {
    try {
      await chrome.storage.local.set({ [key]: value });
    } catch {
      // Keep localStorage copy even if chrome.storage quota fails.
    }
  }
}

export function subscribeStorageChanges(
  handler: (changes: Record<string, unknown>) => void,
): () => void {
  if (!hasChromeStorageLocal() || typeof chrome.storage.onChanged === "undefined") {
    return () => {};
  }
  const listener = (changes: Record<string, chrome.storage.StorageChange>, areaName: string) => {
    if (areaName !== "local") return;
    const mapped: Record<string, unknown> = {};
    for (const [k, change] of Object.entries(changes)) {
      mapped[k] = change.newValue;
    }
    handler(mapped);
  };
  chrome.storage.onChanged.addListener(listener);
  return () => {
    chrome.storage.onChanged.removeListener(listener);
  };
}

export function buildBackupPayload(
  settings: DeenTabSettings,
  quickLinks: QuickLink[],
): DeenTabBackupPayload {
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    settings,
    quickLinks,
  };
}

export function parseAndValidateBackupPayload(
  rawJson: string,
): { ok: true; settings: DeenTabSettings; quickLinks: QuickLink[] } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson) as unknown;
  } catch {
    return { ok: false, error: "Invalid JSON file." };
  }

  if (!isObject(parsed) || parsed.schemaVersion !== 1 || !isObject(parsed.settings)) {
    return { ok: false, error: "Unsupported DeenTab backup format." };
  }

  const normalizedSettings = normalizeSettings(parsed.settings);
  if (!Array.isArray(parsed.quickLinks)) {
    return { ok: false, error: "Backup is missing valid quick links list." };
  }

  // Strictly reject backup if any quick link has an unsafe protocol (e.g., javascript:).
  for (const item of parsed.quickLinks) {
    if (!isObject(item) || typeof item.url !== "string" || typeof item.title !== "string") {
      return { ok: false, error: "Backup contains malformed quick link entries." };
    }
    if (!validateQuickLinkUrl(item.url).valid || !item.title.trim()) {
      return { ok: false, error: "Backup contains invalid or unsafe quick link URLs." };
    }
  }

  const normalizedLinks = normalizeQuickLinks(parsed.quickLinks) ?? [];
  return {
    ok: true,
    settings: normalizedSettings,
    quickLinks: normalizedLinks,
  };
}
