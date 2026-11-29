export type UiLanguage = "en" | "bn";
export type ThemeMode = "dark" | "light" | "system";
export type BackgroundStyle = "geometry" | "gradient";
export type ReducedMotionPreference = "system" | "reduce" | "no-preference";
export type AsrSchool = "hanafi" | "standard";
export type SearchEngine = "google" | "duckduckgo" | "bing";

export type PrayerName = "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha";

export interface DeenTabSettings {
  language: UiLanguage;
  theme: ThemeMode;
  backgroundStyle: BackgroundStyle;
  reducedMotion: ReducedMotionPreference;
  clockFormat: "12h" | "24h";
  showSeconds: boolean;
  search: {
    engine: SearchEngine;
  };
  location: {
    mode: "manual" | "geolocation";
    city: string;
    country: string;
    latitude?: number;
    longitude?: number;
    timezone: string;
  };
  prayer: {
    calculationMethod: number;
    asrSchool: AsrSchool;
    adjustmentsMinutes: Partial<Record<PrayerName, number>>;
  };
  quran: {
    arabicEdition: string;
    bengaliEdition: string;
    englishEdition: string;
    audioEdition: string;
  };
  dashboard: {
    showSearchBar: boolean;
    showDua: boolean;
    showQuickLinks: boolean;
    showHadith: boolean;
  };
}

export const DEFAULT_SETTINGS: DeenTabSettings = {
  language: "en",
  theme: "dark",
  backgroundStyle: "geometry",
  reducedMotion: "system",
  clockFormat: "12h",
  showSeconds: false,
  search: {
    engine: "google",
  },
  location: {
    mode: "manual",
    city: "Dhaka",
    country: "Bangladesh",
    latitude: 23.8103,
    longitude: 90.4125,
    timezone: "Asia/Dhaka",
  },
  prayer: {
    calculationMethod: 1, // University of Islamic Sciences, Karachi (verified against AlAdhan /methods in Phase 2)
    asrSchool: "hanafi",
    adjustmentsMinutes: {},
  },
  quran: {
    arabicEdition: "quran-uthmani",
    bengaliEdition: "bn.bengali",
    englishEdition: "en.sahih",
    audioEdition: "ar.alafasy",
  },
  dashboard: {
    showSearchBar: true,
    showDua: true,
    showQuickLinks: true,
    showHadith: false,
  },
};
