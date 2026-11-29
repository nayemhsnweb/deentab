import { CACHE_TTL_MS, getOrFetchWithCache } from "@/services/cache/cacheStore";
import type {
  DailyAyahRecord,
  QuranEdition,
  QuranSurahContent,
  QuranSurahMeta,
  QuranSurahVerse,
  ServiceResult,
} from "@/types/api";
import { ApiError, fetchJson } from "./httpClient";

const BASE_URL = "https://api.alquran.cloud/v1";
const AUDIO_CDN_BASE = "https://cdn.islamic.network/quran/audio";

interface RawEnvelope {
  code: number;
  status: string;
  data: unknown;
}

interface RawEdition {
  identifier: string;
  language: string;
  name: string;
  englishName: string;
  format: string;
  type: string;
  direction: string | null;
}

interface RawSurah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
}

interface RawAyahItem {
  number: number;
  text: string;
  numberInSurah: number;
  juz?: number;
  page?: number;
  edition: RawEdition;
  surah: RawSurah;
}

interface RawSurahEditionPayload {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
  edition: RawEdition;
  ayahs: Array<{
    number: number;
    text: string;
    numberInSurah: number;
    juz: number;
    page: number;
  }>;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function assertEnvelope(payload: unknown, url: string): RawEnvelope {
  if (!isObject(payload) || payload.code !== 200 || !("data" in payload)) {
    throw new ApiError("Unexpected AlQuran.cloud envelope shape", {
      code: "INVALID_RESPONSE",
      url,
    });
  }
  return payload as unknown as RawEnvelope;
}

function parseEdition(item: unknown, url: string): QuranEdition {
  if (
    !isObject(item) ||
    typeof item.identifier !== "string" ||
    typeof item.language !== "string" ||
    typeof item.name !== "string" ||
    typeof item.englishName !== "string" ||
    (item.format !== "text" && item.format !== "audio")
  ) {
    throw new ApiError("Invalid Quran edition object", { code: "INVALID_RESPONSE", url });
  }

  return {
    identifier: item.identifier,
    language: item.language,
    name: item.name,
    englishName: item.englishName,
    format: item.format,
    type: typeof item.type === "string" ? item.type : "translation",
    direction: item.direction === "rtl" || item.direction === "ltr" ? item.direction : null,
  };
}

function parseSurahMeta(item: unknown, url: string): QuranSurahMeta {
  if (
    !isObject(item) ||
    typeof item.number !== "number" ||
    typeof item.name !== "string" ||
    typeof item.englishName !== "string" ||
    typeof item.englishNameTranslation !== "string" ||
    typeof item.numberOfAyahs !== "number"
  ) {
    throw new ApiError("Invalid Quran surah metadata", { code: "INVALID_RESPONSE", url });
  }
  return {
    number: item.number,
    nameArabic: item.name,
    englishName: item.englishName,
    englishNameTranslation: item.englishNameTranslation,
    numberOfAyahs: item.numberOfAyahs,
    revelationType: typeof item.revelationType === "string" ? item.revelationType : "",
  };
}

export async function fetchQuranEditions(
  filter?: { format?: "text" | "audio"; language?: string },
  signal?: AbortSignal,
): Promise<QuranEdition[]> {
  const params = new URLSearchParams();
  if (filter?.format) params.set("format", filter.format);
  if (filter?.language) params.set("language", filter.language);
  const query = params.toString();
  const url = `${BASE_URL}/edition${query ? `?${query}` : ""}`;

  return fetchJson(
    url,
    (payload) => {
      const env = assertEnvelope(payload, url);
      if (!Array.isArray(env.data)) {
        throw new ApiError("Expected editions array", { code: "INVALID_RESPONSE", url });
      }
      return env.data.map((item) => parseEdition(item, url));
    },
    { signal },
  );
}

export async function fetchSurahList(signal?: AbortSignal): Promise<QuranSurahMeta[]> {
  const url = `${BASE_URL}/surah`;
  return fetchJson(
    url,
    (payload) => {
      const env = assertEnvelope(payload, url);
      if (!Array.isArray(env.data) || env.data.length !== 114) {
        throw new ApiError("Expected 114 surahs from AlQuran.cloud", {
          code: "INVALID_RESPONSE",
          url,
        });
      }
      return env.data.map((item) => parseSurahMeta(item, url));
    },
    { signal },
  );
}

export async function fetchAyahMultiEdition(
  ayahReference: string | number,
  editions: {
    arabicEditionId: string;
    bengaliEditionId: string;
    englishEditionId: string;
  },
  localDate: string,
  signal?: AbortSignal,
): Promise<DailyAyahRecord> {
  const encodedEditions = [
    editions.arabicEditionId,
    editions.bengaliEditionId,
    editions.englishEditionId,
  ]
    .map((id) => encodeURIComponent(id))
    .join(",");

  const url = `${BASE_URL}/ayah/${encodeURIComponent(String(ayahReference))}/editions/${encodedEditions}`;

  return fetchJson(
    url,
    (payload) => {
      const env = assertEnvelope(payload, url);
      if (!Array.isArray(env.data) || env.data.length !== 3) {
        throw new ApiError("Expected 3 editions for Ayah response", {
          code: "INVALID_RESPONSE",
          url,
        });
      }

      const items = env.data as RawAyahItem[];
      const arabicItem = items.find((i) => i.edition?.identifier === editions.arabicEditionId);
      const bengaliItem = items.find((i) => i.edition?.identifier === editions.bengaliEditionId);
      const englishItem = items.find((i) => i.edition?.identifier === editions.englishEditionId);

      if (!arabicItem || !bengaliItem || !englishItem) {
        throw new ApiError("Missing requested edition in AlQuran.cloud response", {
          code: "INVALID_RESPONSE",
          url,
        });
      }

      if (
        typeof arabicItem.text !== "string" ||
        !arabicItem.text.trim() ||
        typeof bengaliItem.text !== "string" ||
        !bengaliItem.text.trim() ||
        typeof englishItem.text !== "string" ||
        !englishItem.text.trim()
      ) {
        throw new ApiError("Empty verse text in AlQuran.cloud response", {
          code: "INVALID_RESPONSE",
          url,
        });
      }

      // Enforce exact Surah, Ayah, and global Ayah alignment across all three editions.
      const sameVerse =
        arabicItem.number === bengaliItem.number &&
        arabicItem.number === englishItem.number &&
        arabicItem.surah?.number === bengaliItem.surah?.number &&
        arabicItem.surah?.number === englishItem.surah?.number &&
        arabicItem.numberInSurah === bengaliItem.numberInSurah &&
        arabicItem.numberInSurah === englishItem.numberInSurah;

      if (!sameVerse) {
        throw new ApiError("Editions in AlQuran.cloud response refer to mismatched ayahs", {
          code: "INVALID_RESPONSE",
          url,
        });
      }

      return {
        id: `${localDate}:${arabicItem.surah.number}:${arabicItem.numberInSurah}:${editions.arabicEditionId}:${editions.bengaliEditionId}:${editions.englishEditionId}`,
        date: localDate,
        surahNumber: arabicItem.surah.number,
        ayahNumber: arabicItem.numberInSurah,
        globalAyahNumber: arabicItem.number,
        surahNameArabic: arabicItem.surah.name,
        surahNameEnglish: arabicItem.surah.englishName,
        arabicText: arabicItem.text,
        bengaliTranslation: bengaliItem.text,
        englishTranslation: englishItem.text,
        arabicEditionId: arabicItem.edition.identifier,
        bengaliEditionId: bengaliItem.edition.identifier,
        bengaliEditionName: bengaliItem.edition.englishName || bengaliItem.edition.name,
        englishEditionId: englishItem.edition.identifier,
        englishEditionName: englishItem.edition.englishName || englishItem.edition.name,
        source: "alquran-cloud",
        fetchedAt: Date.now(),
      };
    },
    { signal },
  );
}

export async function fetchSurahMultiEdition(
  surahNumber: number,
  editions: {
    arabicEditionId: string;
    bengaliEditionId: string;
    englishEditionId: string;
  },
  signal?: AbortSignal,
): Promise<QuranSurahContent> {
  const encodedEditions = [
    editions.arabicEditionId,
    editions.bengaliEditionId,
    editions.englishEditionId,
  ]
    .map((id) => encodeURIComponent(id))
    .join(",");

  const url = `${BASE_URL}/surah/${surahNumber}/editions/${encodedEditions}`;

  return fetchJson(
    url,
    (payload) => {
      const env = assertEnvelope(payload, url);
      if (!Array.isArray(env.data) || env.data.length !== 3) {
        throw new ApiError("Expected 3 editions for Surah response", {
          code: "INVALID_RESPONSE",
          url,
        });
      }

      const items = env.data as RawSurahEditionPayload[];
      const arabicSurah = items.find((i) => i.edition?.identifier === editions.arabicEditionId);
      const bengaliSurah = items.find((i) => i.edition?.identifier === editions.bengaliEditionId);
      const englishSurah = items.find((i) => i.edition?.identifier === editions.englishEditionId);

      if (!arabicSurah || !bengaliSurah || !englishSurah) {
        throw new ApiError("Missing requested Surah edition", {
          code: "INVALID_RESPONSE",
          url,
        });
      }

      if (
        arabicSurah.ayahs.length !== bengaliSurah.ayahs.length ||
        arabicSurah.ayahs.length !== englishSurah.ayahs.length
      ) {
        throw new ApiError("Surah ayah counts differ across editions", {
          code: "INVALID_RESPONSE",
          url,
        });
      }

      const verses: QuranSurahVerse[] = arabicSurah.ayahs.map((arAyah, idx) => {
        const bnAyah = bengaliSurah.ayahs[idx];
        const enAyah = englishSurah.ayahs[idx];
        if (
          !bnAyah ||
          !enAyah ||
          arAyah.numberInSurah !== bnAyah.numberInSurah ||
          arAyah.numberInSurah !== enAyah.numberInSurah
        ) {
          throw new ApiError("Surah ayah alignment mismatch across editions", {
            code: "INVALID_RESPONSE",
            url,
          });
        }
        return {
          numberInSurah: arAyah.numberInSurah,
          globalAyahNumber: arAyah.number,
          arabicText: arAyah.text,
          bengaliTranslation: bnAyah.text,
          englishTranslation: enAyah.text,
          juz: arAyah.juz,
          page: arAyah.page,
        };
      });

      return {
        surah: parseSurahMeta(arabicSurah, url),
        arabicEditionId: arabicSurah.edition.identifier,
        bengaliEditionId: bengaliSurah.edition.identifier,
        bengaliEditionName: bengaliSurah.edition.englishName || bengaliSurah.edition.name,
        englishEditionId: englishSurah.edition.identifier,
        englishEditionName: englishSurah.edition.englishName || englishSurah.edition.name,
        verses,
        fetchedAt: Date.now(),
      };
    },
    { signal },
  );
}

export function buildAyahAudioUrl(
  audioEditionId: string,
  globalAyahNumber: number,
  bitrate: 64 | 128 = 128,
): string {
  return `${AUDIO_CDN_BASE}/${bitrate}/${encodeURIComponent(audioEditionId)}/${globalAyahNumber}.mp3`;
}

export function getEditionsWithCache(
  filter?: { format?: "text" | "audio"; language?: string },
  signal?: AbortSignal,
): Promise<ServiceResult<QuranEdition[]>> {
  const key = `alquran:editions:${filter?.format ?? "all"}:${filter?.language ?? "all"}`;
  return getOrFetchWithCache(key, CACHE_TTL_MS.EDITIONS, () => fetchQuranEditions(filter, signal));
}

export function getSurahListWithCache(
  signal?: AbortSignal,
): Promise<ServiceResult<QuranSurahMeta[]>> {
  return getOrFetchWithCache("alquran:surahs", CACHE_TTL_MS.SURAH_LIST, () =>
    fetchSurahList(signal),
  );
}

export function getDailyAyahWithCache(
  ayahReference: string | number,
  editions: {
    arabicEditionId: string;
    bengaliEditionId: string;
    englishEditionId: string;
  },
  localDate: string,
  signal?: AbortSignal,
  onStale?: (record: DailyAyahRecord) => void,
): Promise<ServiceResult<DailyAyahRecord>> {
  const key = `alquran:daily:${localDate}:${ayahReference}:${editions.arabicEditionId}:${editions.bengaliEditionId}:${editions.englishEditionId}`;
  const cacheOptions = onStale
    ? { onStale: (entry: { value: DailyAyahRecord }) => onStale(entry.value) }
    : undefined;
  return getOrFetchWithCache(
    key,
    CACHE_TTL_MS.DAILY_AYAH,
    () => fetchAyahMultiEdition(ayahReference, editions, localDate, signal),
    cacheOptions,
  );
}

export function getSurahWithCache(
  surahNumber: number,
  editions: {
    arabicEditionId: string;
    bengaliEditionId: string;
    englishEditionId: string;
  },
  signal?: AbortSignal,
): Promise<ServiceResult<QuranSurahContent>> {
  const key = `alquran:surah:${surahNumber}:${editions.arabicEditionId}:${editions.bengaliEditionId}:${editions.englishEditionId}`;
  return getOrFetchWithCache(key, CACHE_TTL_MS.SURAH_CONTENT, () =>
    fetchSurahMultiEdition(surahNumber, editions, signal),
  );
}
