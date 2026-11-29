import { Minus, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { useSettings } from "@/app/providers/settingsContext";
import { getTasbihState, saveTasbihState } from "@/services/storage/userDataDb";

interface TasbihPhrase {
  id: string;
  arabic: string;
  transliteration: string;
  meaningEn: string;
  meaningBn: string;
}

const TASBIH_PHRASES: ReadonlyArray<TasbihPhrase> = [
  {
    id: "subhanallah",
    arabic: "سُبْحَانَ اللَّهِ",
    transliteration: "SubhanAllah",
    meaningEn: "Glory be to Allah",
    meaningBn: "আল্লাহ পবিত্র ও মহিমান্বিত",
  },
  {
    id: "alhamdulillah",
    arabic: "الْحَمْدُ لِلَّهِ",
    transliteration: "Alhamdulillah",
    meaningEn: "All praise is for Allah",
    meaningBn: "সকল প্রশংসা আল্লাহর জন্য",
  },
  {
    id: "allahuakbar",
    arabic: "اللَّهُ أَكْبَرُ",
    transliteration: "Allahu Akbar",
    meaningEn: "Allah is the Greatest",
    meaningBn: "আল্লাহ সর্বশ্রেষ্ঠ",
  },
  {
    id: "astaghfirullah",
    arabic: "أَسْتَغْفِرُ اللَّهَ",
    transliteration: "Astaghfirullah",
    meaningEn: "I seek forgiveness from Allah",
    meaningBn: "আমি আল্লাহর কাছে ক্ষমা প্রার্থনা করছি",
  },
  {
    id: "tahlil",
    arabic: "لَا إِلَٰهَ إِلَّا اللَّهُ",
    transliteration: "La ilaha illallah",
    meaningEn: "There is no deity worthy of worship except Allah",
    meaningBn: "আল্লাহ ছাড়া কোনো উপাস্য নেই",
  },
];

const TARGET_OPTIONS = [33, 99, 100, 0] as const;

export function TasbihTool() {
  const { settings } = useSettings();
  const isBn = settings.language === "bn";

  const [phraseId, setPhraseId] = useState<string>("subhanallah");
  const [count, setCount] = useState<number>(0);
  const [target, setTarget] = useState<number>(33);

  useEffect(() => {
    void getTasbihState().then((saved) => {
      if (saved) {
        setPhraseId(saved.phraseId);
        setCount(saved.count);
        setTarget(saved.target);
      }
    });
  }, []);

  const persist = (nextPhraseId: string, nextCount: number, nextTarget: number) => {
    void saveTasbihState({
      phraseId: nextPhraseId,
      count: nextCount,
      target: nextTarget,
    });
  };

  const activePhrase = TASBIH_PHRASES.find((p) => p.id === phraseId) ?? TASBIH_PHRASES[0]!;

  const increment = () => {
    const next = count + 1;
    setCount(next);
    persist(phraseId, next, target);
  };

  const decrement = () => {
    const next = Math.max(0, count - 1);
    setCount(next);
    persist(phraseId, next, target);
  };

  const reset = () => {
    setCount(0);
    persist(phraseId, 0, target);
  };

  const progressRatio = target > 0 ? Math.min(1, count / target) : 0;
  const reachedTarget = target > 0 && count >= target;

  return (
    <div className="mx-auto max-w-lg space-y-6 text-center">
      <div className="flex flex-wrap justify-center gap-2">
        {TASBIH_PHRASES.map((phrase) => {
          const active = phrase.id === phraseId;
          return (
            <button
              key={phrase.id}
              type="button"
              onClick={() => {
                setPhraseId(phrase.id);
                setCount(0);
                persist(phrase.id, 0, target);
              }}
              aria-pressed={active}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                  : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
              }`}
            >
              {phrase.transliteration}
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-6">
        <p
          lang="ar"
          dir="rtl"
          className="font-arabic text-3xl leading-[1.9] text-[var(--text-main)]"
        >
          {activePhrase.arabic}
        </p>
        <p className="mt-1 text-sm font-medium text-[var(--primary)]">
          {activePhrase.transliteration}
        </p>
        <p className={`mt-1 text-xs text-[var(--text-muted)] ${isBn ? "font-bengali" : ""}`}>
          {isBn ? activePhrase.meaningBn : activePhrase.meaningEn}
        </p>

        <div className="mt-6 flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={increment}
            aria-label={isBn ? "তাসবিহ গণনা +১" : "Increment Tasbih count"}
            className={`relative flex h-36 w-36 flex-col items-center justify-center rounded-full border-2 transition-transform active:scale-95 ${
              reachedTarget
                ? "border-[var(--gold)] bg-[var(--gold-soft)]"
                : "border-[var(--primary)] bg-[var(--primary-soft)] hover:brightness-110"
            }`}
          >
            <span className="tabular-nums text-4xl font-bold text-[var(--text-main)]">{count}</span>
            <span className="mt-1 text-[11px] font-medium text-[var(--text-muted)]">
              {target > 0 ? `/ ${target}` : isBn ? "গণনা করুন" : "Tap to count"}
            </span>
          </button>

          {target > 0 ? (
            <div className="h-1.5 w-48 overflow-hidden rounded-full bg-[var(--surface)]">
              <div
                className="h-full bg-[var(--primary)] transition-all"
                style={{ width: `${Math.round(progressRatio * 100)}%` }}
              />
            </div>
          ) : null}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={decrement}
              disabled={count === 0}
              aria-label={isBn ? "১ কমান" : "Decrease count"}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>1</span>
            </button>

            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-main)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isBn ? "রিসেট" : "Reset"}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
        <span className="text-[var(--text-muted)]">{isBn ? "লক্ষ্য:" : "Target:"}</span>
        {TARGET_OPTIONS.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => {
              setTarget(opt);
              persist(phraseId, count, opt);
            }}
            aria-pressed={target === opt}
            className={`rounded-lg border px-2.5 py-1 ${
              target === opt
                ? "border-[var(--primary)] bg-[var(--primary-soft)] font-semibold text-[var(--primary)]"
                : "border-[var(--border-subtle)] text-[var(--text-muted)]"
            }`}
          >
            {opt === 0 ? "∞" : opt}
          </button>
        ))}
      </div>
    </div>
  );
}
