import { useCallback, useEffect, useMemo, useState } from "react";
import { getDailyHadithWithCache } from "@/services/api/kafelaHadithClient";
import type { HadithRecord } from "@/types/api";
import { getLocalDateYmd } from "@/utils/prayerTime";

export interface DailyHadithHookState {
  hadith: HadithRecord | null;
  loading: boolean;
  error: string | null;
  isStale: boolean;
  refresh: () => void;
}

interface FetchState {
  resolvedKey: string;
  hadith: HadithRecord | null;
  error: string | null;
  isStale: boolean;
}

export function useDailyHadith(
  enabled: boolean,
  now: Date,
  effectiveTimezone: string,
): DailyHadithHookState {
  const localDateYmd = getLocalDateYmd(now, effectiveTimezone);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [state, setState] = useState<FetchState>({
    resolvedKey: "",
    hadith: null,
    error: null,
    isStale: false,
  });

  const activeQueryKey = useMemo(
    () => `${localDateYmd}:${reloadNonce}`,
    [localDateYmd, reloadNonce],
  );

  const refresh = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    let active = true;

    void getDailyHadithWithCache(localDateYmd, controller.signal)
      .then((res) => {
        if (!active || controller.signal.aborted) return;
        setState({
          resolvedKey: activeQueryKey,
          hadith: res.data,
          error: null,
          isStale: res.isStale,
        });
      })
      .catch((err) => {
        if (!active || controller.signal.aborted) return;
        setState((prev) => ({
          ...prev,
          resolvedKey: activeQueryKey,
          error: err instanceof Error ? err.message : "Unable to load Hadith of the Day.",
        }));
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [enabled, activeQueryKey, localDateYmd]);

  return {
    hadith: state.hadith,
    loading: enabled && state.resolvedKey !== activeQueryKey,
    error: state.error,
    isStale: state.isStale,
    refresh,
  };
}
