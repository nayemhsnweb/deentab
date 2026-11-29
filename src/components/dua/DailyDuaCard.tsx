import { Check, ChevronLeft, ChevronRight, Copy, HeartHandshake } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSettings } from "@/app/providers/settingsContext";
import { CURATED_DUAS } from "@/data/curatedDuas";
import { getTranslations } from "@/i18n/translations";
import { getDailyDuaIndex } from "@/utils/dailySelection";
import { getLocalDateYmd } from "@/utils/prayerTime";

interface DailyDuaCardProps {
  now: Date;
  effectiveTimezone: string;
}

export function DailyDuaCard({ now, effectiveTimezone }: DailyDuaCardProps) {
  const { settings } = useSettings();
  const t = getTranslations(settings.language);

  const localDateYmd = getLocalDateYmd(now, effectiveTimezone);
  const dailyIndex = getDailyDuaIndex(localDateYmd, CURATED_DUAS.length);
  const [offset, setOffset] = useState(0);
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const total = CURATED_DUAS.length;
  const activeIndex = (((dailyIndex + offset) % total) + total) % total;
  const dua = CURATED_DUAS[activeIndex] ?? CURATED_DUAS[0]!;

  const title = settings.language === "bn" ? dua.titleBn : dua.titleEn;
  const category = settings.language === "bn" ? dua.categoryBn : dua.categoryEn;
  const reference = settings.language === "bn" ? dua.referenceBn : dua.referenceEn;
  const primaryMeaning = settings.language === "bn" ? dua.bengaliMeaning : dua.englishMeaning;
  const secondaryMeaning = settings.language === "bn" ? dua.englishMeaning : dua.bengaliMeaning;

  const handleCopy = async () => {
    const content = [dua.arabicText, "", primaryMeaning, `— ${reference}`].join("\n");
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article
      aria-labelledby="daily-dua-heading"
      className="glass-card animate-card-in flex flex-col justify-between rounded-2xl p-5 sm:p-6"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--gold-soft)] text-[var(--gold)]">
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="daily-dua-heading"
                className="text-xs font-semibold tracking-[0.14em] text-[var(--gold)] uppercase"
              >
                {t.dua.heading}
              </h2>
              <p className="text-xs font-medium text-[var(--text-main)]">
                {title} · <span className="text-[var(--text-muted)]">{category}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {offset !== 0 ? (
              <button
                type="button"
                onClick={() => setOffset(0)}
                className="rounded-full border border-[var(--primary-border)] bg-[var(--primary-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--primary)]"
              >
                {t.dua.today}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setOffset((o) => o - 1)}
              aria-label={t.dua.previous}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-1 text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-main)]"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setOffset((o) => o + 1)}
              aria-label={t.dua.next}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-1 text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-main)]"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleCopy}
              aria-label={copied ? t.dua.copied : t.dua.copy}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--primary-border)] hover:text-[var(--text-main)]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                  <span className="text-[var(--primary)]">{t.dua.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.dua.copy}</span>
                </>
              )}
            </button>
          </div>
        </div>

        <p
          lang="ar"
          dir="rtl"
          className="font-arabic mt-4 text-right text-xl leading-[2.05] text-[var(--text-main)] sm:text-2xl"
        >
          {dua.arabicText}
        </p>

        {dua.transliteration ? (
          <p className="mt-2 text-xs italic text-[var(--text-muted)]">{dua.transliteration}</p>
        ) : null}

        <p
          lang={settings.language}
          className={`mt-3 text-sm leading-relaxed text-[var(--text-main)] ${
            settings.language === "bn" ? "font-bengali" : ""
          }`}
        >
          {primaryMeaning}
        </p>

        <p
          lang={settings.language === "bn" ? "en" : "bn"}
          className={`mt-2 text-xs leading-relaxed text-[var(--text-muted)] ${
            settings.language === "bn" ? "" : "font-bengali"
          }`}
        >
          {secondaryMeaning}
        </p>
      </div>

      <footer className="mt-4 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
        {t.dua.referenceLabel}: <span className="text-[var(--text-main)]/85">{reference}</span>
      </footer>
    </article>
  );
}
