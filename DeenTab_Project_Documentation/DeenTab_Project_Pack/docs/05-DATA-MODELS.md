# 05 — Local Data Models

All data below remains on the user's device. There is no remote user database.

## 1. Settings

```ts
export type UiLanguage = "en" | "bn";
export type ThemeMode = "dark" | "light" | "system";

export interface DeenTabSettings {
  language: UiLanguage;
  theme: ThemeMode;
  clockFormat: "12h" | "24h";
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
    asrSchool: "hanafi" | "standard";
    adjustmentsMinutes?: Partial<Record<
      "Fajr" | "Dhuhr" | "Asr" | "Maghrib" | "Isha",
      number
    >>;
  };
  quran: {
    arabicEdition: string;
    bengaliEdition: string;
    englishEdition: string;
    audioEdition: string;
  };
  dashboard: {
    showDua: boolean;
    showQuickLinks: boolean;
    showHadith: boolean;
  };
}
```

## 2. Prayer day cache

```ts
export interface PrayerDayCache {
  id: string; // `${date}:${latitude}:${longitude}:${method}:${school}`
  date: string; // local date YYYY-MM-DD
  timezone: string;
  latitude: number;
  longitude: number;
  calculationMethod: number;
  asrSchool: "hanafi" | "standard";
  timings: {
    Fajr: string;
    Sunrise: string;
    Dhuhr: string;
    Asr: string;
    Sunset?: string;
    Maghrib: string;
    Isha: string;
  };
  fetchedAt: number;
  provider: "aladhan";
}
```

## 3. Daily ayah

```ts
export interface DailyAyah {
  id: string; // `${date}:${surah}:${ayah}`
  date: string;
  surahNumber: number;
  ayahNumber: number;
  globalAyahNumber: number;
  arabicText: string;
  bengaliTranslation: string;
  englishTranslation: string;
  bengaliEditionId: string;
  englishEditionId: string;
  source: "alquran-cloud";
  fetchedAt: number;
}
```

## 4. Quran bookmark

```ts
export interface QuranBookmark {
  id: string;
  surahNumber: number;
  ayahNumber: number;
  note?: string;
  createdAt: number;
}
```

## 5. Quick link

```ts
export interface QuickLink {
  id: string;
  title: string;
  url: string;
  sortOrder: number;
  createdAt: number;
}
```

## 6. Hadith cache

```ts
export interface DailyHadith {
  id: string;
  date: string;
  collection: string;
  bookNumber?: number;
  hadithNumber?: string;
  arabicText?: string;
  englishText?: string;
  bengaliText?: string;
  grade?: string;
  sourceName: string;
  fetchedAt: number;
}
```

Only populate fields returned and verified by the source. Do not invent missing grades or Bengali translations.

## 7. Storage rules

- Settings: `chrome.storage.local`.
- Quick links: IndexedDB or `chrome.storage.local` if the collection remains small.
- Quran cache/bookmarks: IndexedDB.
- Cache metadata: IndexedDB.
- No sync storage by default.
- Export/import should use a user-initiated JSON file.
- Provide a “Clear cached content” action separate from “Reset all settings”.
