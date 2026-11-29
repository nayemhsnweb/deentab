import { AlertCircle, BookOpen, Check, Copy, Pause, Play, RefreshCw, WifiOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSettings } from "@/app/providers/settingsContext";
import { useAudioPlayer } from "@/hooks/useAudioPlayer";
import type { DailyAyahHookState } from "@/hooks/useDailyAyah";
import { getTranslations } from "@/i18n/translations";

interface DailyAyahCardProps {
  ayahState: DailyAyahHookState;
  onOpenQuranReader: () => void;
}

export function DailyAyahCard({ ayahState, onOpenQuranReader }: DailyAyahCardProps) {
  const { settings } = useSettings();
  const t = getTranslations(settings.language);
  const { ayah, loading, error, isStale, refresh } = ayahState;
  const audio = useAudioPlayer();
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    if (!ayah) return;
    const text = [
      ayah.arabicText,
      "",
      ayah.bengaliTranslation,
      ayah.englishTranslation,
      `— ${t.ayah.surahLabel} ${ayah.surahNameEnglish} (${ayah.surahNumber}:${ayah.ayahNumber})`,
      `${ayah.bengaliEditionName} · ${ayah.englishEditionName}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const showOfflineBadge = Boolean(ayah && (isStale || error));
  const isPlayingThis = Boolean(
    ayah && audio.activeGlobalAyah === ayah.globalAyahNumber && audio.isPlaying,
  );
  const isLoadingThis = Boolean(
    ayah && audio.activeGlobalAyah === ayah.globalAyahNumber && audio.isLoading,
  );

  return (
    <article
      aria-labelledby="daily-ayah-heading"
      className="glass-card animate-card-in rounded-2xl p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary)]">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2
            id="daily-ayah-heading"
            className="text-xs font-semibold tracking-[0.16em] text-[var(--gold)] uppercase"
          >
            {t.ayah.heading}
          </h2>
          {showOfflineBadge && ayah ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--gold)]/35 bg-[var(--gold-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--gold)]">
              <WifiOff className="h-3 w-3" aria-hidden="true" />
              <span>
                {t.ayah.offlineSavedPrefix} {ayah.date}
              </span>
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ayah ? (
            <button
              type="button"
              onClick={() =>
                audio.togglePlayAyah(ayah.globalAyahNumber, settings.quran.audioEdition)
              }
              aria-label={isPlayingThis ? t.ayah.pauseAudio : t.ayah.listenAudio}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--primary-border)] hover:text-[var(--text-main)]"
            >
              {isPlayingThis ? (
                <Pause className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
              )}
              <span>
                {isLoadingThis ? "..." : isPlayingThis ? t.ayah.pauseAudio : t.ayah.listenAudio}
              </span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onOpenQuranReader}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--primary-border)] hover:text-[var(--text-main)]"
          >
            <span>{t.ayah.openReader}</span>
          </button>

          {ayah ? (
            <button
              type="button"
              onClick={handleCopy}
              aria-label={copied ? t.ayah.copied : t.ayah.copy}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--primary-border)] hover:text-[var(--text-main)]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                  <span className="text-[var(--primary)]">{t.ayah.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.ayah.copy}</span>
                </>
              )}
            </button>
          ) : null}
        </div>
      </div>

      {audio.error ? (
        <p role="alert" className="mt-3 text-xs text-[var(--error)]">
          {audio.error}
        </p>
      ) : null}

      {loading && !ayah ? (
        <div aria-label={t.ayah.loadingLabel} className="mx-auto mt-6 max-w-3xl space-y-4">
          <div className="mx-auto h-10 w-3/4 animate-pulse rounded-lg bg-[var(--surface-subtle)]" />
          <div className="h-16 w-full animate-pulse rounded-lg bg-[var(--surface-subtle)]" />
          <div className="h-12 w-5/6 animate-pulse rounded-lg bg-[var(--surface-subtle)]" />
        </div>
      ) : null}

      {!loading && error && !ayah ? (
        <div
          role="alert"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--error)]/30 bg-[var(--error-soft)] px-4 py-3 text-xs text-[var(--text-main)]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-[var(--error)]" aria-hidden="true" />
            <span>
              {t.ayah.errorMessage} ({error})
            </span>
          </div>
          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--primary)] px-3 py-1.5 font-semibold text-white hover:bg-[var(--primary-hover)]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.ayah.retry}</span>
          </button>
        </div>
      ) : null}

      {ayah ? (
        <>
          <div className="mx-auto mt-6 max-w-3xl">
            <p
              lang="ar"
              dir="rtl"
              className="font-arabic text-center text-3xl leading-[2.15] text-[var(--text-main)] sm:text-4xl"
            >
              {ayah.arabicText}
            </p>

            <div className="mt-6 space-y-4 border-t border-[var(--border-subtle)] pt-5">
              <div className="space-y-1">
                <span className="inline-block rounded bg-[var(--primary-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--primary)]">
                  {t.ayah.bengaliLabel}
                </span>
                <p
                  lang="bn"
                  className="font-bengali text-base leading-relaxed text-[var(--text-main)]"
                >
                  {ayah.bengaliTranslation}
                </p>
              </div>

              <div className="space-y-1">
                <span className="inline-block rounded bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                  {t.ayah.englishLabel}
                </span>
                <p
                  lang="en"
                  className="text-sm leading-relaxed text-[var(--text-muted)] sm:text-base"
                >
                  {ayah.englishTranslation}
                </p>
              </div>
            </div>
          </div>

          <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--text-muted)]">
            <div className="flex flex-wrap items-center gap-2 font-medium text-[var(--text-main)]">
              <span>
                {t.ayah.surahLabel} {ayah.surahNameEnglish}
              </span>
              <span aria-hidden="true" className="text-[var(--gold)]">
                ·
              </span>
              <span>
                {ayah.surahNumber}:{ayah.ayahNumber}
              </span>
              <span dir="ltr">
                (
                <span lang="ar" dir="rtl" className="font-arabic text-sm text-[var(--gold)]">
                  {ayah.surahNameArabic}
                </span>
                )
              </span>
            </div>

            <p className="text-xs text-[var(--text-muted)]">
              {t.ayah.sourcePrefix}: AlQuran.cloud ({ayah.arabicEditionId}) ·{" "}
              {ayah.bengaliEditionName} ({ayah.bengaliEditionId}) · {ayah.englishEditionName} (
              {ayah.englishEditionId})
            </p>
          </footer>
        </>
      ) : null}
    </article>
  );
}
