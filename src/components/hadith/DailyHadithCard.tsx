import { AlertCircle, BookMarked, RefreshCw, ScrollText } from "lucide-react";
import { useSettings } from "@/app/providers/settingsContext";
import type { DailyHadithHookState } from "@/hooks/useDailyHadith";

interface DailyHadithCardProps {
  hadithState: DailyHadithHookState;
  onOpenHadithTool: () => void;
}

export function DailyHadithCard({ hadithState, onOpenHadithTool }: DailyHadithCardProps) {
  const { settings } = useSettings();
  const isBn = settings.language === "bn";
  const { hadith, loading, error, refresh } = hadithState;

  return (
    <article
      aria-labelledby="daily-hadith-heading"
      className="glass-card animate-card-in rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary)]">
            <ScrollText className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2
            id="daily-hadith-heading"
            className="text-xs font-semibold tracking-[0.14em] text-[var(--gold)] uppercase"
          >
            {isBn ? "আজকের হাদিস" : "Hadith of the Day"}
          </h2>
        </div>

        <button
          type="button"
          onClick={onOpenHadithTool}
          className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-muted)] hover:border-[var(--primary-border)] hover:text-[var(--text-main)]"
        >
          {isBn ? "সংকলন দেখুন" : "Browse collections"}
        </button>
      </div>

      {loading && !hadith ? (
        <div className="mt-4 h-24 animate-pulse rounded-xl bg-[var(--surface-subtle)]" />
      ) : null}

      {!loading && error && !hadith ? (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--error)]/30 bg-[var(--error-soft)] px-4 py-3 text-xs"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-[var(--error)]" aria-hidden="true" />
            {error}
          </span>
          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--primary)] px-3 py-1 font-semibold text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {isBn ? "আবার চেষ্টা" : "Retry"}
          </button>
        </div>
      ) : null}

      {hadith ? (
        <div className="mt-4 space-y-3">
          {hadith.arabicText ? (
            <p
              lang="ar"
              dir="rtl"
              className="font-arabic text-right text-xl leading-[2.05] text-[var(--text-main)]"
            >
              {hadith.arabicText}
            </p>
          ) : null}

          {hadith.narrator ? (
            <p className="text-xs font-medium text-[var(--primary)]">{hadith.narrator}</p>
          ) : null}

          {hadith.englishText ? (
            <p lang="en" className="text-sm leading-relaxed text-[var(--text-main)]">
              {hadith.englishText}
            </p>
          ) : null}

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-main)]">
              <BookMarked className="h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
              {hadith.referenceText}
            </span>
            <span>
              {hadith.grade ?? (isBn ? "গ্রেড উৎস থেকে প্রদত্ত নয়" : "Grade not supplied by source")} ·{" "}
              {hadith.sourceName}
            </span>
          </footer>
        </div>
      ) : null}
    </article>
  );
}
