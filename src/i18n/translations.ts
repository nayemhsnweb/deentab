import type { PrayerName, UiLanguage } from "@/types/settings";

export interface TranslationStrings {
  brand: {
    name: string;
    tagline: string;
  };
  header: {
    tools: string;
    settings: string;
    languageLabel: string;
    switchToEnglish: string;
    switchToBengali: string;
    themeToggle: string;
    themeDark: string;
    themeLight: string;
    themeSystem: string;
  };
  greeting: {
    assalamuAlaikum: string;
    dawn: string;
    morning: string;
    afternoon: string;
    evening: string;
    night: string;
  };
  prayer: {
    sectionTitle: string;
    nextPrayer: string;
    tomorrowFajrLabel: string;
    nextBadge: string;
    sunriseLabel: string;
    offlineSavedPrefix: string;
    loadingLabel: string;
    errorMessage: string;
    retry: string;
    disclaimer: string;
    names: Record<PrayerName, string>;
  };
  ayah: {
    heading: string;
    copy: string;
    copied: string;
    listenAudio: string;
    pauseAudio: string;
    openReader: string;
    bengaliLabel: string;
    englishLabel: string;
    surahLabel: string;
    ayahLabel: string;
    offlineSavedPrefix: string;
    loadingLabel: string;
    errorMessage: string;
    retry: string;
    sourcePrefix: string;
  };
  dua: {
    heading: string;
    copy: string;
    copied: string;
    referenceLabel: string;
    previous: string;
    next: string;
    today: string;
  };
  quickLinks: {
    heading: string;
    addLink: string;
    emptyState: string;
    titlePlaceholder: string;
    urlPlaceholder: string;
    save: string;
    cancel: string;
    edit: string;
    remove: string;
    moveUp: string;
    moveDown: string;
    invalidUrl: string;
    invalidTitle: string;
  };
  search: {
    placeholder: string;
    inputLabel: string;
    submitLabel: string;
    engineLabel: string;
  };
  settings: {
    title: string;
    subtitle: string;
    close: string;
    tabs: {
      appearance: string;
      language: string;
      prayer: string;
      quran: string;
      dashboard: string;
      privacy: string;
    };
    appearance: {
      themeLabel: string;
      themeDark: string;
      themeLight: string;
      themeSystem: string;
      backgroundLabel: string;
      backgroundGeometry: string;
      backgroundGradient: string;
      reducedMotionLabel: string;
      motionSystem: string;
      motionReduce: string;
      motionNormal: string;
      clockFormatLabel: string;
      format12h: string;
      format24h: string;
      showSecondsLabel: string;
    };
    language: {
      label: string;
      description: string;
      english: string;
      bengali: string;
    };
    prayer: {
      locationTitle: string;
      presetLabel: string;
      presetPlaceholder: string;
      cityLabel: string;
      countryLabel: string;
      applyLocation: string;
      locationApplied: string;
      useGeolocation: string;
      locating: string;
      clearGeolocation: string;
      geoActivePrefix: string;
      geoPrivacyNote: string;
      geoUnsupported: string;
      geoDenied: string;
      timezoneLabel: string;
      asrSchoolLabel: string;
      asrHanafi: string;
      asrStandard: string;
      methodLabel: string;
      adjustmentsTitle: string;
      adjustmentsHint: string;
      resetAdjustments: string;
    };
    quran: {
      editionsTitle: string;
      arabicEditionLabel: string;
      bengaliEditionLabel: string;
      englishEditionLabel: string;
      audioEditionLabel: string;
      editionNote: string;
    };
    dashboard: {
      cardsTitle: string;
      showSearchBarLabel: string;
      searchEngineLabel: string;
      showDuaLabel: string;
      showQuickLinksLabel: string;
      showHadithLabel: string;
    };
    privacy: {
      title: string;
      summary: string;
      localOnlyBadge: string;
      locationStatusLabel: string;
      locationStatusGps: string;
      locationStatusManual: string;
      clearCacheButton: string;
      clearCacheConfirm: string;
      removeLocationButton: string;
      removeLocationConfirm: string;
      exportButton: string;
      importButton: string;
      importConfirm: string;
      resetButton: string;
      resetConfirm: string;
    };
  };
  support: {
    label: string;
    ariaLabel: string;
  };
  tools: {
    title: string;
    subtitle: string;
    close: string;
    tabs: {
      quran: string;
      hadith: string;
      tasbih: string;
      qibla: string;
    };
  };
}

const en: TranslationStrings = {
  brand: {
    name: "DeenTab",
    tagline: "Your Daily Islamic Companion",
  },
  header: {
    tools: "Tools",
    settings: "Settings",
    languageLabel: "Interface language",
    switchToEnglish: "Switch to English",
    switchToBengali: "Switch to Bengali",
    themeToggle: "Cycle theme",
    themeDark: "Dark",
    themeLight: "Light",
    themeSystem: "System",
  },
  greeting: {
    assalamuAlaikum: "Assalamu Alaikum",
    dawn: "Blessed Fajr hours",
    morning: "Peaceful morning",
    afternoon: "Remember Allah in your day",
    evening: "Tranquil evening",
    night: "Serene night",
  },
  prayer: {
    sectionTitle: "Daily Prayer Times",
    nextPrayer: "Next prayer",
    tomorrowFajrLabel: "Tomorrow's",
    nextBadge: "Next",
    sunriseLabel: "Sunrise",
    offlineSavedPrefix: "Offline · saved from",
    loadingLabel: "Loading prayer times",
    errorMessage: "Unable to load live prayer times.",
    retry: "Retry",
    disclaimer: "Times may differ slightly from local mosque timetables.",
    names: {
      Fajr: "Fajr",
      Dhuhr: "Dhuhr",
      Asr: "Asr",
      Maghrib: "Maghrib",
      Isha: "Isha",
    },
  },
  ayah: {
    heading: "Daily Ayah",
    copy: "Copy",
    copied: "Copied",
    listenAudio: "Listen",
    pauseAudio: "Pause",
    openReader: "Quran Reader",
    bengaliLabel: "Bengali",
    englishLabel: "English",
    surahLabel: "Surah",
    ayahLabel: "Ayah",
    offlineSavedPrefix: "Offline · saved from",
    loadingLabel: "Loading daily Ayah",
    errorMessage: "Unable to load the daily Ayah from AlQuran.cloud.",
    retry: "Retry",
    sourcePrefix: "Source",
  },
  dua: {
    heading: "Daily Dua",
    copy: "Copy",
    copied: "Copied",
    referenceLabel: "Reference",
    previous: "Previous dua",
    next: "Next dua",
    today: "Today",
  },
  quickLinks: {
    heading: "Quick Shortcuts",
    addLink: "Add shortcut",
    emptyState: "Add your favorite websites for fast one-click access.",
    titlePlaceholder: "Title (e.g. Quran.com)",
    urlPlaceholder: "https://example.com",
    save: "Save",
    cancel: "Cancel",
    edit: "Edit shortcut",
    remove: "Remove shortcut",
    moveUp: "Move shortcut earlier",
    moveDown: "Move shortcut later",
    invalidUrl: "Please enter a valid http:// or https:// URL.",
    invalidTitle: "Please enter a title for the shortcut.",
  },
  search: {
    placeholder: "Search the web or enter URL...",
    inputLabel: "Search the web or enter URL",
    submitLabel: "Search",
    engineLabel: "Search engine",
  },
  settings: {
    title: "Settings",
    subtitle: "Stored locally on this device. No account or cloud sync.",
    close: "Close settings",
    tabs: {
      appearance: "Appearance",
      language: "Language",
      prayer: "Prayer",
      quran: "Quran",
      dashboard: "Dashboard",
      privacy: "Privacy",
    },
    appearance: {
      themeLabel: "Theme",
      themeDark: "Dark",
      themeLight: "Light",
      themeSystem: "System",
      backgroundLabel: "Background texture",
      backgroundGeometry: "Subtle Islamic Geometry",
      backgroundGradient: "Calm Emerald Gradient",
      reducedMotionLabel: "Motion preference",
      motionSystem: "System default",
      motionReduce: "Reduce motion",
      motionNormal: "Standard motion",
      clockFormatLabel: "Clock format",
      format12h: "12-hour",
      format24h: "24-hour",
      showSecondsLabel: "Show seconds in clock",
    },
    language: {
      label: "Interface language",
      description: "Arabic Quran and Dua script stays right-to-left in both languages.",
      english: "English",
      bengali: "বাংলা (Bengali)",
    },
    prayer: {
      locationTitle: "Location & Calculation",
      presetLabel: "Quick city preset",
      presetPlaceholder: "Choose a city preset...",
      cityLabel: "City",
      countryLabel: "Country",
      applyLocation: "Apply city",
      locationApplied: "Location updated",
      useGeolocation: "Use current location (GPS)",
      locating: "Getting location...",
      clearGeolocation: "Switch back to manual city",
      geoActivePrefix: "Using GPS coordinates",
      geoPrivacyNote:
        "Coordinates are sent only to AlAdhan to calculate prayer times and stay stored locally on your device.",
      geoUnsupported: "Geolocation is not supported in this browser environment.",
      geoDenied: "Location permission was denied or unavailable. You can use manual city entry.",
      timezoneLabel: "Detected / active timezone",
      asrSchoolLabel: "Asr Madhhab",
      asrHanafi: "Hanafi",
      asrStandard: "Standard (Shafi / Maliki / Hanbali)",
      methodLabel: "Calculation method",
      adjustmentsTitle: "User time adjustments (minutes)",
      adjustmentsHint: "Optional local offset per prayer (-30 to +30 min).",
      resetAdjustments: "Reset adjustments",
    },
    quran: {
      editionsTitle: "Preferred Quran Editions",
      arabicEditionLabel: "Arabic script",
      bengaliEditionLabel: "Bengali translation",
      englishEditionLabel: "English translation",
      audioEditionLabel: "Audio reciter",
      editionNote:
        "All editions are verified for identical Surah and Ayah alignment via AlQuran.cloud.",
    },
    dashboard: {
      cardsTitle: "Dashboard Cards",
      showSearchBarLabel: "Show Web Search bar",
      searchEngineLabel: "Default search engine",
      showDuaLabel: "Show Daily Dua card",
      showQuickLinksLabel: "Show Quick Shortcuts bar",
      showHadithLabel: "Show Hadith of the Day card",
    },
    privacy: {
      title: "Privacy & Local Data",
      summary:
        "DeenTab runs completely client-side with zero telemetry, zero ads, and no backend server. Settings are stored in Chrome local storage and API caches in IndexedDB.",
      localOnlyBadge: "100% Local-First",
      locationStatusLabel: "Location mode",
      locationStatusGps: "GPS coordinates stored locally",
      locationStatusManual: "Manual city (no GPS permission used)",
      clearCacheButton: "Clear cached API data",
      clearCacheConfirm: "Cached API data cleared.",
      removeLocationButton: "Reset saved location",
      removeLocationConfirm: "Saved location reset to defaults.",
      exportButton: "Export settings & links (JSON)",
      importButton: "Import backup (JSON)",
      importConfirm: "Backup restored successfully.",
      resetButton: "Reset all settings",
      resetConfirm: "Settings restored to defaults.",
    },
  },
  support: {
    label: "Support nayemhossain",
    ariaLabel: "Support nayemhossain on SupportKori (opens in a new tab)",
  },
  tools: {
    title: "Islamic Tools",
    subtitle: "Focused utilities kept separate from your calm Home dashboard.",
    close: "Close tools",
    tabs: {
      quran: "Quran Reader",
      hadith: "Hadith",
      tasbih: "Tasbih",
      qibla: "Qibla",
    },
  },
};

const bn: TranslationStrings = {
  brand: {
    name: "DeenTab",
    tagline: "আপনার প্রতিদিনের ইসলামিক সঙ্গী",
  },
  header: {
    tools: "টুলস",
    settings: "সেটিংস",
    languageLabel: "ভাষা নির্বাচন",
    switchToEnglish: "ইংরেজিতে পরিবর্তন করুন",
    switchToBengali: "বাংলায় পরিবর্তন করুন",
    themeToggle: "থিম পরিবর্তন করুন",
    themeDark: "ডার্ক",
    themeLight: "লাইট",
    themeSystem: "সিস্টেম",
  },
  greeting: {
    assalamuAlaikum: "আসসালামু আলাইকুম",
    dawn: "বরকতময় ফজর",
    morning: "প্রশান্ত সকাল",
    afternoon: "ব্যস্ততার মাঝেও আল্লাহর স্মরণ",
    evening: "শান্ত সন্ধ্যা",
    night: "নীরব রাত",
  },
  prayer: {
    sectionTitle: "দৈনিক নামাজের সময়সূচি",
    nextPrayer: "পরবর্তী নামাজ",
    tomorrowFajrLabel: "আগামীকালের",
    nextBadge: "পরবর্তী",
    sunriseLabel: "সূর্যোদয়",
    offlineSavedPrefix: "অফলাইন · সংরক্ষিত তারিখ",
    loadingLabel: "নামাজের সময় লোড হচ্ছে",
    errorMessage: "লাইভ নামাজের সময়সূচি লোড করা যায়নি।",
    retry: "আবার চেষ্টা",
    disclaimer: "স্থানীয় মসজিদের জামাতের সময়ের সাথে সামান্য পার্থক্য হতে পারে।",
    names: {
      Fajr: "ফজর",
      Dhuhr: "যোহর",
      Asr: "আসর",
      Maghrib: "মাগরিব",
      Isha: "ইশা",
    },
  },
  ayah: {
    heading: "আজকের আয়াত",
    copy: "কপি",
    copied: "কপি হয়েছে",
    listenAudio: "শুনুন",
    pauseAudio: "বিরতি",
    openReader: "কুরআন পাঠক",
    bengaliLabel: "বাংলা",
    englishLabel: "English",
    surahLabel: "সূরা",
    ayahLabel: "আয়াত",
    offlineSavedPrefix: "অফলাইন · সংরক্ষিত তারিখ",
    loadingLabel: "আজকের আয়াত লোড হচ্ছে",
    errorMessage: "AlQuran.cloud থেকে আজকের আয়াত লোড করা যায়নি।",
    retry: "আবার চেষ্টা",
    sourcePrefix: "উৎস",
  },
  dua: {
    heading: "প্রতিদিনের দোয়া",
    copy: "কপি",
    copied: "কপি হয়েছে",
    referenceLabel: "সূত্র",
    previous: "আগের দোয়া",
    next: "পরের দোয়া",
    today: "আজকের",
  },
  quickLinks: {
    heading: "দ্রুত শর্টকাট",
    addLink: "শর্টকাট যোগ করুন",
    emptyState: "এক ক্লিকে দ্রুত খোলার জন্য আপনার পছন্দের ওয়েবসাইট যোগ করুন।",
    titlePlaceholder: "শিরোনাম (যেমন: Quran.com)",
    urlPlaceholder: "https://example.com",
    save: "সংরক্ষণ",
    cancel: "বাতিল",
    edit: "শর্টকাট সম্পাদনা",
    remove: "শর্টকাট মুছুন",
    moveUp: "আগে নিন",
    moveDown: "পরে নিন",
    invalidUrl: "অনুগ্রহ করে সঠিক http:// বা https:// ঠিকানা দিন।",
    invalidTitle: "অনুগ্রহ করে শর্টকাটের একটি শিরোনাম দিন।",
  },
  search: {
    placeholder: "ওয়েবে খুঁজুন বা URL...",
    inputLabel: "ওয়েবে খুঁজুন বা URL লিখুন",
    submitLabel: "খুঁজুন",
    engineLabel: "সার্চ ইঞ্জিন",
  },
  settings: {
    title: "সেটিংস",
    subtitle: "সকল তথ্য আপনার ডিভাইসেই সংরক্ষিত থাকে। কোনো অ্যাকাউন্ট বা সার্ভার নেই।",
    close: "সেটিংস বন্ধ করুন",
    tabs: {
      appearance: "চেহারা",
      language: "ভাষা",
      prayer: "নামাজ",
      quran: "কুরআন",
      dashboard: "ড্যাশবোর্ড",
      privacy: "গোপনীয়তা",
    },
    appearance: {
      themeLabel: "থিম",
      themeDark: "ডার্ক",
      themeLight: "লাইট",
      themeSystem: "সিস্টেম",
      backgroundLabel: "ব্যাকগ্রাউন্ড ধরন",
      backgroundGeometry: "সূক্ষ্ম ইসলামিক জ্যামিতি",
      backgroundGradient: "শান্ত এমারেল্ড গ্রেডিয়েন্ট",
      reducedMotionLabel: "মোশন পছন্দ",
      motionSystem: "সিস্টেম অনুযায়ী",
      motionReduce: "কম অ্যানিমেশন",
      motionNormal: "স্বাভাবিক অ্যানিমেশন",
      clockFormatLabel: "ঘড়ির ধরন",
      format12h: "১২-ঘণ্টা",
      format24h: "২৪-ঘণ্টা",
      showSecondsLabel: "ঘড়িতে সেকেন্ড দেখান",
    },
    language: {
      label: "ইন্টারফেস ভাষা",
      description: "উভয় ভাষাতেই আরবি কুরআন ও দোয়া ডান-থেকে-বাম (RTL) বিন্যাসে থাকবে।",
      english: "English",
      bengali: "বাংলা",
    },
    prayer: {
      locationTitle: "অবস্থান ও হিসাব পদ্ধতি",
      presetLabel: "দ্রুত শহর নির্বাচন",
      presetPlaceholder: "একটি শহর বেছে নিন...",
      cityLabel: "শহর",
      countryLabel: "দেশ",
      applyLocation: "শহর প্রয়োগ করুন",
      locationApplied: "অবস্থান হালনাগাদ হয়েছে",
      useGeolocation: "বর্তমান অবস্থান ব্যবহার করুন (GPS)",
      locating: "অবস্থান নেওয়া হচ্ছে...",
      clearGeolocation: "ম্যানুয়াল শহরে ফিরে যান",
      geoActivePrefix: "বর্তমান GPS স্থানাঙ্ক",
      geoPrivacyNote:
        "নামাজের সময় হিসাবের জন্য স্থানাঙ্ক শুধুমাত্র AlAdhan-এ পাঠানো হয় এবং আপনার ডিভাইসেই সংরক্ষিত থাকে।",
      geoUnsupported: "এই ব্রাউজারে লোকেশন সেবা উপলব্ধ নয়।",
      geoDenied: "লোকেশন অনুমতি পাওয়া যায়নি। আপনি ম্যানুয়াল শহর ব্যবহার করতে পারেন।",
      timezoneLabel: "সক্রিয় সময় অঞ্চল",
      asrSchoolLabel: "আসরের মাযহাব",
      asrHanafi: "হানাফি",
      asrStandard: "স্ট্যান্ডার্ড (শাফেয়ী / মালিকি / হাম্বলি)",
      methodLabel: "হিসাব পদ্ধতি",
      adjustmentsTitle: "ব্যক্তিগত সময় সমন্বয় (মিনিট)",
      adjustmentsHint: "প্রতি ওয়াক্তের জন্য ঐচ্ছিক সমন্বয় (-৩০ থেকে +৩০ মিনিট)।",
      resetAdjustments: "সমন্বয় রিসেট",
    },
    quran: {
      editionsTitle: "পছন্দের কুরআন অনুবাদ",
      arabicEditionLabel: "আরবি পাঠ",
      bengaliEditionLabel: "বাংলা অনুবাদ",
      englishEditionLabel: "ইংরেজি অনুবাদ",
      audioEditionLabel: "তেলাওয়াতকারী (অডিও)",
      editionNote: "প্রতিটি অনুবাদ AlQuran.cloud থেকে অভিন্ন সূরা ও আয়াত মিলিয়ে যাচাই করা হয়।",
    },
    dashboard: {
      cardsTitle: "ড্যাশবোর্ড কার্ড",
      showSearchBarLabel: "ওয়েব সার্চ বার দেখান",
      searchEngineLabel: "ডিফল্ট সার্চ ইঞ্জিন",
      showDuaLabel: "দৈনিক দোয়া কার্ড দেখান",
      showQuickLinksLabel: "দ্রুত শর্টকাট বার দেখান",
      showHadithLabel: "হোমে আজকের হাদিস কার্ড দেখান",
    },
    privacy: {
      title: "গোপনীয়তা ও লোকাল ডেটা",
      summary:
        "DeenTab সম্পূর্ণ আপনার ব্রাউজারেই চলে—কোনো ট্র্যাকিং, বিজ্ঞাপন বা ব্যাকএন্ড সার্ভার নেই। সেটিংস Chrome লোকাল স্টোরেজে এবং ক্যাশ IndexedDB-তে থাকে।",
      localOnlyBadge: "১০০% লোকাল-ফার্স্ট",
      locationStatusLabel: "লোকেশন ধরন",
      locationStatusGps: "ডিভাইসে সংরক্ষিত GPS স্থানাঙ্ক",
      locationStatusManual: "ম্যানুয়াল শহর (কোনো GPS অনুমতি ব্যবহৃত হয়নি)",
      clearCacheButton: "ক্যাশ করা API ডেটা মুছুন",
      clearCacheConfirm: "ক্যাশ করা ডেটা মুছে ফেলা হয়েছে।",
      removeLocationButton: "সংরক্ষিত অবস্থান রিসেট করুন",
      removeLocationConfirm: "অবস্থান ডিফল্ট অবস্থায় ফিরেছে।",
      exportButton: "সেটিংস ও লিংক এক্সপোর্ট (JSON)",
      importButton: "ব্যাকআপ ইমপোর্ট (JSON)",
      importConfirm: "ব্যাকআপ সফলভাবে পুনরুদ্ধার হয়েছে।",
      resetButton: "সব সেটিংস রিসেট করুন",
      resetConfirm: "সেটিংস ডিফল্ট অবস্থায় ফিরেছে।",
    },
  },
  support: {
    label: "Support nayemhossain",
    ariaLabel: "SupportKori-তে nayemhossain-কে সহায়তা করুন (নতুন ট্যাবে খুলবে)",
  },
  tools: {
    title: "ইসলামিক টুলস",
    subtitle: "মূল ড্যাশবোর্ড পরিচ্ছন্ন রাখতে সহায়ক টুলসমূহ আলাদাভাবে সাজানো হয়েছে।",
    close: "টুলস বন্ধ করুন",
    tabs: {
      quran: "কুরআন পাঠক",
      hadith: "হাদিস",
      tasbih: "তাসবিহ",
      qibla: "কিবলা",
    },
  },
};

export function getTranslations(language: UiLanguage): TranslationStrings {
  return language === "bn" ? bn : en;
}
