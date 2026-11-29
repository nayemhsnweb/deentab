import type { PrayerSlotDisplay } from "@/types/dashboard";
import type { PrayerName, UiLanguage } from "@/types/settings";

export type GreetingPeriod = "dawn" | "morning" | "afternoon" | "evening" | "night";

export interface FormattedClock {
  timeText: string;
  periodText?: string;
}

const PREVIEW_PRAYER_TIMES: ReadonlyArray<{ name: PrayerName; time24: string }> = [
  { name: "Fajr", time24: "05:02" },
  { name: "Dhuhr", time24: "11:48" },
  { name: "Asr", time24: "15:10" },
  { name: "Maghrib", time24: "17:03" },
  { name: "Isha", time24: "18:20" },
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function getZonedParts(
  date: Date,
  timezone?: string,
): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
} {
  try {
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone || undefined,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const lookup = (type: Intl.DateTimeFormatPartTypes): number => {
      const value = parts.find((p) => p.type === type)?.value;
      return value ? Number.parseInt(value, 10) : 0;
    };
    const rawHour = lookup("hour");
    return {
      year: lookup("year"),
      month: lookup("month"),
      day: lookup("day"),
      hour: rawHour === 24 ? 0 : rawHour,
      minute: lookup("minute"),
      second: lookup("second"),
    };
  } catch {
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
      hour: date.getHours(),
      minute: date.getMinutes(),
      second: date.getSeconds(),
    };
  }
}

export function formatClockTime(
  date: Date,
  clockFormat: "12h" | "24h",
  showSeconds: boolean,
  language: UiLanguage,
  timezone?: string,
): FormattedClock {
  const { hour, minute, second } = getZonedParts(date, timezone);

  if (clockFormat === "24h") {
    const base = `${pad2(hour)}:${pad2(minute)}`;
    return {
      timeText: showSeconds ? `${base}:${pad2(second)}` : base,
    };
  }

  const isPm = hour >= 12;
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  const base = `${pad2(hour12)}:${pad2(minute)}`;
  const periodText = language === "bn" ? (isPm ? "অপরাহ্ণ" : "পূর্বাহ্ণ") : isPm ? "PM" : "AM";

  return {
    timeText: showSeconds ? `${base}:${pad2(second)}` : base,
    periodText,
  };
}

export function formatTime24ToDisplay(time24: string, clockFormat: "12h" | "24h"): string {
  const [hStr, mStr] = time24.split(":");
  const hour = Number.parseInt(hStr ?? "0", 10);
  const minute = Number.parseInt(mStr ?? "0", 10);
  if (Number.isNaN(hour) || Number.isNaN(minute)) {
    return time24;
  }

  if (clockFormat === "24h") {
    return `${pad2(hour)}:${pad2(minute)}`;
  }

  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${pad2(hour12)}:${pad2(minute)} ${suffix}`;
}

export function formatGregorianDate(date: Date, language: UiLanguage, timezone?: string): string {
  const locale = language === "bn" ? "bn-BD" : "en-US";
  try {
    return new Intl.DateTimeFormat(locale, {
      timeZone: timezone || undefined,
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat(locale, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  }
}

export function formatCompactDate(date: Date, language: UiLanguage, timezone?: string): string {
  const locale = language === "bn" ? "bn-BD" : "en-US";
  try {
    return new Intl.DateTimeFormat(locale, {
      timeZone: timezone || undefined,
      weekday: "short",
      day: "numeric",
      month: "short",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat(locale, {
      weekday: "short",
      day: "numeric",
      month: "short",
    }).format(date);
  }
}

export function formatHijriDate(
  date: Date,
  language: UiLanguage,
  timezone?: string,
): string | null {
  const locale = language === "bn" ? "bn-BD-u-ca-islamic-umalqura" : "en-US-u-ca-islamic-umalqura";
  try {
    return new Intl.DateTimeFormat(locale, {
      timeZone: timezone || undefined,
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return null;
  }
}

export function getGreetingPeriod(date: Date, timezone?: string): GreetingPeriod {
  const { hour } = getZonedParts(date, timezone);
  if (hour >= 4 && hour < 6) return "dawn";
  if (hour >= 6 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 20) return "evening";
  return "night";
}

export function formatCountdownDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
}

export function computePreviewPrayerState(
  now: Date,
  clockFormat: "12h" | "24h",
  timezone?: string,
): {
  slots: PrayerSlotDisplay[];
  nextPrayer: PrayerName;
  countdownText: string;
} {
  const { hour, minute, second } = getZonedParts(now, timezone);
  const nowSeconds = hour * 3600 + minute * 60 + second;

  let nextPrayer: PrayerName = "Fajr";
  let diffSeconds = 0;
  let found = false;

  for (const item of PREVIEW_PRAYER_TIMES) {
    const [hStr, mStr] = item.time24.split(":");
    const targetSeconds =
      Number.parseInt(hStr ?? "0", 10) * 3600 + Number.parseInt(mStr ?? "0", 10) * 60;
    if (targetSeconds > nowSeconds) {
      nextPrayer = item.name;
      diffSeconds = targetSeconds - nowSeconds;
      found = true;
      break;
    }
  }

  if (!found) {
    const first = PREVIEW_PRAYER_TIMES[0]!;
    const [hStr, mStr] = first.time24.split(":");
    const fajrSeconds =
      Number.parseInt(hStr ?? "0", 10) * 3600 + Number.parseInt(mStr ?? "0", 10) * 60;
    nextPrayer = first.name;
    diffSeconds = 24 * 3600 - nowSeconds + fajrSeconds;
  }

  const slots: PrayerSlotDisplay[] = PREVIEW_PRAYER_TIMES.map((item) => ({
    name: item.name,
    time24: item.time24,
    formattedTime: formatTime24ToDisplay(item.time24, clockFormat),
    isNext: item.name === nextPrayer,
  }));

  return {
    slots,
    nextPrayer,
    countdownText: formatCountdownDuration(diffSeconds),
  };
}
