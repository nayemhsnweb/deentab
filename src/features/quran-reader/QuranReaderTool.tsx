import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Pause,
  Play,
  RefreshCw,
  Search,
  Volume2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSettings } from "@/app/providers/settingsContext";
import { useAudioPlayer } from "@/hooks/useAudioPlayer";
import { getSurahListWithCache, getSurahWithCache } from "@/services/api/alquranCloudClient";
import {
  deleteQuranBookmark,
  getLastReadProgress,
  listQuranBookmarks,
  type QuranReadingProgress,
  saveLastReadProgress,
  saveQuranBookmark,
} from "@/services/storage/userDataDb";
import { FALLBACK_AUDIO_EDITIONS } from "@/hooks/useDailyAyah";
import type { QuranEdition, QuranSurahContent, QuranSurahMeta } from "@/types/api";
import type { QuranBookmark } from "@/types/dashboard";

interface QuranReaderToolProps {
  audioEditions?: readonly QuranEdition[];
}

export function QuranReaderTool({ audioEditions }: QuranReaderToolProps) {
  const { settings, updateSettings } = useSettings();
  const isBn = settings.language === "bn";
  const reciterOptions =
    audioEditions && audioEditions.length > 0 ? audioEditions : FALLBACK_AUDIO_EDITIONS;

  const [surahs, setSurahs] = useState<QuranSurahMeta[]>([]);
  const [surahListError, setSurahListError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSurahNumber, setSelectedSurahNumber] = useState<number>(1);
  const [surahRetryNonce, setSurahRetryNonce] = useState<number>(0);
  const [surahState, setSurahState] = useState<{
    resolvedKey: string;
    content: QuranSurahContent | null;
    error: string | null;
  }>({
    resolvedKey: "",
    content: null,
    error: null,
  });
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>([]);
  const [lastRead, setLastRead] = useState<QuranReadingProgress | null>(null);
  const [showBookmarksOnly, setShowBookmarksOnly] = useState(false);
  const [targetScrollAyah, setTargetScrollAyah] = useState<number | null>(null);
  const versesContainerRef = useRef<HTMLDivElement | null>(null);
  const userNavigatedSurahRef = useRef(false);

  const onAudioEndedRef = useRef<(finishedGlobalAyah: number) => void>(() => {});
  const audio = useAudioPlayer((finishedGlobalAyah) => onAudioEndedRef.current(finishedGlobalAyah));

  const surahContent = surahState.content;
  const surahError = surahState.error;
  const activeSurahKey = `${selectedSurahNumber}:${settings.quran.arabicEdition}:${settings.quran.bengaliEdition}:${settings.quran.englishEdition}:${surahRetryNonce}`;
  const loadingSurah = surahState.resolvedKey !== activeSurahKey;

  useEffect(() => {
    onAudioEndedRef.current = (finishedGlobalAyah: number) => {
      if (!autoAdvance || !surahContent) return;
      const idx = surahContent.verses.findIndex((v) => v.globalAyahNumber === finishedGlobalAyah);
      const nextVerse = idx >= 0 ? surahContent.verses[idx + 1] : undefined;
      if (nextVerse) {
        audio.togglePlayAyah(nextVerse.globalAyahNumber, settings.quran.audioEdition);
      }
    };
  }, [autoAdvance, surahContent, settings.quran.audioEdition, audio]);

  useEffect(() => {
    const controller = new AbortController();
    void getSurahListWithCache(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setSurahs(res.data);
          setSurahListError(null);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setSurahListError(err instanceof Error ? err.message : "Failed to load Surah list.");
        }
      });

    void listQuranBookmarks().then(setBookmarks);
    void getLastReadProgress().then((progress) => {
      if (progress) {
        setLastRead(progress);
      }
    });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    void getSurahWithCache(
      selectedSurahNumber,
      {
        arabicEditionId: settings.quran.arabicEdition,
        bengaliEditionId: settings.quran.bengaliEdition,
        englishEditionId: settings.quran.englishEdition,
      },
      controller.signal,
    )
      .then((res) => {
        if (!controller.signal.aborted) {
          setSurahState({
            resolvedKey: activeSurahKey,
            content: res.data,
            error: null,
          });
          if (userNavigatedSurahRef.current) {
            const nextProgress: QuranReadingProgress = {
              surahNumber: selectedSurahNumber,
              ayahNumber: 1,
              updatedAt: Date.now(),
            };
            void saveLastReadProgress(nextProgress);
            setLastRead(nextProgress);
          }
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setSurahState((prev) => ({
            ...prev,
            resolvedKey: activeSurahKey,
            error: err instanceof Error ? err.message : "Unable to load Surah.",
          }));
        }
      });

    return () => controller.abort();
  }, [
    activeSurahKey,
    selectedSurahNumber,
    settings.quran.arabicEdition,
    settings.quran.bengaliEdition,
    settings.quran.englishEdition,
  ]);

  useEffect(() => {
    if (!targetScrollAyah || !surahContent || loadingSurah) return;
    const targetEl = versesContainerRef.current?.querySelector<HTMLElement>(
      `[data-ayah-number="${targetScrollAyah}"]`,
    );
    if (targetEl && typeof targetEl.scrollIntoView === "function") {
      targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [targetScrollAyah, surahContent, loadingSurah]);

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        String(s.number) === q ||
        s.englishName.toLowerCase().includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q) ||
        s.nameArabic.includes(searchQuery.trim()),
    );
  }, [surahs, searchQuery]);

  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((b) => b.id)), [bookmarks]);

  const handleToggleBookmark = async (ayahNumber: number) => {
    if (!surahContent) return;
    const id = `${surahContent.surah.number}:${ayahNumber}`;
    if (bookmarkedIds.has(id)) {
      await deleteQuranBookmark(id);
      setBookmarks((prev) => prev.filter((b) => b.id !== id));
    } else {
      const entry: QuranBookmark = {
        id,
        surahNumber: surahContent.surah.number,
        ayahNumber,
        surahNameEnglish: surahContent.surah.englishName,
        createdAt: Date.now(),
      };
      await saveQuranBookmark(entry);
      setBookmarks((prev) => [entry, ...prev.filter((b) => b.id !== id)]);
      const progress: QuranReadingProgress = {
        surahNumber: surahContent.surah.number,
        ayahNumber,
        updatedAt: Date.now(),
      };
      await saveLastReadProgress(progress);
      setLastRead(progress);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
      <aside className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold tracking-wide text-[var(--gold)] uppercase">
            {isBn ? "সূরা তালিকা" : "Surahs"}
          </span>
          <button
            type="button"
            onClick={() => setShowBookmarksOnly((v) => !v)}
            aria-pressed={showBookmarksOnly}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
              showBookmarksOnly
                ? "bg-[var(--primary)] text-white"
                : "border border-[var(--border-subtle)] text-[var(--text-muted)]"
            }`}
          >
            <Bookmark className="h-3 w-3" aria-hidden="true" />
            <span>
              {isBn ? "বুকমার্ক" : "Bookmarks"} ({bookmarks.length})
            </span>
          </button>
        </div>

        {lastRead && (lastRead.surahNumber !== selectedSurahNumber || lastRead.ayahNumber > 1) ? (
          <button
            type="button"
            onClick={() => {
              userNavigatedSurahRef.current = false;
              setShowBookmarksOnly(false);
              setTargetScrollAyah(lastRead.ayahNumber);
              setSelectedSurahNumber(lastRead.surahNumber);
            }}
            className="w-full rounded-lg border border-[var(--primary-border)] bg-[var(--primary-soft)] px-3 py-2 text-left text-xs font-medium text-[var(--text-main)]"
          >
            {isBn ? "শেষ পঠিত:" : "Resume:"} Surah {lastRead.surahNumber}:{lastRead.ayahNumber}
          </button>
        ) : null}

        {showBookmarksOnly ? (
          <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
            {bookmarks.length === 0 ? (
              <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                {isBn ? "কোনো বুকমার্ক সংরক্ষিত নেই।" : "No bookmarks saved yet."}
              </p>
            ) : (
              bookmarks.map((bm) => (
                <button
                  key={bm.id}
                  type="button"
                  onClick={() => {
                    userNavigatedSurahRef.current = false;
                    setTargetScrollAyah(bm.ayahNumber);
                    setSelectedSurahNumber(bm.surahNumber);
                    setShowBookmarksOnly(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-2 text-left text-xs hover:border-[var(--primary-border)]"
                >
                  <span className="font-medium text-[var(--text-main)]">{bm.surahNameEnglish}</span>
                  <span className="text-[var(--primary)]">
                    {bm.surahNumber}:{bm.ayahNumber}
                  </span>
                </button>
              ))
            )}
          </div>
        ) : (
          <>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isBn ? "সূরা খুঁজুন..." : "Search Surah..."}
                aria-label={isBn ? "সূরা খুঁজুন" : "Search Surah"}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)]/60 py-1.5 pr-3 pl-8 text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            {surahListError ? (
              <p className="text-xs text-[var(--error)]">{surahListError}</p>
            ) : (
              <div className="max-h-[400px] space-y-1 overflow-y-auto pr-1">
                {filteredSurahs.map((surah) => {
                  const active = surah.number === selectedSurahNumber;
                  return (
                    <button
                      key={surah.number}
                      type="button"
                      onClick={() => {
                        userNavigatedSurahRef.current = true;
                        setTargetScrollAyah(null);
                        setSelectedSurahNumber(surah.number);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                        active
                          ? "bg-[var(--primary)] text-white"
                          : "text-[var(--text-main)] hover:bg-[var(--surface)]"
                      }`}
                    >
                      <span className="truncate font-medium">
                        {surah.number}. {surah.englishName}
                      </span>
                      <span
                        lang="ar"
                        dir="rtl"
                        className={`font-arabic text-sm ${
                          active ? "text-white" : "text-[var(--gold)]"
                        }`}
                      >
                        {surah.nameArabic}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </aside>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-main)]">
                {surahContent
                  ? `${surahContent.surah.number}. ${surahContent.surah.englishName} (${surahContent.surah.englishNameTranslation})`
                  : isBn
                    ? "কুরআন পাঠক"
                    : "Quran Reader"}
              </h3>
              {surahContent ? (
                <p className="text-[11px] text-[var(--text-muted)]">
                  {surahContent.surah.numberOfAyahs} {isBn ? "আয়াত" : "Ayahs"} ·{" "}
                  {surahContent.bengaliEditionName} · {surahContent.englishEditionName}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={settings.quran.audioEdition}
              onChange={(e) =>
                updateSettings((prev) => ({
                  ...prev,
                  quran: { ...prev.quran, audioEdition: e.target.value },
                }))
              }
              aria-label={isBn ? "তেলাওয়াতকারী নির্বাচন" : "Select reciter"}
              className="max-w-[200px] rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-1 text-xs text-[var(--text-main)]"
            >
              {reciterOptions.map((ed) => (
                <option key={ed.identifier} value={ed.identifier}>
                  {ed.englishName}
                </option>
              ))}
            </select>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-1 text-xs text-[var(--text-muted)]">
              <Volume2 className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
              <input
                type="checkbox"
                checked={autoAdvance}
                onChange={(e) => setAutoAdvance(e.target.checked)}
                className="accent-[var(--primary)]"
              />
              <span>{isBn ? "ধারাবাহিক অডিও" : "Auto-advance audio"}</span>
            </label>

            {audio.isPlaying ? (
              <button
                type="button"
                onClick={audio.stop}
                className="rounded-full border border-[var(--error)]/40 bg-[var(--error-soft)] px-3 py-1 text-xs font-medium text-[var(--error)]"
              >
                {isBn ? "থামান" : "Stop audio"}
              </button>
            ) : null}
          </div>
        </div>

        {audio.error ? (
          <p
            role="alert"
            className="rounded-lg border border-[var(--error)]/30 bg-[var(--error-soft)] px-3 py-2 text-xs text-[var(--error)]"
          >
            {audio.error}
          </p>
        ) : null}

        {loadingSurah ? (
          <div className="space-y-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
              />
            ))}
          </div>
        ) : null}

        {!loadingSurah && surahError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--error)]/30 bg-[var(--error-soft)] px-4 py-3 text-xs"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-[var(--error)]" aria-hidden="true" />
              <span>{surahError}</span>
            </div>
            <button
              type="button"
              onClick={() => setSurahRetryNonce((n) => n + 1)}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--primary)] px-3 py-1.5 font-semibold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isBn ? "আবার চেষ্টা" : "Retry"}</span>
            </button>
          </div>
        ) : null}

        {!loadingSurah && !surahError && surahContent ? (
          <div ref={versesContainerRef} className="max-h-[450px] space-y-3 overflow-y-auto pr-1">
            {surahContent.verses.map((verse) => {
              const isPlayingThis =
                audio.activeGlobalAyah === verse.globalAyahNumber && audio.isPlaying;
              const isLoadingThis =
                audio.activeGlobalAyah === verse.globalAyahNumber && audio.isLoading;
              const isBookmarked = bookmarkedIds.has(
                `${surahContent.surah.number}:${verse.numberInSurah}`,
              );
              const isHighlighted = targetScrollAyah === verse.numberInSurah;

              return (
                <div
                  key={verse.numberInSurah}
                  data-ayah-number={verse.numberInSurah}
                  className={`rounded-xl border p-4 transition-colors ${
                    isHighlighted
                      ? "border-[var(--primary-border)] bg-[var(--primary-soft)]/50"
                      : "border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[var(--primary-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--primary)]">
                      {surahContent.surah.number}:{verse.numberInSurah}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          audio.togglePlayAyah(verse.globalAyahNumber, settings.quran.audioEdition)
                        }
                        aria-label={
                          isPlayingThis
                            ? `Pause ayah ${verse.numberInSurah}`
                            : `Play ayah ${verse.numberInSurah}`
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--text-main)] hover:border-[var(--primary-border)]"
                      >
                        {isPlayingThis ? (
                          <Pause className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                        ) : (
                          <Play className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                        )}
                        <span>
                          {isLoadingThis
                            ? "..."
                            : isPlayingThis
                              ? isBn
                                ? "বিরতি"
                                : "Pause"
                              : isBn
                                ? "শুনুন"
                                : "Listen"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleBookmark(verse.numberInSurah)}
                        aria-label={
                          isBookmarked
                            ? `Remove bookmark ${surahContent.surah.number}:${verse.numberInSurah}`
                            : `Bookmark ${surahContent.surah.number}:${verse.numberInSurah}`
                        }
                        className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] p-1.5 text-[var(--text-muted)] hover:border-[var(--gold)]/50 hover:text-[var(--gold)]"
                      >
                        {isBookmarked ? (
                          <BookmarkCheck
                            className="h-3.5 w-3.5 text-[var(--gold)]"
                            aria-hidden="true"
                          />
                        ) : (
                          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <p
                    lang="ar"
                    dir="rtl"
                    className="font-arabic mt-3 text-right text-2xl leading-[2.1] text-[var(--text-main)]"
                  >
                    {verse.arabicText}
                  </p>
                  <p
                    lang="bn"
                    className="font-bengali mt-3 text-sm leading-relaxed text-[var(--text-main)]"
                  >
                    {verse.bengaliTranslation}
                  </p>
                  <p lang="en" className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                    {verse.englishTranslation}
                  </p>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
