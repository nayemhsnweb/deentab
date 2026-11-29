import { AlertCircle, Clock, MapPin, RefreshCw, Sunrise, WifiOff } from "lucide-react";
import { useSettings } from "@/app/providers/settingsContext";
import type { PrayerTimesHookState } from "@/hooks/usePrayerTimes";
import { getTranslations } from "@/i18n/translations";
import { computePrayerScheduleState } from "@/utils/prayerTime";

interface PrayerStripProps {
  now: Date;
  prayerState: PrayerTimesHookState;
  onOpenPrayerSettings: () => void;
}

export function PrayerStrip({ now, prayerState, onOpenPrayerSettings }: PrayerStripProps) {
  const { settings } = useSettings();
  const t = getTranslations(settings.language);
  const { todayRecord, tomorrowRecord, loading, error, isStale, refresh } = prayerState;

  const schedule = todayRecord
    ? computePrayerScheduleState({
        now,
        todayRecord,
        tomorrowRecord,
        adjustments: settings.prayer.adjustmentsMinutes,
        clockFormat: settings.clockFormat,
      })
    : null;

  const locationLabel =
    settings.location.mode === "geolocation" &&
    typeof settings.location.latitude === "number" &&
    typeof settings.location.longitude === "number"
      ? `${settings.location.latitude.toFixed(2)}, ${settings.location.longitude.toFixed(2)}`
      : `${settings.location.city}, ${settings.location.country}`;

  const asrLabel =
    settings.prayer.asrSchool === "hanafi"
      ? t.settings.prayer.asrHanafi
      : t.settings.prayer.asrStandard;

  const showOfflineStatus = Boolean(
    schedule && (isStale || schedule.isDateMismatch || (error && todayRecord)),
  );

  return (
    <section
      aria-labelledby="prayer-strip-heading"
      className="glass-card animate-card-in rounded-2xl p-4 sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 id="prayer-strip-heading" className="text-sm font-semibold text-[var(--text-main)]">
            {t.prayer.sectionTitle}
          </h2>
          <button
            type="button"
            onClick={onOpenPrayerSettings}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-xs text-[var(--text-muted)] transition-colors hover:border-[var(--primary-border)] hover:text-[var(--text-main)]"
          >
            <MapPin className="h-3 w-3 text-[var(--primary)]" aria-hidden="true" />
            <span>{locationLabel}</span>
          </button>

          {showOfflineStatus && todayRecord ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--gold)]/35 bg-[var(--gold-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--gold)]">
              <WifiOff className="h-3 w-3" aria-hidden="true" />
              <span>
                {t.prayer.offlineSavedPrefix} {todayRecord.date}
              </span>
            </span>
          ) : null}
        </div>

        {schedule ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--primary-border)] bg-[var(--primary-soft)] px-3 py-1 text-xs font-medium text-[var(--text-main)]">
            <Clock className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
            <span>
              {schedule.isTomorrowFajr ? t.prayer.tomorrowFajrLabel : t.prayer.nextPrayer}:{" "}
              <strong className="font-semibold text-[var(--primary)]">
                {t.prayer.names[schedule.nextPrayer]}
              </strong>
            </span>
            <span aria-hidden="true" className="text-[var(--text-muted)]">
              ·
            </span>
            <span className="tabular-nums font-semibold">{schedule.countdownText}</span>
          </div>
        ) : null}
      </div>

      {loading && !schedule ? (
        <div
          aria-label={t.prayer.loadingLabel}
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5 md:gap-3"
        >
          {["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"].map((key) => (
            <div
              key={key}
              className="h-[74px] animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
            />
          ))}
        </div>
      ) : null}

      {!loading && error && !schedule ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--error)]/30 bg-[var(--error-soft)] px-4 py-3 text-xs text-[var(--text-main)]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-[var(--error)]" aria-hidden="true" />
            <span>
              {t.prayer.errorMessage} ({error})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenPrayerSettings}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 font-medium hover:border-[var(--primary-border)]"
            >
              {t.header.settings}
            </button>
            <button
              type="button"
              onClick={refresh}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--primary)] px-3 py-1.5 font-semibold text-white hover:bg-[var(--primary-hover)]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.prayer.retry}</span>
            </button>
          </div>
        </div>
      ) : null}

      {schedule ? (
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5 md:gap-3">
            {schedule.slots.map((slot) => (
              <div
                key={slot.name}
                aria-current={slot.isNext ? "step" : undefined}
                className={`flex flex-col justify-between rounded-xl border px-3.5 py-3 transition-colors ${
                  slot.isNext
                    ? "border-[var(--primary-border)] bg-[var(--primary-soft)]"
                    : "border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-medium tracking-wide uppercase ${
                      slot.isNext ? "text-[var(--primary)]" : "text-[var(--text-muted)]"
                    }`}
                  >
                    {t.prayer.names[slot.name]}
                  </span>
                  {slot.isNext ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)] px-2 py-0.5 text-[10px] font-semibold text-white">
                      <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" />
                      {t.prayer.nextBadge}
                    </span>
                  ) : null}
                </div>
                <span className="tabular-nums mt-2 text-lg font-semibold text-[var(--text-main)]">
                  {slot.formattedTime}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <Sunrise className="h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
                <span>
                  {t.prayer.sunriseLabel}: {schedule.sunriseFormatted}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {todayRecord?.calculationMethodName} ({asrLabel}) · AlAdhan
              </span>
            </div>
            <span>{t.prayer.disclaimer}</span>
          </div>
        </>
      ) : null}
    </section>
  );
}
