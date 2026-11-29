import { CACHE_TTL_MS, getOrFetchWithCache } from "@/services/cache/cacheStore";
import type {
  AlAdhanMethod,
  HijriDateInfo,
  PrayerDayRecord,
  QiblaDirectionRecord,
  ServiceResult,
} from "@/types/api";
import type { AsrSchool } from "@/types/settings";
import { ApiError, fetchJson } from "./httpClient";

const BASE_URL = "https://api.aladhan.com/v1";

interface RawEnvelope {
  code: number;
  status: string;
  data: unknown;
}

interface RawTimingsPayload {
  timings: Record<string, string>;
  date?: {
    hijri?: {
      date?: string;
      day?: string;
      year?: string;
      month?: { number?: number; en?: string; ar?: string };
      weekday?: { en?: string; ar?: string };
    };
  };
  meta?: {
    latitude?: number;
    longitude?: number;
    timezone?: string;
    method?: { id?: number; name?: string };
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function assertEnvelope(payload: unknown, url: string): RawEnvelope {
  if (!isObject(payload) || payload.code !== 200 || !("data" in payload)) {
    throw new ApiError("Unexpected AlAdhan API envelope", {
      code: "INVALID_RESPONSE",
      url,
    });
  }
  return payload as unknown as RawEnvelope;
}

export function asrSchoolToAlAdhanParam(school: AsrSchool): 0 | 1 {
  return school === "hanafi" ? 1 : 0;
}

export function formatLocalYmdToAlAdhanDmy(ymd: string): string {
  const parts = ymd.split("-");
  if (parts.length !== 3) {
    throw new Error(`Invalid YYYY-MM-DD date: ${ymd}`);
  }
  const [year, month, day] = parts;
  return `${day}-${month}-${year}`;
}

export function normalizeAlAdhanClockTime(raw: unknown, fieldName: string, url: string): string {
  if (typeof raw !== "string") {
    throw new ApiError(`Missing timing field: ${fieldName}`, {
      code: "INVALID_RESPONSE",
      url,
    });
  }
  // AlAdhan /calendar returns "05:03 (+06)"; extract HH:MM cleanly.
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) {
    throw new ApiError(`Invalid timing format for ${fieldName}: ${raw}`, {
      code: "INVALID_RESPONSE",
      url,
    });
  }
  const hour = match[1]!.padStart(2, "0");
  const minute = match[2]!;
  return `${hour}:${minute}`;
}

function parseHijriDate(raw: RawTimingsPayload["date"]): HijriDateInfo | undefined {
  const h = raw?.hijri;
  if (!h || typeof h.day !== "string" || typeof h.year !== "string" || !h.month?.en) {
    return undefined;
  }
  return {
    date: typeof h.date === "string" ? h.date : "",
    day: h.day,
    monthNumber: typeof h.month.number === "number" ? h.month.number : 0,
    monthEn: h.month.en,
    monthAr: typeof h.month.ar === "string" ? h.month.ar : "",
    year: h.year,
    weekdayEn: typeof h.weekday?.en === "string" ? h.weekday.en : "",
    weekdayAr: typeof h.weekday?.ar === "string" ? h.weekday.ar : "",
  };
}

function normalizeTimingsPayload(
  payload: unknown,
  url: string,
  params: {
    localDateYmd: string;
    method: number;
    asrSchool: AsrSchool;
    city?: string;
    country?: string;
    fallbackLat?: number;
    fallbackLng?: number;
  },
): PrayerDayRecord {
  const env = assertEnvelope(payload, url);
  if (!isObject(env.data) || !isObject(env.data.timings)) {
    throw new ApiError("Missing timings object in AlAdhan response", {
      code: "INVALID_RESPONSE",
      url,
    });
  }
  const raw = env.data as unknown as RawTimingsPayload;
  const t = raw.timings;

  const latitude =
    params.fallbackLat ?? (typeof raw.meta?.latitude === "number" ? raw.meta.latitude : 0);
  const longitude =
    params.fallbackLng ?? (typeof raw.meta?.longitude === "number" ? raw.meta.longitude : 0);
  const timezone =
    typeof raw.meta?.timezone === "string" && raw.meta.timezone.trim()
      ? raw.meta.timezone
      : Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  const methodId = typeof raw.meta?.method?.id === "number" ? raw.meta.method.id : params.method;
  const methodName =
    typeof raw.meta?.method?.name === "string" ? raw.meta.method.name : `Method ${methodId}`;

  return {
    id: `${params.localDateYmd}:${params.city ?? latitude}:${params.country ?? longitude}:${methodId}:${params.asrSchool}`,
    date: params.localDateYmd,
    timezone,
    latitude,
    longitude,
    city: params.city,
    country: params.country,
    calculationMethod: methodId,
    calculationMethodName: methodName,
    asrSchool: params.asrSchool,
    timings: {
      Fajr: normalizeAlAdhanClockTime(t.Fajr, "Fajr", url),
      Sunrise: normalizeAlAdhanClockTime(t.Sunrise, "Sunrise", url),
      Dhuhr: normalizeAlAdhanClockTime(t.Dhuhr, "Dhuhr", url),
      Asr: normalizeAlAdhanClockTime(t.Asr, "Asr", url),
      Sunset: t.Sunset ? normalizeAlAdhanClockTime(t.Sunset, "Sunset", url) : undefined,
      Maghrib: normalizeAlAdhanClockTime(t.Maghrib, "Maghrib", url),
      Isha: normalizeAlAdhanClockTime(t.Isha, "Isha", url),
    },
    hijriDate: parseHijriDate(raw.date),
    fetchedAt: Date.now(),
    provider: "aladhan",
  };
}

export async function fetchCalculationMethods(signal?: AbortSignal): Promise<AlAdhanMethod[]> {
  const url = `${BASE_URL}/methods`;
  return fetchJson(
    url,
    (payload) => {
      const env = assertEnvelope(payload, url);
      if (!isObject(env.data)) {
        throw new ApiError("Expected methods dictionary", { code: "INVALID_RESPONSE", url });
      }
      const list: AlAdhanMethod[] = [];
      for (const value of Object.values(env.data)) {
        if (
          isObject(value) &&
          typeof value.id === "number" &&
          typeof value.name === "string" &&
          value.id !== 99
        ) {
          list.push({ id: value.id, name: value.name });
        }
      }
      if (list.length === 0) {
        throw new ApiError("No valid AlAdhan calculation methods found", {
          code: "INVALID_RESPONSE",
          url,
        });
      }
      return list.sort((a, b) => a.id - b.id);
    },
    { signal },
  );
}

export async function fetchPrayerTimingsByCoords(
  params: {
    localDateYmd: string;
    latitude: number;
    longitude: number;
    method: number;
    asrSchool: AsrSchool;
  },
  signal?: AbortSignal,
): Promise<PrayerDayRecord> {
  const dateDmy = formatLocalYmdToAlAdhanDmy(params.localDateYmd);
  const query = new URLSearchParams({
    latitude: String(params.latitude),
    longitude: String(params.longitude),
    method: String(params.method),
    school: String(asrSchoolToAlAdhanParam(params.asrSchool)),
  });
  const url = `${BASE_URL}/timings/${dateDmy}?${query.toString()}`;

  return fetchJson(
    url,
    (payload) =>
      normalizeTimingsPayload(payload, url, {
        localDateYmd: params.localDateYmd,
        method: params.method,
        asrSchool: params.asrSchool,
        fallbackLat: params.latitude,
        fallbackLng: params.longitude,
      }),
    { signal },
  );
}

export async function fetchPrayerTimingsByCity(
  params: {
    localDateYmd: string;
    city: string;
    country: string;
    method: number;
    asrSchool: AsrSchool;
  },
  signal?: AbortSignal,
): Promise<PrayerDayRecord> {
  const dateDmy = formatLocalYmdToAlAdhanDmy(params.localDateYmd);
  const query = new URLSearchParams({
    city: params.city.trim(),
    country: params.country.trim(),
    method: String(params.method),
    school: String(asrSchoolToAlAdhanParam(params.asrSchool)),
  });
  const url = `${BASE_URL}/timingsByCity/${dateDmy}?${query.toString()}`;

  return fetchJson(
    url,
    (payload) =>
      normalizeTimingsPayload(payload, url, {
        localDateYmd: params.localDateYmd,
        method: params.method,
        asrSchool: params.asrSchool,
        city: params.city.trim(),
        country: params.country.trim(),
      }),
    { signal },
  );
}

export async function fetchQiblaDirection(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<QiblaDirectionRecord> {
  const url = `${BASE_URL}/qibla/${encodeURIComponent(String(latitude))}/${encodeURIComponent(String(longitude))}`;
  return fetchJson(
    url,
    (payload) => {
      const env = assertEnvelope(payload, url);
      if (
        !isObject(env.data) ||
        typeof env.data.direction !== "number" ||
        !Number.isFinite(env.data.direction)
      ) {
        throw new ApiError("Invalid Qibla direction response", {
          code: "INVALID_RESPONSE",
          url,
        });
      }
      return {
        latitude: typeof env.data.latitude === "number" ? env.data.latitude : latitude,
        longitude: typeof env.data.longitude === "number" ? env.data.longitude : longitude,
        directionDegrees: ((env.data.direction % 360) + 360) % 360,
        fetchedAt: Date.now(),
      };
    },
    { signal },
  );
}

export function getCalculationMethodsWithCache(
  signal?: AbortSignal,
): Promise<ServiceResult<AlAdhanMethod[]>> {
  return getOrFetchWithCache("aladhan:methods", CACHE_TTL_MS.METHODS, () =>
    fetchCalculationMethods(signal),
  );
}

export function getPrayerTimingsWithCache(
  params:
    | {
        mode: "geolocation";
        localDateYmd: string;
        latitude: number;
        longitude: number;
        method: number;
        asrSchool: AsrSchool;
      }
    | {
        mode: "manual";
        localDateYmd: string;
        city: string;
        country: string;
        method: number;
        asrSchool: AsrSchool;
      },
  signal?: AbortSignal,
  onStale?: (record: PrayerDayRecord) => void,
): Promise<ServiceResult<PrayerDayRecord>> {
  const cacheOptions = onStale
    ? { onStale: (entry: { value: PrayerDayRecord }) => onStale(entry.value) }
    : undefined;
  if (params.mode === "geolocation") {
    const latKey = params.latitude.toFixed(3);
    const lngKey = params.longitude.toFixed(3);
    const key = `aladhan:coords:${params.localDateYmd}:${latKey}:${lngKey}:${params.method}:${params.asrSchool}`;
    return getOrFetchWithCache(
      key,
      CACHE_TTL_MS.PRAYER_DAY,
      () => fetchPrayerTimingsByCoords(params, signal),
      cacheOptions,
    );
  }

  const key = `aladhan:city:${params.localDateYmd}:${params.city.trim().toLowerCase()}:${params.country.trim().toLowerCase()}:${params.method}:${params.asrSchool}`;
  return getOrFetchWithCache(
    key,
    CACHE_TTL_MS.PRAYER_DAY,
    () => fetchPrayerTimingsByCity(params, signal),
    cacheOptions,
  );
}

export function getQiblaDirectionWithCache(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<ServiceResult<QiblaDirectionRecord>> {
  const key = `aladhan:qibla:${latitude.toFixed(3)}:${longitude.toFixed(3)}`;
  return getOrFetchWithCache(key, CACHE_TTL_MS.QIBLA, () =>
    fetchQiblaDirection(latitude, longitude, signal),
  );
}
