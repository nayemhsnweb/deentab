import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SettingsProvider } from "@/app/providers/SettingsProvider";
import { DailyDuaCard } from "@/components/dua/DailyDuaCard";
import { CURATED_DUAS } from "@/data/curatedDuas";
import { getDailyDuaIndex } from "@/utils/dailySelection";

describe("Phase 5 Daily Dua", () => {
  it("contains only complete source-verified entries with Arabic, Bengali, English, and reference", () => {
    expect(CURATED_DUAS.length).toBeGreaterThanOrEqual(8);
    for (const dua of CURATED_DUAS) {
      expect(dua.arabicText.trim().length).toBeGreaterThan(10);
      expect(dua.bengaliMeaning.trim().length).toBeGreaterThan(10);
      expect(dua.englishMeaning.trim().length).toBeGreaterThan(10);
      expect(dua.referenceEn).toMatch(/^Al-Qur'an · Surah /);
      expect(dua.referenceBn).toMatch(/^আল-কুরআন · সূরা /);
    }
  });

  it("selects a deterministic daily Dua index per local date", () => {
    const a = getDailyDuaIndex("2026-11-29", CURATED_DUAS.length);
    const b = getDailyDuaIndex("2026-11-29", CURATED_DUAS.length);
    expect(a).toBe(b);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(CURATED_DUAS.length);
  });

  it("renders DailyDuaCard with Arabic RTL and cycles cleanly between curated Duas", () => {
    const fixedNow = new Date("2026-11-29T08:00:00Z");
    const todayIndex = getDailyDuaIndex("2026-11-29", CURATED_DUAS.length);
    const nextIndex = (todayIndex + 1) % CURATED_DUAS.length;

    render(
      <SettingsProvider>
        <DailyDuaCard now={fixedNow} effectiveTimezone="UTC" />
      </SettingsProvider>,
    );

    const todayDua = CURATED_DUAS[todayIndex]!;
    const nextDua = CURATED_DUAS[nextIndex]!;

    expect(screen.getByText(todayDua.arabicText)).toHaveAttribute("dir", "rtl");
    expect(screen.getByText(todayDua.arabicText)).toHaveAttribute("lang", "ar");

    fireEvent.click(screen.getByRole("button", { name: "Next dua" }));
    expect(screen.getByText(nextDua.arabicText)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Today" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Today" }));
    expect(screen.getByText(todayDua.arabicText)).toBeInTheDocument();
  });
});
