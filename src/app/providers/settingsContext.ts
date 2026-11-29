import { createContext, useContext } from "react";
import type { QuickLink } from "@/types/dashboard";
import type { DeenTabSettings, ThemeMode, UiLanguage } from "@/types/settings";

export type ResolvedTheme = "dark" | "light";

export interface SettingsContextValue {
  settings: DeenTabSettings;
  resolvedTheme: ResolvedTheme;
  isReducedMotion: boolean;
  quickLinks: QuickLink[];
  updateSettings: (updater: (prev: DeenTabSettings) => DeenTabSettings) => void;
  setLanguage: (language: UiLanguage) => void;
  setTheme: (theme: ThemeMode) => void;
  resetSettings: () => void;
  clearSavedLocation: () => void;
  addQuickLink: (title: string, url: string) => void;
  updateQuickLink: (id: string, title: string, url: string) => void;
  removeQuickLink: (id: string) => void;
  moveQuickLink: (id: string, direction: "up" | "down") => void;
  exportBackupJson: () => string;
  importBackupJson: (rawJson: string) => { ok: true } | { ok: false; error: string };
}

export const SettingsContext = createContext<SettingsContextValue | null>(null);

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return ctx;
}
