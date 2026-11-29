import type { PrayerName } from "./settings";

export interface QuickLink {
  id: string;
  title: string;
  url: string;
  sortOrder: number;
  createdAt: number;
}

export interface PrayerSlotDisplay {
  name: PrayerName;
  time24: string;
  formattedTime: string;
  isNext: boolean;
}

export interface DailyAyahContent {
  surahNumber: number;
  ayahNumber: number;
  globalAyahNumber: number;
  surahNameArabic: string;
  surahNameEnglish: string;
  surahNameBengali: string;
  arabicText: string;
  bengaliTranslation: string;
  englishTranslation: string;
  bengaliEditionLabel: string;
  englishEditionLabel: string;
  sourceLabel: string;
  isPreview?: boolean;
}

export interface DuaEntry {
  id: string;
  categoryEn: string;
  categoryBn: string;
  titleEn: string;
  titleBn: string;
  arabicText: string;
  transliteration?: string;
  bengaliMeaning: string;
  englishMeaning: string;
  referenceEn: string;
  referenceBn: string;
  sourceUrl?: string;
}

export interface QuranBookmark {
  id: string;
  surahNumber: number;
  ayahNumber: number;
  surahNameEnglish: string;
  note?: string;
  createdAt: number;
}
