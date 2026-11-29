import { AlertCircle, BookMarked, RefreshCw, ScrollText } from "lucide-react";
import { useEffect, useState } from "react";
import { useSettings } from "@/app/providers/settingsContext";
import { useDailyHadith } from "@/hooks/useDailyHadith";
import { fetchHadithsPage, getHadithCollectionsWithCache } from "@/services/api/kafelaHadithClient";
import type { HadithCollectionMeta, HadithRecord } from "@/types/api";
import { getLocalDateYmd } from "@/utils/prayerTime";

interface HadithToolProps {
  now: Date;
  effectiveTimezone: string;
}

export function HadithTool({ now, effectiveTimezone }: HadithToolProps) {
  const { settings } = useSettings();
  const isBn = settings.language === "bn";
  const localDateYmd = getLocalDateYmd(now, effectiveTimezone);

  const daily = useDailyHadith(true, now, effectiveTimezone);
  const [collections, setCollections] = useState<HadithCollectionMeta[]>([]);
  const [selectedCollection, setSelectedCollection] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [browseItems, setBrowseItems] = useState<HadithRecord[]>([]);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [browseLoading, setBrowseLoading] = useState(false);
  const [browseError, setBrowseError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void getHadithCollectionsWithCache(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setCollections(res.data);
        }
      })
      .catch(() => {
        // Collection list optional if offline.
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!selectedCollection) return undefined;
    const controller = new AbortController();
    const meta = collections.find((c) => c.name === selectedCollection);

    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setBrowseLoading(true);
        setBrowseError(null);
      }
    });

    void fetchHadithsPage(
      selectedCollection,
      page,
      meta?.englishTitle ?? selectedCollection,
      localDateYmd,
      controller.signal,
    )
      .then((res) => {
        if (!controller.signal.aborted) {
          setBrowseItems(res.items);
          setTotalPages(res.totalPages);
          setBrowseLoading(false);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setBrowseLoading(false);
          setBrowseError(err instanceof Error ? err.message : "Failed to load collection hadiths.");
        }
      });

    return () => controller.abort();
  }, [selectedCollection, page, collections, localDateYmd]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-3">
        <div className="flex items-center gap-2">
          <ScrollText className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-main)]">
              {selectedCollection
                ? (collections.find((c) => c.name === selectedCollection)?.englishTitle ??
                  selectedCollection)
                : isBn
                  ? "আজকের হাদিস"
                  : "Hadith of the Day"}
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              {isBn
                ? "উৎস: Kafela Hadith API (প্রদত্ত রেফারেন্স ও গ্রেড অনুসারে)"
                : "Source: Kafela Hadith API · Grade displayed only when supplied"}
            </p>
          </div>
        </div>

        <select
          value={selectedCollection}
          onChange={(e) => {
            setSelectedCollection(e.target.value);
            setPage(1);
          }}
          aria-label={isBn ? "হাদিস সংকলন নির্বাচন" : "Select Hadith collection"}
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-1.5 text-xs text-[var(--text-main)]"
        >
          <option value="">{isBn ? "আজকের হাদিস (দৈনিক)" : "Hadith of the Day"}</option>
          {collections.map((col) => (
            <option key={col.name} value={col.name}>
              {col.englishTitle} ({col.totalAvailableHadith})
            </option>
          ))}
        </select>
      </div>

      {!selectedCollection ? (
        <>
          {daily.loading && !daily.hadith ? (
            <div className="h-40 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]" />
          ) : null}

          {!daily.loading && daily.error && !daily.hadith ? (
            <div
              role="alert"
              className="flex items-center justify-between rounded-xl border border-[var(--error)]/30 bg-[var(--error-soft)] px-4 py-3 text-xs"
            >
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-[var(--error)]" aria-hidden="true" />
                {daily.error}
              </span>
              <button
                type="button"
                onClick={daily.refresh}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--primary)] px-3 py-1 font-semibold text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                {isBn ? "আবার চেষ্টা" : "Retry"}
              </button>
            </div>
          ) : null}

          {daily.hadith ? <HadithDisplayCard hadith={daily.hadith} isBn={isBn} /> : null}
        </>
      ) : (
        <div className="space-y-3">
          {browseLoading ? (
            <div className="h-40 animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]" />
          ) : null}
          {browseError ? (
            <p role="alert" className="text-xs text-[var(--error)]">
              {browseError}
            </p>
          ) : null}
          {!browseLoading && !browseError ? (
            <>
              <div className="max-h-[380px] space-y-3 overflow-y-auto pr-1">
                {browseItems.map((item) => (
                  <HadithDisplayCard key={item.id} hadith={item} isBn={isBn} />
                ))}
              </div>
              <div className="flex items-center justify-between pt-2 text-xs text-[var(--text-muted)]">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-[var(--border-subtle)] px-3 py-1 disabled:opacity-40"
                >
                  {isBn ? "পূর্ববর্তী" : "Previous"}
                </button>
                <span>
                  {isBn ? "পৃষ্ঠা" : "Page"} {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-[var(--border-subtle)] px-3 py-1 disabled:opacity-40"
                >
                  {isBn ? "পরবর্তী" : "Next"}
                </button>
              </div>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function HadithDisplayCard({ hadith, isBn }: { hadith: HadithRecord; isBn: boolean }) {
  return (
    <article className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--gold)]">
          <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
          {hadith.referenceText}
        </span>
        <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-2.5 py-0.5 text-[11px] text-[var(--text-muted)]">
          {hadith.grade ?? (isBn ? "গ্রেড উৎস থেকে প্রদত্ত নয়" : "Grade not supplied by source")}
        </span>
      </div>

      {hadith.chapterTitle ? (
        <p className="text-xs font-medium text-[var(--text-muted)]">{hadith.chapterTitle}</p>
      ) : null}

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

      <p className="border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-muted)]">
        {hadith.collectionTitle}
        {hadith.bookNumber ? ` · Book ${hadith.bookNumber}` : ""} · Hadith {hadith.hadithNumber} ·{" "}
        {hadith.sourceName}
      </p>
    </article>
  );
}
