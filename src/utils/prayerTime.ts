import type { PrayerDayRecord } from "@/types/api";
import type { PrayerSlotDisplay } from "@/types/dashboard";
import type { PrayerName } from "@/types/settings";
import { formatCountdownDuration, formatTime24ToDisplay } from "./dateTime";

export const PRAYER_ORDER: readonly PrayerName[] = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function getZonedClockParts(
  date: Date,
  timezone?: string,
): {
  ymd: string;
  hour: number;
  minute: number;
  second: number;
} {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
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
    const getPart = (type: Intl.DateTimeFormatPartTypes): string =>
      parts.find((p) => p.type === type)?.value ?? "00";

    const year = getPart("year");
    const month = getPart("month");
    const day = getPart("day");
    const rawHour = Number.parseInt(getPart("hour"), 10);
    const hour = rawHour === 24 ? 0 : rawHour;
    const minute = Number.parseInt(getPart("minute"), 10);
    const second = Number.parseInt(getPart("second"), 10);

    return {
      ymd: `${year}-${month}-${day}`,
      hour,
      minute,
      second,
    };
  } catch {
    return {
      ymd: `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`,
      hour: date.getHours(),
      minute: date.getMinutes(),
      second: date.getSeconds(),
    };
  }
}

export function getLocalDateYmd(date: Date, timezone?: string): string {
  return getZonedClockParts(date, timezone).ymd;
}

export function getNextDayYmd(ymd: string): string {
  const [yStr, mStr, dStr] = ymd.split("-");
  const year = Number.parseInt(yStr ?? "1970", 10);
  const month = Number.parseInt(mStr ?? "1", 10);
  const day = Number.parseInt(dStr ?? "1", 10);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  return `${next.getUTCFullYear()}-${pad2(next.getUTCMonth() + 1)}-${pad2(next.getUTCDate())}`;
}

export function parseTime24ToSeconds(time24: string): number {
  const [hStr, mStr] = time24.split(":");
  const hour = Number.parseInt(hStr ?? "0", 10);
  const minute = Number.parseInt(mStr ?? "0", 10);
  if (Number.isNaN(hour) || Number.isNaN(minute)) {
    return 0;
  }
  return hour * 3600 + minute * 60;
}

export function applyMinuteAdjustment(time24: string, offsetMinutes = 0): string {
  if (!offsetMinutes) return time24;
  const [hStr, mStr] = time24.split(":");
  const hour = Number.parseInt(hStr ?? "0", 10);
  const minute = Number.parseInt(mStr ?? "0", 10);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return time24;

  const totalMinutes = (((hour * 60 + minute + offsetMinutes) % 1440) + 1440) % 1440;
  const adjustedHour = Math.floor(totalMinutes / 60);
  const adjustedMinute = totalMinutes % 60;
  return `${pad2(adjustedHour)}:${pad2(adjustedMinute)}`;
}

export interface ComputedPrayerSchedule {
  slots: PrayerSlotDisplay[];
  nextPrayer: PrayerName;
  nextPrayerTimeFormatted: string;
  countdownText: string;
  secondsRemaining: number;
  sunriseFormatted: string;
  activeTimezone: string;
  isTomorrowFajr: boolean;
  isDateMismatch: boolean;
}

export function computePrayerScheduleState(options: {
  now: Date;
  todayRecord: PrayerDayRecord;
  tomorrowRecord?: PrayerDayRecord | null;
  adjustments?: Partial<Record<PrayerName, number>>;
  clockFormat: "12h" | "24h";
}): ComputedPrayerSchedule {
  const { now, todayRecord, tomorrowRecord, adjustments, clockFormat } = options;
  const activeTimezone = todayRecord.timezone;
  const zoned = getZonedClockParts(now, activeTimezone);
  const nowSeconds = zoned.hour * 3600 + zoned.minute * 60 + zoned.second;
  const isDateMismatch = zoned.ymd !== todayRecord.date;

  const adjustedTimes: Record<PrayerName, string> = {
    Fajr: applyMinuteAdjustment(todayRecord.timings.Fajr, adjustments?.Fajr ?? 0),
    Dhuhr: applyMinuteAdjustment(todayRecord.timings.Dhuhr, adjustments?.Dhuhr ?? 0),
    Asr: applyMinuteAdjustment(todayRecord.timings.Asr, adjustments?.Asr ?? 0),
    Maghrib: applyMinuteAdjustment(todayRecord.timings.Maghrib, adjustments?.Maghrib ?? 0),
    Isha: applyMinuteAdjustment(todayRecord.timings.Isha, adjustments?.Isha ?? 0),
  };

  let nextPrayer: PrayerName = "Fajr";
  let secondsRemaining = 0;
  let isTomorrowFajr = false;
  let foundToday = false;

  for (const name of PRAYER_ORDER) {
    const targetSeconds = parseTime24ToSeconds(adjustedTimes[name]);
    if (targetSeconds > nowSeconds) {
      nextPrayer = name;
      secondsRemaining = targetSeconds - nowSeconds;
      foundToday = true;
      break;
    }
  }

  let nextPrayerTime24 = adjustedTimes[nextPrayer];

  if (!foundToday) {
    isTomorrowFajr = true;
    nextPrayer = "Fajr";
    const tomorrowBaseFajr = tomorrowRecord?.timings.Fajr ?? todayRecord.timings.Fajr;
    const tomorrowFajrAdjusted = applyMinuteAdjustment(tomorrowBaseFajr, adjustments?.Fajr ?? 0);
    nextPrayerTime24 = tomorrowFajrAdjusted;
    secondsRemaining = 24 * 3600 - nowSeconds + parseTime24ToSeconds(tomorrowFajrAdjusted);
  }

  const slots: PrayerSlotDisplay[] = PRAYER_ORDER.map((name) => ({
    name,
    time24: adjustedTimes[name],
    formattedTime: formatTime24ToDisplay(adjustedTimes[name], clockFormat),
    isNext: name === nextPrayer,
  }));

  return {
    slots,
    nextPrayer,
    nextPrayerTimeFormatted: formatTime24ToDisplay(nextPrayerTime24, clockFormat),
    countdownText: formatCountdownDuration(secondsRemaining),
    secondsRemaining,
    sunriseFormatted: formatTime24ToDisplay(todayRecord.timings.Sunrise, clockFormat),
    activeTimezone,
    isTomorrowFajr,
    isDateMismatch,
  };
}
