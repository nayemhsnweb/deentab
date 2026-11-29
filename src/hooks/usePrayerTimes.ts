import { useCallback, useEffect, useMemo, useState } from "react";
import { FALLBACK_ALADHAN_METHODS } from "@/data/prayerPresets";
import {
  getCalculationMethodsWithCache,
  getPrayerTimingsWithCache,
} from "@/services/api/aladhanClient";
import type { AlAdhanMethod, PrayerDayRecord } from "@/types/api";
import type { DeenTabSettings } from "@/types/settings";
import { getLocalDateYmd, getNextDayYmd } from "@/utils/prayerTime";

export interface PrayerTimesHookState {
  todayRecord: PrayerDayRecord | null;
  tomorrowRecord: PrayerDayRecord | null;
  methods: readonly AlAdhanMethod[];
  effectiveTimezone: string;
  loading: boolean;
  error: string | null;
  isFromCache: boolean;
  isStale: boolean;
  refresh: () => void;
}

interface FetchState {
  resolvedKey: string;
  todayRecord: PrayerDayRecord | null;
  tomorrowRecord: PrayerDayRecord | null;
  error: string | null;
  isFromCache: boolean;
  isStale: boolean;
}

export function usePrayerTimes(settings: DeenTabSettings, now: Date): PrayerTimesHookState {
  const [methods, setMethods] = useState<readonly AlAdhanMethod[]>(FALLBACK_ALADHAN_METHODS);
  const [reloadNonce, setReloadNonce] = useState<number>(0);
  const [state, setState] = useState<FetchState>({
    resolvedKey: "",
    todayRecord: null,
    tomorrowRecord: null,
    error: null,
    isFromCache: false,
    isStale: false,
  });

  const effectiveTimezone = state.todayRecord?.timezone || settings.location.timezone;
  const localDateYmd = getLocalDateYmd(now, effectiveTimezone);

  const { mode, city, country, latitude, longitude } = settings.location;
  const { calculationMethod, asrSchool } = settings.prayer;

  const activeQueryKey = useMemo(
    () =>
      JSON.stringify({
        mode,
        city: city.trim().toLowerCase(),
        country: country.trim().toLowerCase(),
        latitude: latitude?.toFixed(3),
        longitude: longitude?.toFixed(3),
        calculationMethod,
        asrSchool,
        localDateYmd,
        reloadNonce,
      }),
    [
      mode,
      city,
      country,
      latitude,
      longitude,
      calculationMethod,
      asrSchool,
      localDateYmd,
      reloadNonce,
    ],
  );

  const refresh = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void getCalculationMethodsWithCache(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted && res.data.length > 0) {
          setMethods(res.data);
        }
      })
      .catch(() => {
        // Keep FALLBACK_ALADHAN_METHODS when offline.
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const hasValidGeo =
      mode === "geolocation" &&
      typeof latitude === "number" &&
      Number.isFinite(latitude) &&
      typeof longitude === "number" &&
      Number.isFinite(longitude);

    const hasValidManual = mode === "manual" && city.trim().length > 0 && country.trim().length > 0;

    if (!hasValidGeo && !hasValidManual) {
      queueMicrotask(() => {
        if (!active) return;
        setState((prev) => ({
          ...prev,
          resolvedKey: activeQueryKey,
          error: "Location is incomplete. Please enter a city and country in Settings.",
        }));
      });
      return () => {
        active = false;
        controller.abort();
      };
    }

    const buildQuery = (dateYmd: string) =>
      hasValidGeo
        ? {
            mode: "geolocation" as const,
            localDateYmd: dateYmd,
            latitude: latitude!,
            longitude: longitude!,
            method: calculationMethod,
            asrSchool,
          }
        : {
            mode: "manual" as const,
            localDateYmd: dateYmd,
            city: city.trim(),
            country: country.trim(),
            method: calculationMethod,
            asrSchool,
          };

    void getPrayerTimingsWithCache(buildQuery(localDateYmd), controller.signal, (staleRecord) => {
      if (!active || controller.signal.aborted) return;
      setState({
        resolvedKey: activeQueryKey,
        todayRecord: staleRecord,
        tomorrowRecord: null,
        error: null,
        isFromCache: true,
        isStale: true,
      });
    })
      .then((todayRes) => {
        if (!active || controller.signal.aborted) return;
        setState({
          resolvedKey: activeQueryKey,
          todayRecord: todayRes.data,
          tomorrowRecord: null,
          error: null,
          isFromCache: todayRes.fromCache,
          isStale: todayRes.isStale,
        });

        const nextDateYmd = getNextDayYmd(localDateYmd);
        void getPrayerTimingsWithCache(buildQuery(nextDateYmd), controller.signal)
          .then((nextRes) => {
            if (active && !controller.signal.aborted) {
              setState((prev) =>
                prev.resolvedKey === activeQueryKey
                  ? { ...prev, tomorrowRecord: nextRes.data }
                  : prev,
              );
            }
          })
          .catch(() => {
            // Tomorrow's prayer timetable is an opportunistic prefetch.
          });
      })
      .catch((err) => {
        if (!active || controller.signal.aborted) return;
        const message =
          err instanceof Error ? err.message : "Unable to load prayer times from AlAdhan.";
        setState((prev) => ({
          ...prev,
          resolvedKey: activeQueryKey,
          error: message,
        }));
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    activeQueryKey,
    mode,
    city,
    country,
    latitude,
    longitude,
    calculationMethod,
    asrSchool,
    localDateYmd,
  ]);

  const loading = state.resolvedKey !== activeQueryKey;

  return {
    todayRecord: state.todayRecord,
    tomorrowRecord: state.tomorrowRecord,
    methods,
    effectiveTimezone,
    loading,
    error: state.error,
    isFromCache: state.isFromCache,
    isStale: state.isStale,
    refresh,
  };
}
