import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { SettingsProvider } from "@/app/providers/SettingsProvider";
import { useSettings } from "@/app/providers/settingsContext";
import { HeroClock } from "@/components/clock/HeroClock";
import { DailyDuaCard } from "@/components/dua/DailyDuaCard";
import { DailyHadithCard } from "@/components/hadith/DailyHadithCard";
import { Header } from "@/components/layout/Header";
import { SupportKoriButton } from "@/components/layout/SupportKoriButton";
import { PrayerStrip } from "@/components/prayer/PrayerStrip";
import { QuickShortcutsBar } from "@/components/quick-links/QuickShortcutsBar";
import { DailyAyahCard } from "@/components/quran/DailyAyahCard";
import { SearchBar } from "@/components/search/SearchBar";
import { SettingsModal, type SettingsTab } from "@/features/settings/SettingsModal";
import type { ToolTab } from "@/features/tools/ToolsDrawer";
import { useDailyAyah } from "@/hooks/useDailyAyah";
import { useDailyHadith } from "@/hooks/useDailyHadith";
import { useNow } from "@/hooks/useNow";
import { usePrayerTimes } from "@/hooks/usePrayerTimes";

const LazyToolsDrawer = lazy(() => import("@/features/tools/ToolsDrawer"));

function DashboardShell() {
  const { settings } = useSettings();
  const now = useNow(1000);
  const prayerState = usePrayerTimes(settings, now);
  const ayahState = useDailyAyah(settings, now, prayerState.effectiveTimezone);
  const hadithState = useDailyHadith(
    settings.dashboard.showHadith,
    now,
    prayerState.effectiveTimezone,
  );

  const [settingsModal, setSettingsModal] = useState<{ open: boolean; tab: SettingsTab }>({
    open: false,
    tab: "appearance",
  });
  const [toolsDrawer, setToolsDrawer] = useState<{ open: boolean; tab: ToolTab }>({
    open: false,
    tab: "quran",
  });

  const settingsTriggerRef = useRef<HTMLButtonElement | null>(null);
  const toolsTriggerRef = useRef<HTMLButtonElement | null>(null);

  const showSecondaryRow = settings.dashboard.showDua || settings.dashboard.showHadith;

  const openSettingsTab = useCallback((tab: SettingsTab) => {
    setToolsDrawer((prev) => ({ ...prev, open: false }));
    setSettingsModal({ open: true, tab });
  }, []);

  const openToolsTab = useCallback((tab: ToolTab) => {
    setSettingsModal((prev) => ({ ...prev, open: false }));
    setToolsDrawer({ open: true, tab });
  }, []);

  const closeSettingsModal = useCallback(() => {
    setSettingsModal((prev) => ({ ...prev, open: false }));
  }, []);

  const closeToolsDrawer = useCallback(() => {
    setToolsDrawer((prev) => ({ ...prev, open: false }));
  }, []);

  return (
    <div className="deentab-backdrop relative min-h-screen overflow-x-hidden text-[var(--text-main)]">
      {settings.backgroundStyle === "geometry" ? (
        <div
          aria-hidden="true"
          className="deentab-geometry-layer pointer-events-none fixed inset-0 z-0"
        />
      ) : null}

      <div className="relative z-10 flex min-h-screen flex-col">
        <Header
          now={now}
          effectiveTimezone={prayerState.effectiveTimezone}
          onOpenTools={() => openToolsTab("quran")}
          onOpenSettings={() => openSettingsTab("appearance")}
          toolsTriggerRef={toolsTriggerRef}
          settingsTriggerRef={settingsTriggerRef}
        />

        <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-3 pb-4 sm:px-6 md:pb-24 lg:px-8">
          <HeroClock
            now={now}
            effectiveTimezone={prayerState.effectiveTimezone}
            aladhanHijri={prayerState.todayRecord?.hijriDate}
          />

          {settings.dashboard.showSearchBar ? <SearchBar /> : null}
          {settings.dashboard.showQuickLinks ? <QuickShortcutsBar /> : null}

          <div className="space-y-6">
            <PrayerStrip
              now={now}
              prayerState={prayerState}
              onOpenPrayerSettings={() => openSettingsTab("prayer")}
            />

            <DailyAyahCard ayahState={ayahState} onOpenQuranReader={() => openToolsTab("quran")} />

            {showSecondaryRow ? (
              <div
                className={`grid grid-cols-1 gap-6 ${
                  settings.dashboard.showDua && settings.dashboard.showHadith
                    ? "md:grid-cols-2"
                    : ""
                }`}
              >
                {settings.dashboard.showDua ? (
                  <DailyDuaCard now={now} effectiveTimezone={prayerState.effectiveTimezone} />
                ) : null}
                {settings.dashboard.showHadith ? (
                  <DailyHadithCard
                    hadithState={hadithState}
                    onOpenHadithTool={() => openToolsTab("hadith")}
                  />
                ) : null}
              </div>
            ) : null}
          </div>
        </main>

        <SupportKoriButton />
      </div>

      {settingsModal.open ? (
        <SettingsModal
          key={settingsModal.tab}
          initialTab={settingsModal.tab}
          methods={prayerState.methods}
          bengaliEditions={ayahState.bengaliEditions}
          englishEditions={ayahState.englishEditions}
          audioEditions={ayahState.audioEditions}
          activeTimezone={prayerState.effectiveTimezone}
          onClose={closeSettingsModal}
          returnFocusRef={settingsTriggerRef}
        />
      ) : null}

      {toolsDrawer.open ? (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
              <div className="glass-surface-elevated rounded-xl px-5 py-3 text-xs font-medium text-[var(--text-main)]">
                {settings.language === "bn" ? "টুলস লোড হচ্ছে..." : "Loading tools..."}
              </div>
            </div>
          }
        >
          <LazyToolsDrawer
            key={toolsDrawer.tab}
            initialTab={toolsDrawer.tab}
            now={now}
            effectiveTimezone={prayerState.effectiveTimezone}
            audioEditions={ayahState.audioEditions}
            resolvedCoords={
              prayerState.todayRecord
                ? {
                    latitude: prayerState.todayRecord.latitude,
                    longitude: prayerState.todayRecord.longitude,
                  }
                : undefined
            }
            onClose={closeToolsDrawer}
            returnFocusRef={toolsTriggerRef}
          />
        </Suspense>
      ) : null}
    </div>
  );
}

export function App() {
  return (
    <SettingsProvider>
      <DashboardShell />
    </SettingsProvider>
  );
}
