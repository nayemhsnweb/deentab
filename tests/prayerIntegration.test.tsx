import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "@/app/App";
import { clearAllCache, resetCacheForTesting, setCachedEntry } from "@/services/cache/cacheStore";
import type { PrayerDayRecord } from "@/types/api";
import { getLocalDateYmd } from "@/utils/prayerTime";

function buildAlAdhanMockResponse(params: {
  timezone: string;
  asr: string;
  methodId: number;
  methodName: string;
  school: string;
}) {
  return new Response(
    JSON.stringify({
      code: 200,
      status: "OK",
      data: {
        timings: {
          Fajr: "05:03",
          Sunrise: "06:22",
          Dhuhr: "11:47",
          Asr: params.asr,
          Maghrib: "17:11",
          Isha: "18:30",
        },
        date: {
          hijri: {
            date: "19-06-1448",
            day: "19",
            year: "1448",
            month: { number: 6, en: "Jumādá al-ākhirah", ar: "جُمادى الآخرة" },
            weekday: { en: "Al Ahad", ar: "الاحد" },
          },
        },
        meta: {
          latitude: 23.8103,
          longitude: 90.4125,
          timezone: params.timezone,
          method: { id: params.methodId, name: params.methodName },
          school: params.school,
        },
      },
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}

describe("Phase 3 live Prayer Times integration", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    resetCacheForTesting();
    await clearAllCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders live prayer times, Hijri date, and updates when switching Asr school and city", async () => {
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url.includes("alquran.cloud")) {
        return Promise.resolve(new Response("Not Found", { status: 404 }));
      }
      if (url.includes("/methods")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              code: 200,
              status: "OK",
              data: {
                KARACHI: { id: 1, name: "University of Islamic Sciences, Karachi" },
                MWL: { id: 3, name: "Muslim World League" },
              },
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes("city=London")) {
        return Promise.resolve(
          buildAlAdhanMockResponse({
            timezone: "Europe/London",
            asr: "13:55",
            methodId: 3,
            methodName: "Muslim World League",
            school: "SHAFI",
          }),
        );
      }
      if (url.includes("school=0")) {
        return Promise.resolve(
          buildAlAdhanMockResponse({
            timezone: "Asia/Dhaka",
            asr: "14:50",
            methodId: 1,
            methodName: "University of Islamic Sciences, Karachi",
            school: "SHAFI",
          }),
        );
      }
      return Promise.resolve(
        buildAlAdhanMockResponse({
          timezone: "Asia/Dhaka",
          asr: "15:35",
          methodId: 1,
          methodName: "University of Islamic Sciences, Karachi",
          school: "HANAFI",
        }),
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText("03:35 PM")).toBeInTheDocument();
    });
    expect(screen.getByText(/19 Jumādá al-ākhirah 1448 AH/)).toBeInTheDocument();

    // Open Prayer Settings directly via location pill and switch Asr to Standard
    fireEvent.click(screen.getByRole("button", { name: /Dhaka, Bangladesh/i }));
    fireEvent.click(screen.getByRole("button", { name: /Standard \(Shafi/i }));

    await waitFor(() => {
      expect(screen.getByText("02:50 PM")).toBeInTheDocument();
    });

    // Apply manual city change to London
    fireEvent.change(screen.getByLabelText("City"), { target: { value: "London" } });
    fireEvent.change(screen.getByLabelText("Country"), { target: { value: "United Kingdom" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply city" }));

    await waitFor(() => {
      expect(screen.getByText("01:55 PM")).toBeInTheDocument();
    });
  });

  it("shows stale cached data indicator when API fails offline", async () => {
    const todayYmd = getLocalDateYmd(new Date(), "Asia/Dhaka");
    const staleRecord: PrayerDayRecord = {
      id: `${todayYmd}:dhaka:bangladesh:1:hanafi`,
      date: todayYmd,
      timezone: "Asia/Dhaka",
      latitude: 23.8103,
      longitude: 90.4125,
      city: "Dhaka",
      country: "Bangladesh",
      calculationMethod: 1,
      calculationMethodName: "University of Islamic Sciences, Karachi",
      asrSchool: "hanafi",
      timings: {
        Fajr: "05:00",
        Sunrise: "06:20",
        Dhuhr: "11:45",
        Asr: "15:30",
        Maghrib: "17:10",
        Isha: "18:28",
      },
      fetchedAt: Date.now() - 2 * 24 * 3600 * 1000,
      provider: "aladhan",
    };

    const key = `aladhan:city:${todayYmd}:dhaka:bangladesh:1:hanafi`;
    await setCachedEntry(key, staleRecord, -1000);

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Network offline")));

    render(<App />);

    await waitFor(
      () => {
        expect(screen.getByText("03:30 PM")).toBeInTheDocument();
        expect(
          screen.getByText(new RegExp(`Offline · saved from ${todayYmd}`)),
        ).toBeInTheDocument();
      },
      { timeout: 3000 },
    );
  });
});
