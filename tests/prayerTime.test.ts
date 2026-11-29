import { describe, expect, it } from "vitest";
import type { PrayerDayRecord } from "@/types/api";
import {
  applyMinuteAdjustment,
  computePrayerScheduleState,
  getLocalDateYmd,
  getNextDayYmd,
} from "@/utils/prayerTime";

const SAMPLE_TODAY: PrayerDayRecord = {
  id: "2026-11-29:dhaka",
  date: "2026-11-29",
  timezone: "Asia/Dhaka",
  latitude: 23.8103,
  longitude: 90.4125,
  city: "Dhaka",
  country: "Bangladesh",
  calculationMethod: 1,
  calculationMethodName: "University of Islamic Sciences, Karachi",
  asrSchool: "hanafi",
  timings: {
    Fajr: "05:03",
    Sunrise: "06:22",
    Dhuhr: "11:47",
    Asr: "15:35",
    Maghrib: "17:11",
    Isha: "18:30",
  },
  fetchedAt: 1000,
  provider: "aladhan",
};

const SAMPLE_TOMORROW: PrayerDayRecord = {
  ...SAMPLE_TODAY,
  id: "2026-11-30:dhaka",
  date: "2026-11-30",
  timings: {
    ...SAMPLE_TODAY.timings,
    Fajr: "05:04",
  },
};

describe("prayerTime utilities", () => {
  it("computes timezone-aware local date and next day rollover", () => {
    // 2026-11-29T19:00:00Z is already 2026-11-30 01:00 in Asia/Dhaka (+06)
    // and still 2026-11-29 14:00 in America/New_York (-05)
    const utcMoment = new Date("2026-11-29T19:00:00Z");
    expect(getLocalDateYmd(utcMoment, "Asia/Dhaka")).toBe("2026-11-30");
    expect(getLocalDateYmd(utcMoment, "America/New_York")).toBe("2026-11-29");
    expect(getNextDayYmd("2026-11-30")).toBe("2026-12-01");
    expect(getNextDayYmd("2026-12-31")).toBe("2027-01-01");
  });

  it("applies user minute adjustments including midnight wrap", () => {
    expect(applyMinuteAdjustment("05:03", 5)).toBe("05:08");
    expect(applyMinuteAdjustment("05:03", -10)).toBe("04:53");
    expect(applyMinuteAdjustment("00:05", -10)).toBe("23:55");
    expect(applyMinuteAdjustment("23:55", 10)).toBe("00:05");
  });

  it("transitions next prayer immediately at exact boundary and supports adjustments", () => {
    // 05:02:59 Dhaka = 23:02:59Z previous day -> 1 second before Fajr
    const beforeFajr = new Date("2026-11-28T23:02:59Z");
    const s1 = computePrayerScheduleState({
      now: beforeFajr,
      todayRecord: SAMPLE_TODAY,
      clockFormat: "24h",
    });
    expect(s1.nextPrayer).toBe("Fajr");
    expect(s1.countdownText).toBe("00:00:01");

    // 05:03:00 Dhaka = 23:03:00Z previous day -> Fajr reached, next is Dhuhr (11:47)
    const atFajr = new Date("2026-11-28T23:03:00Z");
    const s2 = computePrayerScheduleState({
      now: atFajr,
      todayRecord: SAMPLE_TODAY,
      clockFormat: "24h",
    });
    expect(s2.nextPrayer).toBe("Dhuhr");
    expect(s2.countdownText).toBe("06:44:00");

    // With +2 min Fajr adjustment at 05:03:00 -> Fajr becomes 05:05, still 2m remaining
    const s3 = computePrayerScheduleState({
      now: atFajr,
      todayRecord: SAMPLE_TODAY,
      adjustments: { Fajr: 2 },
      clockFormat: "24h",
    });
    expect(s3.nextPrayer).toBe("Fajr");
    expect(s3.countdownText).toBe("00:02:00");
  });

  it("rolls over to tomorrow's Fajr after Isha and flags cached date mismatch", () => {
    // 20:30:00 Dhaka = 14:30:00Z on 2026-11-29 (after Isha 18:30)
    const afterIsha = new Date("2026-11-29T14:30:00Z");
    const state = computePrayerScheduleState({
      now: afterIsha,
      todayRecord: SAMPLE_TODAY,
      tomorrowRecord: SAMPLE_TOMORROW,
      clockFormat: "12h",
    });
    expect(state.isTomorrowFajr).toBe(true);
    expect(state.nextPrayer).toBe("Fajr");
    expect(state.nextPrayerTimeFormatted).toBe("05:04 AM");
    // 3h30m to midnight + 5h04m = 08:34:00
    expect(state.countdownText).toBe("08:34:00");
    expect(state.isDateMismatch).toBe(false);

    // Next day when offline cache is still from 2026-11-29
    const nextDay = new Date("2026-11-30T10:00:00Z");
    const staleState = computePrayerScheduleState({
      now: nextDay,
      todayRecord: SAMPLE_TODAY,
      clockFormat: "24h",
    });
    expect(staleState.isDateMismatch).toBe(true);
  });
});
