import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  asrSchoolToAlAdhanParam,
  fetchPrayerTimingsByCity,
  fetchPrayerTimingsByCoords,
  fetchQiblaDirection,
  normalizeAlAdhanClockTime,
} from "@/services/api/aladhanClient";
import {
  buildAyahAudioUrl,
  fetchAyahMultiEdition,
  getDailyAyahWithCache,
} from "@/services/api/alquranCloudClient";
import {
  fetchDailyHadithSeeded,
  fetchHadithsPage,
  getDailyHadithWithCache,
} from "@/services/api/kafelaHadithClient";
import { clearAllCache, resetCacheForTesting } from "@/services/cache/cacheStore";

describe("API Adapters", () => {
  beforeEach(async () => {
    window.localStorage.clear();
    resetCacheForTesting();
    await clearAllCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("AlQuran.cloud adapter", () => {
    it("maps aligned Arabic, Bengali, and English Ayah editions cleanly", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          new Response(
            JSON.stringify({
              code: 200,
              status: "OK",
              data: [
                {
                  number: 6095,
                  text: "فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا",
                  numberInSurah: 5,
                  edition: {
                    identifier: "quran-uthmani",
                    language: "ar",
                    name: "Uthmani",
                    englishName: "Uthmani",
                    format: "text",
                    type: "quran",
                    direction: "rtl",
                  },
                  surah: {
                    number: 94,
                    name: "سُورَةُ الشَّرۡحِ",
                    englishName: "Ash-Sharh",
                    englishNameTranslation: "The Consolation",
                    numberOfAyahs: 8,
                    revelationType: "Meccan",
                  },
                },
                {
                  number: 6095,
                  text: "নিশ্চয় কষ্টের সাথে স্বস্তি রয়েছে।",
                  numberInSurah: 5,
                  edition: {
                    identifier: "bn.bengali",
                    language: "bn",
                    name: "মুহিউদ্দীন খান",
                    englishName: "Muhiuddin Khan",
                    format: "text",
                    type: "translation",
                    direction: "ltr",
                  },
                  surah: {
                    number: 94,
                    name: "سُورَةُ الشَّرۡحِ",
                    englishName: "Ash-Sharh",
                    englishNameTranslation: "The Consolation",
                    numberOfAyahs: 8,
                    revelationType: "Meccan",
                  },
                },
                {
                  number: 6095,
                  text: "For indeed, with hardship [will be] ease.",
                  numberInSurah: 5,
                  edition: {
                    identifier: "en.sahih",
                    language: "en",
                    name: "Saheeh International",
                    englishName: "Saheeh International",
                    format: "text",
                    type: "translation",
                    direction: "ltr",
                  },
                  surah: {
                    number: 94,
                    name: "سُورَةُ الشَّرۡحِ",
                    englishName: "Ash-Sharh",
                    englishNameTranslation: "The Consolation",
                    numberOfAyahs: 8,
                    revelationType: "Meccan",
                  },
                },
              ],
            }),
            { status: 200 },
          ),
        ),
      );

      const ayah = await fetchAyahMultiEdition(
        "94:5",
        {
          arabicEditionId: "quran-uthmani",
          bengaliEditionId: "bn.bengali",
          englishEditionId: "en.sahih",
        },
        "2026-11-29",
      );

      expect(ayah.surahNumber).toBe(94);
      expect(ayah.ayahNumber).toBe(5);
      expect(ayah.arabicText).toBe("فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا");
      expect(ayah.bengaliTranslation).toBe("নিশ্চয় কষ্টের সাথে স্বস্তি রয়েছে।");
      expect(ayah.englishTranslation).toBe("For indeed, with hardship [will be] ease.");
    });

    it("rejects mismatched Ayah numbers across editions", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          new Response(
            JSON.stringify({
              code: 200,
              status: "OK",
              data: [
                {
                  number: 6095,
                  text: "ar",
                  numberInSurah: 5,
                  edition: { identifier: "quran-uthmani", englishName: "Uthmani" },
                  surah: { number: 94, name: "ar", englishName: "Ash-Sharh" },
                },
                {
                  number: 6096,
                  text: "bn",
                  numberInSurah: 6,
                  edition: { identifier: "bn.bengali", englishName: "Muhiuddin Khan" },
                  surah: { number: 94, name: "ar", englishName: "Ash-Sharh" },
                },
                {
                  number: 6095,
                  text: "en",
                  numberInSurah: 5,
                  edition: { identifier: "en.sahih", englishName: "Saheeh International" },
                  surah: { number: 94, name: "ar", englishName: "Ash-Sharh" },
                },
              ],
            }),
            { status: 200 },
          ),
        ),
      );

      await expect(
        fetchAyahMultiEdition(
          "94:5",
          {
            arabicEditionId: "quran-uthmani",
            bengaliEditionId: "bn.bengali",
            englishEditionId: "en.sahih",
          },
          "2026-11-29",
        ),
      ).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
    });

    it("caches daily ayah and builds CDN audio URLs", async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            code: 200,
            status: "OK",
            data: [
              {
                number: 1,
                text: "بِسْمِ ٱللَّهِ",
                numberInSurah: 1,
                edition: { identifier: "quran-uthmani", englishName: "Uthmani" },
                surah: { number: 1, name: "الفاتحة", englishName: "Al-Faatiha" },
              },
              {
                number: 1,
                text: "পরম করুণাময়",
                numberInSurah: 1,
                edition: { identifier: "bn.bengali", englishName: "Muhiuddin Khan" },
                surah: { number: 1, name: "الفاتحة", englishName: "Al-Faatiha" },
              },
              {
                number: 1,
                text: "In the name of Allah",
                numberInSurah: 1,
                edition: { identifier: "en.sahih", englishName: "Saheeh International" },
                surah: { number: 1, name: "الفاتحة", englishName: "Al-Faatiha" },
              },
            ],
          }),
          { status: 200 },
        ),
      );
      vi.stubGlobal("fetch", fetchMock);

      const first = await getDailyAyahWithCache(
        "1:1",
        {
          arabicEditionId: "quran-uthmani",
          bengaliEditionId: "bn.bengali",
          englishEditionId: "en.sahih",
        },
        "2026-11-29",
      );
      const second = await getDailyAyahWithCache(
        "1:1",
        {
          arabicEditionId: "quran-uthmani",
          bengaliEditionId: "bn.bengali",
          englishEditionId: "en.sahih",
        },
        "2026-11-29",
      );

      expect(first.fromCache).toBe(false);
      expect(second.fromCache).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(buildAyahAudioUrl("ar.alafasy", 6095, 128)).toBe(
        "https://cdn.islamic.network/quran/audio/128/ar.alafasy/6095.mp3",
      );
    });
  });

  describe("AlAdhan adapter", () => {
    it("maps Hanafi and Standard Asr schools and normalizes timings with timezone suffix", () => {
      expect(asrSchoolToAlAdhanParam("hanafi")).toBe(1);
      expect(asrSchoolToAlAdhanParam("standard")).toBe(0);
      expect(normalizeAlAdhanClockTime("05:03 (+06)", "Fajr", "u")).toBe("05:03");
      expect(normalizeAlAdhanClockTime("5:47", "Fajr", "u")).toBe("05:47");
    });

    it("normalizes coordinate and city prayer timings + Hijri metadata", async () => {
      const fetchMock = vi.fn().mockImplementation(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              code: 200,
              status: "OK",
              data: {
                timings: {
                  Fajr: "05:03",
                  Sunrise: "06:22",
                  Dhuhr: "11:47",
                  Asr: "15:35",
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
                  timezone: "Asia/Dhaka",
                  method: { id: 1, name: "University of Islamic Sciences, Karachi" },
                },
              },
            }),
            { status: 200 },
          ),
        ),
      );
      vi.stubGlobal("fetch", fetchMock);

      const byCoords = await fetchPrayerTimingsByCoords({
        localDateYmd: "2026-11-29",
        latitude: 23.8103,
        longitude: 90.4125,
        method: 1,
        asrSchool: "hanafi",
      });
      expect(byCoords.timezone).toBe("Asia/Dhaka");
      expect(byCoords.timings.Asr).toBe("15:35");
      expect(byCoords.hijriDate?.monthEn).toBe("Jumādá al-ākhirah");

      const byCity = await fetchPrayerTimingsByCity({
        localDateYmd: "2026-11-29",
        city: "Dhaka",
        country: "Bangladesh",
        method: 1,
        asrSchool: "standard",
      });
      expect(byCity.city).toBe("Dhaka");
      expect(fetchMock.mock.calls[1]?.[0]).toContain("school=0");
    });

    it("normalizes Qibla direction within 0-360 degrees", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          new Response(
            JSON.stringify({
              code: 200,
              status: "OK",
              data: { latitude: 23.8103, longitude: 90.4125, direction: 277.567 },
            }),
            { status: 200 },
          ),
        ),
      );

      const qibla = await fetchQiblaDirection(23.8103, 90.4125);
      expect(qibla.directionDegrees).toBeCloseTo(277.567);
    });
  });

  describe("Kafela Hadith adapter", () => {
    it("falls back to v2 when v1 fails and preserves missing vs present grades accurately", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(new Response("down", { status: 503 }))
        .mockResolvedValueOnce(new Response("down", { status: 503 }))
        .mockResolvedValueOnce(
          new Response(
            JSON.stringify({
              total: 1,
              data: [
                {
                  hadithNumber: "1",
                  bookNumber: "1",
                  chapterTitle: "Revelation",
                  narrator: "Narrated 'Umar:",
                  hadith: [
                    { lang: "en", body: "Actions are by intentions.", grades: [] },
                    { lang: "ar", body: "إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ", grades: [] },
                  ],
                  reference: [{ label: "Reference", value: "Sahih al-Bukhari 1" }],
                },
                {
                  hadithNumber: "2",
                  hadith: [
                    {
                      lang: "en",
                      body: "Second hadith",
                      grades: [{ grade: "Sahih", name: "Darussalam" }],
                    },
                  ],
                  reference: [{ label: "Reference", value: "Jami` at-Tirmidhi 1" }],
                },
              ],
            }),
            { status: 200 },
          ),
        );
      vi.stubGlobal("fetch", fetchMock);

      const page = await fetchHadithsPage("bukhari", 1, "Sahih al-Bukhari", "2026-11-29");
      expect(page.items).toHaveLength(2);
      expect(page.items[0]?.grade).toBeUndefined();
      expect(page.items[1]?.grade).toBe("Sahih (Darussalam)");
      expect(fetchMock.mock.calls[2]?.[0]).toContain("https://api.kafela.net/v2");
    });

    it("selects deterministic daily hadith and caches it", async () => {
      const fetchMock = vi.fn().mockImplementation(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              total: 1,
              data: [
                {
                  hadithNumber: "1",
                  hadith: [
                    { lang: "en", body: "Actions are by intentions.", grades: [] },
                    { lang: "ar", body: "إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ", grades: [] },
                  ],
                  reference: [{ label: "Reference", value: "40 Hadith Nawawi 1" }],
                },
              ],
            }),
            { status: 200 },
          ),
        ),
      );
      vi.stubGlobal("fetch", fetchMock);

      const first = await getDailyHadithWithCache("2026-11-29");
      const second = await getDailyHadithWithCache("2026-11-29");

      expect(first.data.referenceText).toBe("40 Hadith Nawawi 1");
      expect(second.fromCache).toBe(true);
      expect(fetchMock).toHaveBeenCalledTimes(1);

      const direct = await fetchDailyHadithSeeded("2026-11-29");
      expect(direct.referenceText).toBe("40 Hadith Nawawi 1");
    });

    it("computes Kafela totalPages from item total divided by page limit (e.g. 148 / 50 = 3)", async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            total: 148,
            limit: 50,
            data: [
              {
                hadithNumber: "1",
                hadith: [{ lang: "en", body: "Sample hadith body", grades: [] }],
                reference: [{ label: "Reference", value: "Tirmidhi 1" }],
              },
            ],
          }),
          { status: 200 },
        ),
      );
      vi.stubGlobal("fetch", fetchMock);

      const page = await fetchHadithsPage("tirmidhi", 1, "Jami` at-Tirmidhi", "2026-11-29");
      expect(page.totalPages).toBe(3);
    });
  });
});
