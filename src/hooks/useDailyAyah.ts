import { useCallback, useEffect, useMemo, useState } from "react";
import { getDailyAyahWithCache, getEditionsWithCache } from "@/services/api/alquranCloudClient";
import type { DailyAyahRecord, QuranEdition } from "@/types/api";
import type { DeenTabSettings } from "@/types/settings";
import { getDailyAyahGlobalNumber } from "@/utils/dailySelection";
import { getLocalDateYmd } from "@/utils/prayerTime";

export const FALLBACK_BENGALI_EDITIONS: ReadonlyArray<QuranEdition> = [
  {
    identifier: "bn.bengali",
    language: "bn",
    name: "মুহিউদ্দীন খান",
    englishName: "Muhiuddin Khan",
    format: "text",
    type: "translation",
    direction: "ltr",
  },
  {
    identifier: "bn.hoque",
    language: "bn",
    name: "জহুরুল হক",
    englishName: "Zohurul Hoque",
    format: "text",
    type: "translation",
    direction: "ltr",
  },
];

export const FALLBACK_ENGLISH_EDITIONS: ReadonlyArray<QuranEdition> = [
  {
    identifier: "en.sahih",
    language: "en",
    name: "Saheeh International",
    englishName: "Saheeh International",
    format: "text",
    type: "translation",
    direction: "ltr",
  },
  {
    identifier: "en.hilali",
    language: "en",
    name: "Hilali & Khan",
    englishName: "Muhammad Taqi-ud-Din al-Hilali and Muhammad Muhsin Khan",
    format: "text",
    type: "translation",
    direction: "ltr",
  },
  {
    identifier: "en.pickthall",
    language: "en",
    name: "Pickthall",
    englishName: "Mohammed Marmaduke William Pickthall",
    format: "text",
    type: "translation",
    direction: "ltr",
  },
  {
    identifier: "en.asad",
    language: "en",
    name: "Asad",
    englishName: "Muhammad Asad",
    format: "text",
    type: "translation",
    direction: "ltr",
  },
];

export const FALLBACK_AUDIO_EDITIONS: ReadonlyArray<QuranEdition> = [
  {
    identifier: "ar.alafasy",
    language: "ar",
    name: "مشاري العفاسي",
    englishName: "Mishary Rashid Alafasy",
    format: "audio",
    type: "versebyverse",
    direction: null,
  },
  {
    identifier: "ar.husary",
    language: "ar",
    name: "محمود خليل الحصري",
    englishName: "Mahmoud Khalil Al-Husary",
    format: "audio",
    type: "versebyverse",
    direction: null,
  },
  {
    identifier: "ar.shaatree",
    language: "ar",
    name: "أبو بكر الشاطري",
    englishName: "Abu Bakr Ash-Shaatree",
    format: "audio",
    type: "versebyverse",
    direction: null,
  },
  {
    identifier: "ar.abdulbasitmurattal",
    language: "ar",
    name: "عبد الباسط عبد الصمد",
    englishName: "Abdul Basit (Murattal)",
    format: "audio",
    type: "versebyverse",
    direction: null,
  },
];

export interface DailyAyahHookState {
  ayah: DailyAyahRecord | null;
  bengaliEditions: readonly QuranEdition[];
  englishEditions: readonly QuranEdition[];
  audioEditions: readonly QuranEdition[];
  loading: boolean;
  error: string | null;
  isFromCache: boolean;
  isStale: boolean;
  refresh: () => void;
}

interface FetchState {
  resolvedKey: string;
  ayah: DailyAyahRecord | null;
  error: string | null;
  isFromCache: boolean;
  isStale: boolean;
}

export function useDailyAyah(
  settings: DeenTabSettings,
  now: Date,
  effectiveTimezone: string,
): DailyAyahHookState {
  const [bengaliEditions, setBengaliEditions] =
    useState<readonly QuranEdition[]>(FALLBACK_BENGALI_EDITIONS);
  const [englishEditions, setEnglishEditions] =
    useState<readonly QuranEdition[]>(FALLBACK_ENGLISH_EDITIONS);
  const [audioEditions, setAudioEditions] =
    useState<readonly QuranEdition[]>(FALLBACK_AUDIO_EDITIONS);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [state, setState] = useState<FetchState>({
    resolvedKey: "",
    ayah: null,
    error: null,
    isFromCache: false,
    isStale: false,
  });

  const localDateYmd = getLocalDateYmd(now, effectiveTimezone);
  const globalAyahNumber = getDailyAyahGlobalNumber(localDateYmd);
  const { arabicEdition, bengaliEdition, englishEdition } = settings.quran;

  const activeQueryKey = useMemo(
    () =>
      JSON.stringify({
        localDateYmd,
        globalAyahNumber,
        arabicEdition,
        bengaliEdition,
        englishEdition,
        reloadNonce,
      }),
    [localDateYmd, globalAyahNumber, arabicEdition, bengaliEdition, englishEdition, reloadNonce],
  );

  const refresh = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    void getEditionsWithCache({ format: "text", language: "bn" }, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted && res.data.length > 0) {
          setBengaliEditions(res.data);
        }
      })
      .catch(() => {
        // Keep verified fallback Bengali editions when offline.
      });

    void getEditionsWithCache({ format: "text", language: "en" }, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted && res.data.length > 0) {
          setEnglishEditions(res.data);
        }
      })
      .catch(() => {
        // Keep verified fallback English editions when offline.
      });

    void getEditionsWithCache({ format: "audio" }, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          const verseByVerse = res.data.filter(
            (ed) =>
              ed.language === "ar" &&
              !ed.identifier.endsWith("-2") &&
              (ed.type === "versebyverse" ||
                ed.identifier === "ar.abdulbasitmurattal" ||
                ed.identifier === "ar.minshawi" ||
                ed.identifier === "ar.minshawimujawwad"),
          );
          if (verseByVerse.length > 0) {
            setAudioEditions(verseByVerse);
          }
        }
      })
      .catch(() => {
        // Keep verified fallback audio editions when offline.
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    void getDailyAyahWithCache(
      globalAyahNumber,
      {
        arabicEditionId: arabicEdition,
        bengaliEditionId: bengaliEdition,
        englishEditionId: englishEdition,
      },
      localDateYmd,
      controller.signal,
      (staleRecord) => {
        if (!active || controller.signal.aborted) return;
        setState({
          resolvedKey: activeQueryKey,
          ayah: staleRecord,
          error: null,
          isFromCache: true,
          isStale: true,
        });
      },
    )
      .then((res) => {
        if (!active || controller.signal.aborted) return;
        setState({
          resolvedKey: activeQueryKey,
          ayah: res.data,
          error: null,
          isFromCache: res.fromCache,
          isStale: res.isStale,
        });
      })
      .catch((err) => {
        if (!active || controller.signal.aborted) return;
        setState((prev) => ({
          ...prev,
          resolvedKey: activeQueryKey,
          error: err instanceof Error ? err.message : "Unable to load daily Quran ayah.",
        }));
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    activeQueryKey,
    localDateYmd,
    globalAyahNumber,
    arabicEdition,
    bengaliEdition,
    englishEdition,
  ]);

  return {
    ayah: state.ayah,
    bengaliEditions,
    englishEditions,
    audioEditions,
    loading: state.resolvedKey !== activeQueryKey,
    error: state.error,
    isFromCache: state.isFromCache,
    isStale: state.isStale,
    refresh,
  };
}
