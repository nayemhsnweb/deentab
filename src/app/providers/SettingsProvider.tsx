import { useCallback, useEffect, useMemo, useState } from "react";
import { DEFAULT_QUICK_LINKS } from "@/data/previewContent";
import {
  buildBackupPayload,
  normalizeQuickLinks,
  normalizeSettings,
  parseAndValidateBackupPayload,
  QUICK_LINKS_STORAGE_KEY,
  readStorageItem,
  SETTINGS_STORAGE_KEY,
  subscribeStorageChanges,
  writeStorageItem,
} from "@/services/storage/localStore";
import type { QuickLink } from "@/types/dashboard";
import {
  DEFAULT_SETTINGS,
  type DeenTabSettings,
  type ThemeMode,
  type UiLanguage,
} from "@/types/settings";
import { type ResolvedTheme, SettingsContext, type SettingsContextValue } from "./settingsContext";

function loadInitialSettingsSync(): DeenTabSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return normalizeSettings(JSON.parse(raw) as unknown);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadInitialQuickLinksSync(): QuickLink[] {
  try {
    const raw = window.localStorage.getItem(QUICK_LINKS_STORAGE_KEY);
    if (!raw) return DEFAULT_QUICK_LINKS;
    const normalized = normalizeQuickLinks(JSON.parse(raw) as unknown);
    return normalized ?? DEFAULT_QUICK_LINKS;
  } catch {
    return DEFAULT_QUICK_LINKS;
  }
}

function getSystemDarkPreference(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return true;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function getSystemReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<DeenTabSettings>(() => loadInitialSettingsSync());
  const [quickLinks, setQuickLinks] = useState<QuickLink[]>(() => loadInitialQuickLinksSync());
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    getSystemDarkPreference(),
  );
  const [systemPrefersReducedMotion, setSystemPrefersReducedMotion] = useState<boolean>(() =>
    getSystemReducedMotion(),
  );

  useEffect(() => {
    let active = true;

    void Promise.all([
      readStorageItem<unknown>(SETTINGS_STORAGE_KEY),
      readStorageItem<unknown>(QUICK_LINKS_STORAGE_KEY),
    ]).then(([storedSettings, storedLinks]) => {
      if (!active) return;
      if (storedSettings !== undefined) {
        setSettings(normalizeSettings(storedSettings));
      }
      if (storedLinks !== undefined) {
        const normalized = normalizeQuickLinks(storedLinks);
        if (normalized !== null) {
          setQuickLinks(normalized);
        }
      }
    });

    const unsubscribe = subscribeStorageChanges((changes) => {
      if (SETTINGS_STORAGE_KEY in changes && changes[SETTINGS_STORAGE_KEY] !== undefined) {
        setSettings(normalizeSettings(changes[SETTINGS_STORAGE_KEY]));
      }
      if (QUICK_LINKS_STORAGE_KEY in changes && changes[QUICK_LINKS_STORAGE_KEY] !== undefined) {
        const normalized = normalizeQuickLinks(changes[QUICK_LINKS_STORAGE_KEY]);
        if (normalized !== null) {
          setQuickLinks(normalized);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return undefined;

    const colorQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const handleColorChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    const handleMotionChange = (e: MediaQueryListEvent) => setSystemPrefersReducedMotion(e.matches);

    colorQuery.addEventListener("change", handleColorChange);
    motionQuery.addEventListener("change", handleMotionChange);

    return () => {
      colorQuery.removeEventListener("change", handleColorChange);
      motionQuery.removeEventListener("change", handleMotionChange);
    };
  }, []);

  const resolvedTheme: ResolvedTheme =
    settings.theme === "system" ? (systemPrefersDark ? "dark" : "light") : settings.theme;

  const isReducedMotion =
    settings.reducedMotion === "system"
      ? systemPrefersReducedMotion
      : settings.reducedMotion === "reduce";

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", resolvedTheme);
    root.setAttribute("data-reduced-motion", isReducedMotion ? "true" : "false");
    root.lang = settings.language;
  }, [resolvedTheme, isReducedMotion, settings.language]);

  const updateSettings = useCallback((updater: (prev: DeenTabSettings) => DeenTabSettings) => {
    setSettings((prev) => {
      const next = updater(prev);
      void writeStorageItem(SETTINGS_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const setLanguage = useCallback(
    (language: UiLanguage) => {
      updateSettings((prev) => ({ ...prev, language }));
    },
    [updateSettings],
  );

  const setTheme = useCallback(
    (theme: ThemeMode) => {
      updateSettings((prev) => ({ ...prev, theme }));
    },
    [updateSettings],
  );

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    void writeStorageItem(SETTINGS_STORAGE_KEY, DEFAULT_SETTINGS);
  }, []);

  const clearSavedLocation = useCallback(() => {
    updateSettings((prev) => ({
      ...prev,
      location: { ...DEFAULT_SETTINGS.location },
    }));
  }, [updateSettings]);

  const addQuickLink = useCallback((title: string, url: string) => {
    const cleanTitle = title.trim();
    const id =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `ql-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    setQuickLinks((prev) => {
      const next = [
        ...prev,
        {
          id,
          title: cleanTitle,
          url,
          sortOrder: prev.length,
          createdAt: Date.now(),
        },
      ];
      void writeStorageItem(QUICK_LINKS_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const updateQuickLink = useCallback((id: string, title: string, url: string) => {
    const cleanTitle = title.trim();
    setQuickLinks((prev) => {
      const next = prev.map((link) =>
        link.id === id ? { ...link, title: cleanTitle, url } : link,
      );
      void writeStorageItem(QUICK_LINKS_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const removeQuickLink = useCallback((id: string) => {
    setQuickLinks((prev) => {
      const next = prev
        .filter((link) => link.id !== id)
        .map((link, idx) => ({ ...link, sortOrder: idx }));
      void writeStorageItem(QUICK_LINKS_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const moveQuickLink = useCallback((id: string, direction: "up" | "down") => {
    setQuickLinks((prev) => {
      const sorted = [...prev].sort((a, b) => a.sortOrder - b.sortOrder);
      const index = sorted.findIndex((item) => item.id === id);
      if (index === -1) return prev;
      const targetIndex = direction === "up" ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= sorted.length) return prev;
      const currentItem = sorted[index];
      const targetItem = sorted[targetIndex];
      if (!currentItem || !targetItem) return prev;
      sorted[index] = targetItem;
      sorted[targetIndex] = currentItem;
      const next = sorted.map((item, idx) => ({ ...item, sortOrder: idx }));
      void writeStorageItem(QUICK_LINKS_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const exportBackupJson = useCallback(
    () => JSON.stringify(buildBackupPayload(settings, quickLinks), null, 2),
    [settings, quickLinks],
  );

  const importBackupJson = useCallback(
    (rawJson: string): { ok: true } | { ok: false; error: string } => {
      const parsed = parseAndValidateBackupPayload(rawJson);
      if (!parsed.ok) {
        return parsed;
      }
      setSettings(parsed.settings);
      setQuickLinks(parsed.quickLinks);
      void writeStorageItem(SETTINGS_STORAGE_KEY, parsed.settings);
      void writeStorageItem(QUICK_LINKS_STORAGE_KEY, parsed.quickLinks);
      return { ok: true };
    },
    [],
  );

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      resolvedTheme,
      isReducedMotion,
      quickLinks: [...quickLinks].sort((a, b) => a.sortOrder - b.sortOrder),
      updateSettings,
      setLanguage,
      setTheme,
      resetSettings,
      clearSavedLocation,
      addQuickLink,
      updateQuickLink,
      removeQuickLink,
      moveQuickLink,
      exportBackupJson,
      importBackupJson,
    }),
    [
      settings,
      resolvedTheme,
      isReducedMotion,
      quickLinks,
      updateSettings,
      setLanguage,
      setTheme,
      resetSettings,
      clearSavedLocation,
      addQuickLink,
      updateQuickLink,
      removeQuickLink,
      moveQuickLink,
      exportBackupJson,
      importBackupJson,
    ],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
