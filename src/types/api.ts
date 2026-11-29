import type { AsrSchool } from "./settings";

export interface QuranEdition {
  identifier: string;
  language: string;
  name: string;
  englishName: string;
  format: "text" | "audio";
  type: string;
  direction: "rtl" | "ltr" | null;
}

export interface QuranSurahMeta {
  number: number;
  nameArabic: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
}

export interface DailyAyahRecord {
  id: string;
  date: string;
  surahNumber: number;
  ayahNumber: number;
  globalAyahNumber: number;
  surahNameArabic: string;
  surahNameEnglish: string;
  arabicText: string;
  bengaliTranslation: string;
  englishTranslation: string;
  arabicEditionId: string;
  bengaliEditionId: string;
  bengaliEditionName: string;
  englishEditionId: string;
  englishEditionName: string;
  source: "alquran-cloud";
  fetchedAt: number;
}

export interface QuranSurahVerse {
  numberInSurah: number;
  globalAyahNumber: number;
  arabicText: string;
  bengaliTranslation: string;
  englishTranslation: string;
  juz: number;
  page: number;
}

export interface QuranSurahContent {
  surah: QuranSurahMeta;
  arabicEditionId: string;
  bengaliEditionId: string;
  bengaliEditionName: string;
  englishEditionId: string;
  englishEditionName: string;
  verses: QuranSurahVerse[];
  fetchedAt: number;
}

export interface AlAdhanMethod {
  id: number;
  name: string;
}

export interface HijriDateInfo {
  date: string;
  day: string;
  monthNumber: number;
  monthEn: string;
  monthAr: string;
  year: string;
  weekdayEn: string;
  weekdayAr: string;
}

export interface PrayerDayRecord {
  id: string;
  date: string; // YYYY-MM-DD local date
  timezone: string;
  latitude: number;
  longitude: number;
  city?: string;
  country?: string;
  calculationMethod: number;
  calculationMethodName: string;
  asrSchool: AsrSchool;
  timings: {
    Fajr: string;
    Sunrise: string;
    Dhuhr: string;
    Asr: string;
    Sunset?: string;
    Maghrib: string;
    Isha: string;
  };
  hijriDate?: HijriDateInfo;
  fetchedAt: number;
  provider: "aladhan";
}

export interface QiblaDirectionRecord {
  latitude: number;
  longitude: number;
  directionDegrees: number;
  fetchedAt: number;
}

export interface HadithCollectionMeta {
  name: string;
  englishTitle: string;
  arabicTitle?: string;
  totalAvailableHadith: number;
}

export interface HadithRecord {
  id: string;
  date: string;
  collection: string;
  collectionTitle: string;
  bookNumber?: string;
  chapterTitle?: string;
  hadithNumber: string;
  narrator?: string;
  arabicText?: string;
  englishText?: string;
  grade?: string;
  referenceText: string;
  sourceName: "Kafela Hadith API";
  fetchedAt: number;
}

export interface ServiceResult<T> {
  data: T;
  fromCache: boolean;
  isStale: boolean;
  cachedAt: number;
  warning?: string;
}
