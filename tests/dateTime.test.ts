import { describe, expect, it } from "vitest";
import {
  computePreviewPrayerState,
  formatClockTime,
  formatCountdownDuration,
  formatTime24ToDisplay,
  getGreetingPeriod,
} from "@/utils/dateTime";

describe("dateTime utilities", () => {
  it("formats 12h and 24h clock strings with optional seconds", () => {
    const sample = new Date("2026-11-29T08:05:09Z");
    expect(formatClockTime(sample, "24h", false, "en", "UTC")).toEqual({
      timeText: "08:05",
    });
    expect(formatClockTime(sample, "24h", true, "en", "UTC")).toEqual({
      timeText: "08:05:09",
    });
    expect(formatClockTime(sample, "12h", false, "en", "UTC")).toEqual({
      timeText: "08:05",
      periodText: "AM",
    });
  });

  it("formats 24h strings to 12h display cleanly", () => {
    expect(formatTime24ToDisplay("00:15", "12h")).toBe("12:15 AM");
    expect(formatTime24ToDisplay("15:10", "12h")).toBe("03:10 PM");
    expect(formatTime24ToDisplay("15:10", "24h")).toBe("15:10");
  });

  it("formats countdown durations cleanly without negative numbers", () => {
    expect(formatCountdownDuration(3661)).toBe("01:01:01");
    expect(formatCountdownDuration(-15)).toBe("00:00:00");
  });

  it("selects next prayer and handles after-Isha rollover to Fajr", () => {
    const midday = new Date("2026-11-29T12:00:00Z");
    const middayState = computePreviewPrayerState(midday, "24h", "UTC");
    expect(middayState.nextPrayer).toBe("Asr");
    expect(middayState.countdownText).toBe("03:10:00");

    const lateNight = new Date("2026-11-29T23:00:00Z");
    const nightState = computePreviewPrayerState(lateNight, "24h", "UTC");
    expect(nightState.nextPrayer).toBe("Fajr");
    expect(nightState.countdownText).toBe("06:02:00");
  });

  it("computes greeting period boundaries", () => {
    expect(getGreetingPeriod(new Date("2026-11-29T05:00:00Z"), "UTC")).toBe("dawn");
    expect(getGreetingPeriod(new Date("2026-11-29T09:00:00Z"), "UTC")).toBe("morning");
    expect(getGreetingPeriod(new Date("2026-11-29T14:00:00Z"), "UTC")).toBe("afternoon");
    expect(getGreetingPeriod(new Date("2026-11-29T18:00:00Z"), "UTC")).toBe("evening");
    expect(getGreetingPeriod(new Date("2026-11-29T22:00:00Z"), "UTC")).toBe("night");
  });
});
