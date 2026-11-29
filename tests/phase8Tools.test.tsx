import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SettingsProvider } from "@/app/providers/SettingsProvider";
import { HadithTool } from "@/features/hadith/HadithTool";
import { QiblaTool } from "@/features/qibla/QiblaTool";
import { QuranReaderTool } from "@/features/quran-reader/QuranReaderTool";
import { TasbihTool } from "@/features/tasbih/TasbihTool";
import { clearAllCache, resetCacheForTesting } from "@/services/cache/cacheStore";
import {
  bearingToCardinal,
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
} from "@/utils/qibla";

describe("Phase 8 Additional Islamic Features", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    resetCacheForTesting();
    await clearAllCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("computes Qibla bearing and distance accurately (Dhaka ~277.6 deg W)", () => {
    const bearing = calculateQiblaBearing(23.8103, 90.4125);
    expect(bearing).toBeCloseTo(277.57, 1);
    expect(bearingToCardinal(bearing)).toBe("W");
    expect(calculateDistanceToKaabaKm(23.8103, 90.4125)).toBeGreaterThan(5100);
  });

  it("increments, decrements, resets, and switches Tasbih target cleanly", async () => {
    render(
      <SettingsProvider>
        <TasbihTool />
      </SettingsProvider>,
    );

    const incrementBtn = screen.getByRole("button", { name: /Increment Tasbih count/i });
    expect(incrementBtn).toHaveTextContent("0");

    fireEvent.click(incrementBtn);
    fireEvent.click(incrementBtn);
    expect(incrementBtn).toHaveTextContent("2");

    fireEvent.click(screen.getByRole("button", { name: /Decrease count/i }));
    expect(incrementBtn).toHaveTextContent("1");

    fireEvent.click(screen.getByRole("button", { name: "99" }));
    expect(incrementBtn).toHaveTextContent("/ 99");

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(incrementBtn).toHaveTextContent("0");
  });

  it("loads Quran Reader Surah list, verses, and toggles bookmarks", async () => {
    const surahsPayload = Array.from({ length: 114 }, (_, idx) => ({
      number: idx + 1,
      name: idx === 0 ? "سُورَةُ ٱلْفَاتِحَةِ" : `سورة ${idx + 1}`,
      englishName: idx === 0 ? "Al-Faatiha" : `Surah ${idx + 1}`,
      englishNameTranslation: idx === 0 ? "The Opening" : `Translation ${idx + 1}`,
      numberOfAyahs: idx === 0 ? 7 : 3,
      revelationType: "Meccan",
    }));

    const surah1Editions = [
      {
        number: 1,
        name: "سُورَةُ ٱلْفَاتِحَةِ",
        englishName: "Al-Faatiha",
        englishNameTranslation: "The Opening",
        numberOfAyahs: 1,
        revelationType: "Meccan",
        edition: { identifier: "quran-uthmani", englishName: "Uthmani" },
        ayahs: [
          {
            number: 1,
            text: "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ",
            numberInSurah: 1,
            juz: 1,
            page: 1,
          },
        ],
      },
      {
        number: 1,
        name: "سُورَةُ ٱلْفَاتِحَةِ",
        englishName: "Al-Faatiha",
        englishNameTranslation: "The Opening",
        numberOfAyahs: 1,
        revelationType: "Meccan",
        edition: { identifier: "bn.bengali", englishName: "Muhiuddin Khan" },
        ayahs: [
          {
            number: 1,
            text: "শুরু করছি আল্লাহর নামে যিনি পরম করুণাময়, অতি দয়ালু।",
            numberInSurah: 1,
            juz: 1,
            page: 1,
          },
        ],
      },
      {
        number: 1,
        name: "سُورَةُ ٱلْفَاتِحَةِ",
        englishName: "Al-Faatiha",
        englishNameTranslation: "The Opening",
        numberOfAyahs: 1,
        revelationType: "Meccan",
        edition: { identifier: "en.sahih", englishName: "Saheeh International" },
        ayahs: [
          {
            number: 1,
            text: "In the name of Allah, the Entirely Merciful, the Especially Merciful.",
            numberInSurah: 1,
            juz: 1,
            page: 1,
          },
        ],
      },
    ];

    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((url: string) => {
        if (url.endsWith("/surah")) {
          return Promise.resolve(
            new Response(JSON.stringify({ code: 200, status: "OK", data: surahsPayload }), {
              status: 200,
            }),
          );
        }
        return Promise.resolve(
          new Response(JSON.stringify({ code: 200, status: "OK", data: surah1Editions }), {
            status: 200,
          }),
        );
      }),
    );

    render(
      <SettingsProvider>
        <QuranReaderTool />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Bookmark 1:1" }));
    await waitFor(() => {
      expect(screen.getByText(/Bookmarks \(1\)/)).toBeInTheDocument();
    });
  });

  it("renders Hadith of the Day without inventing missing grades and renders Qibla compass", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((url: string) => {
        if (url.includes("/collections") && !url.includes("/hadiths")) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                data: [
                  {
                    name: "bukhari",
                    collection: [{ lang: "en", title: "Sahih al-Bukhari" }],
                    totalAvailableHadith: 7277,
                  },
                ],
              }),
              { status: 200 },
            ),
          );
        }
        if (url.includes("api.kafela.net")) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                total: 1,
                data: [
                  {
                    hadithNumber: "1",
                    hadith: [
                      { lang: "en", body: "Actions are judged by intentions.", grades: [] },
                      { lang: "ar", body: "إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ", grades: [] },
                    ],
                    reference: [{ label: "Reference", value: "Sahih al-Bukhari 1" }],
                  },
                ],
              }),
              { status: 200 },
            ),
          );
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              code: 200,
              status: "OK",
              data: { latitude: 23.8103, longitude: 90.4125, direction: 277.57 },
            }),
            { status: 200 },
          ),
        );
      }),
    );

    render(
      <SettingsProvider>
        <HadithTool now={new Date("2026-11-29T08:00:00Z")} effectiveTimezone="UTC" />
        <QiblaTool />
      </SettingsProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Actions are judged by intentions.")).toBeInTheDocument();
    });
    expect(screen.getByText("Grade not supplied by source")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /Qibla bearing 277\.6 degrees W/i }),
    ).toBeInTheDocument();
  });
});
