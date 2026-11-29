import { useSettings } from "@/app/providers/settingsContext";
import { getTranslations } from "@/i18n/translations";
import type { HijriDateInfo } from "@/types/api";
import {
  formatClockTime,
  formatGregorianDate,
  formatHijriDate,
  getGreetingPeriod,
} from "@/utils/dateTime";

interface HeroClockProps {
  now: Date;
  effectiveTimezone?: string;
  aladhanHijri?: HijriDateInfo;
}

export function HeroClock({ now, effectiveTimezone, aladhanHijri }: HeroClockProps) {
  const { settings } = useSettings();
  const t = getTranslations(settings.language);
  const timezone = effectiveTimezone || settings.location.timezone;

  const { timeText, periodText } = formatClockTime(
    now,
    settings.clockFormat,
    settings.showSeconds,
    settings.language,
    timezone,
  );
  const gregorianDate = formatGregorianDate(now, settings.language, timezone);
  const hijriDate = aladhanHijri
    ? `${aladhanHijri.day} ${aladhanHijri.monthEn} ${aladhanHijri.year} AH`
    : formatHijriDate(now, settings.language, timezone);
  const periodKey = getGreetingPeriod(now, timezone);

  return (
    <section aria-label="Clock and date" className="py-5 text-center sm:py-7">
      <p className="text-xs font-medium tracking-[0.16em] text-[var(--gold)] uppercase sm:text-sm">
        {t.greeting.assalamuAlaikum} · {t.greeting[periodKey]}
      </p>

      <div className="mt-3 flex items-baseline justify-center gap-2.5">
        <time
          dateTime={now.toISOString()}
          className="tabular-nums text-5xl font-semibold tracking-tight text-[var(--text-main)] sm:text-6xl lg:text-7xl"
        >
          {timeText}
        </time>
        {periodText ? (
          <span className="text-base font-medium tracking-wide text-[var(--text-muted)] sm:text-xl">
            {periodText}
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-[var(--text-muted)] sm:text-base">
        <span>{gregorianDate}</span>
        {hijriDate ? (
          <>
            <span aria-hidden="true" className="text-[var(--gold)]/70">
              •
            </span>
            <span className="text-[var(--text-main)]/85">{hijriDate}</span>
          </>
        ) : null}
      </div>
    </section>
  );
}
