import type { DailyAyahContent, DuaEntry, QuickLink } from "@/types/dashboard";

export const PREVIEW_DAILY_AYAH: DailyAyahContent = {
  surahNumber: 94,
  ayahNumber: 5,
  globalAyahNumber: 6095,
  surahNameArabic: "سُورَةُ الشَّرۡحِ",
  surahNameEnglish: "Ash-Sharh",
  surahNameBengali: "আশ-শারহ",
  arabicText: "فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا",
  bengaliTranslation: "নিশ্চয় কষ্টের সাথে স্বস্তি রয়েছে।",
  englishTranslation: "For indeed, with hardship [will be] ease.",
  bengaliEditionLabel: "Muhiuddin Khan (bn.bengali)",
  englishEditionLabel: "Saheeh International (en.sahih)",
  sourceLabel: "AlQuran.cloud · Uthmani",
  isPreview: true,
};

export const PREVIEW_DAILY_DUA: DuaEntry = {
  id: "rabbana-hasanah-2-201",
  categoryEn: "Comprehensive Supplication",
  categoryBn: "সারগর্ভ দোয়া",
  titleEn: "Good in Both Worlds",
  titleBn: "দুনিয়া ও আখেরাতের কল্যাণ",
  arabicText: "رَبَّنَآ ءَاتِنَا فِى ٱلدُّنْيَا حَسَنَةًۭ وَفِى ٱلْءَاخِرَةِ حَسَنَةًۭ وَقِنَا عَذَابَ ٱلنَّارِ",
  transliteration:
    "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar.",
  bengaliMeaning:
    "হে আমাদের রব, আমাদেরকে দুনিয়াতে কল্যাণ দান করুন এবং আখেরাতেও কল্যাণ দান করুন, আর আমাদেরকে আগুনের শাস্তি থেকে রক্ষা করুন।",
  englishMeaning:
    "Our Lord, give us in this world [that which is] good and in the Hereafter [that which is] good and protect us from the punishment of the Fire.",
  referenceEn: "Al-Qur'an · Surah Al-Baqarah (2:201)",
  referenceBn: "আল-কুরআন · সূরা আল-বাকারা (২:২০১)",
};

export const DEFAULT_QUICK_LINKS: QuickLink[] = [
  {
    id: "ql-quran-com",
    title: "Quran.com",
    url: "https://quran.com/",
    sortOrder: 0,
    createdAt: 1,
  },
  {
    id: "ql-sunnah-com",
    title: "Sunnah.com",
    url: "https://sunnah.com/",
    sortOrder: 1,
    createdAt: 2,
  },
];
