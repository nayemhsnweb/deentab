import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "@/app/App";
import { clearAllCache, resetCacheForTesting, setCachedEntry } from "@/services/cache/cacheStore";
import type { DailyAyahRecord } from "@/types/api";
import { getDailyAyahGlobalNumber, TOTAL_QURAN_AYAHS } from "@/utils/dailySelection";
import { getLocalDateYmd } from "@/utils/prayerTime";

describe("Phase 4 Daily Quran Ayah integration", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    resetCacheForTesting();
    await clearAllCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("selects a stable global Ayah number per local date within 1..6236", () => {
    const first = getDailyAyahGlobalNumber("2026-11-29");
    const repeat = getDailyAyahGlobalNumber("2026-11-29");
    const nextDay = getDailyAyahGlobalNumber("2026-11-30");

    expect(first).toBe(repeat);
    expect(first).toBeGreaterThanOrEqual(1);
    expect(first).toBeLessThanOrEqual(TOTAL_QURAN_AYAHS);
    expect(nextDay).not.toBe(first);
  });

  it("renders aligned Arabic, Bengali, English Ayah with attribution and switches Bengali edition", async () => {
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url.includes("/edition?format=text&language=bn")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              code: 200,
              status: "OK",
              data: [
                {
                  identifier: "bn.bengali",
                  language: "bn",
                  name: "মুহিউদ্দীন খান",
                  englishName: "Muhiuddin Khan",
                  format: "text",
                  type: "translation",
                  direction: "ltr",
                },
                {
                  identifier: "bn.hoque",
                  language: "bn",
                  name: "জহুরুল হক",
                  englishName: "Zohurul Hoque",
                  format: "text",
                  type: "translation",
                  direction: "ltr",
                },
              ],
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes("/ayah/")) {
        const useHoque = url.includes("bn.hoque");
        return Promise.resolve(
          new Response(
            JSON.stringify({
              code: 200,
              status: "OK",
              data: [
                {
                  number: 6095,
                  text: "فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا",
                  numberInSurah: 5,
                  edition: { identifier: "quran-uthmani", englishName: "Uthmani" },
                  surah: { number: 94, name: "سُورَةُ الشَّرۡحِ", englishName: "Ash-Sharh" },
                },
                {
                  number: 6095,
                  text: useHoque ? "নিশ্চয়ই কষ্টের সাথে স্বস্তি আছে।" : "নিশ্চয় কষ্টের সাথে স্বস্তি রয়েছে।",
                  numberInSurah: 5,
                  edition: {
                    identifier: useHoque ? "bn.hoque" : "bn.bengali",
                    englishName: useHoque ? "Zohurul Hoque" : "Muhiuddin Khan",
                  },
                  surah: { number: 94, name: "سُورَةُ الشَّرۡحِ", englishName: "Ash-Sharh" },
                },
                {
                  number: 6095,
                  text: "For indeed, with hardship [will be] ease.",
                  numberInSurah: 5,
                  edition: { identifier: "en.sahih", englishName: "Saheeh International" },
                  surah: { number: 94, name: "سُورَةُ الشَّرۡحِ", englishName: "Ash-Sharh" },
                },
              ],
            }),
            { status: 200 },
          ),
        );
      }
      return Promise.reject(new Error("Offline prayer endpoint in Ayah test"));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText("فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا")).toBeInTheDocument();
    });
    expect(screen.getByText("নিশ্চয় কষ্টের সাথে স্বস্তি রয়েছে।")).toBeInTheDocument();
    expect(screen.getByText("For indeed, with hardship [will be] ease.")).toBeInTheDocument();
    expect(screen.getByText(/Muhiuddin Khan \(bn\.bengali\)/)).toBeInTheDocument();

    // Switch Bengali edition in Settings -> Quran
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(screen.getByRole("tab", { name: "Quran" }));
    fireEvent.change(screen.getByLabelText("Bengali translation"), {
      target: { value: "bn.hoque" },
    });

    await waitFor(() => {
      expect(screen.getByText("নিশ্চয়ই কষ্টের সাথে স্বস্তি আছে।")).toBeInTheDocument();
    });
    expect(screen.getByText(/Zohurul Hoque \(bn\.hoque\)/)).toBeInTheDocument();
  });

  it("renders stale cached daily Ayah offline with saved date indicator", async () => {
    const todayYmd = getLocalDateYmd(new Date(), "Asia/Dhaka");
    const globalNumber = getDailyAyahGlobalNumber(todayYmd);
    const cacheKey = `alquran:daily:${todayYmd}:${globalNumber}:quran-uthmani:bn.bengali:en.sahih`;

    const staleAyah: DailyAyahRecord = {
      id: cacheKey,
      date: todayYmd,
      surahNumber: 94,
      ayahNumber: 5,
      globalAyahNumber: globalNumber,
      surahNameArabic: "سُورَةُ الشَّرۡحِ",
      surahNameEnglish: "Ash-Sharh",
      arabicText: "فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا",
      bengaliTranslation: "নিশ্চয় কষ্টের সাথে স্বস্তি রয়েছে।",
      englishTranslation: "For indeed, with hardship [will be] ease.",
      arabicEditionId: "quran-uthmani",
      bengaliEditionId: "bn.bengali",
      bengaliEditionName: "Muhiuddin Khan",
      englishEditionId: "en.sahih",
      englishEditionName: "Saheeh International",
      source: "alquran-cloud",
      fetchedAt: Date.now() - 86_400_000,
    };

    await setCachedEntry(cacheKey, staleAyah, -1000);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Offline")));

    render(<App />);

    await waitFor(
      () => {
        expect(screen.getByText("فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا")).toBeInTheDocument();
        expect(
          screen.getByText(new RegExp(`Offline · saved from ${todayYmd}`)),
        ).toBeInTheDocument();
      },
      { timeout: 3000 },
    );
  });
});
