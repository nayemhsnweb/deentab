import { BookOpen, Compass, Repeat, ScrollText, X } from "lucide-react";
import { type RefObject, useEffect, useRef, useState } from "react";
import { useSettings } from "@/app/providers/settingsContext";
import { HadithTool } from "@/features/hadith/HadithTool";
import { QiblaTool } from "@/features/qibla/QiblaTool";
import { QuranReaderTool } from "@/features/quran-reader/QuranReaderTool";
import { TasbihTool } from "@/features/tasbih/TasbihTool";
import { getTranslations } from "@/i18n/translations";

import type { QuranEdition } from "@/types/api";

export type ToolTab = "quran" | "hadith" | "tasbih" | "qibla";

interface ToolsDrawerProps {
  initialTab: ToolTab;
  now: Date;
  effectiveTimezone: string;
  audioEditions?: readonly QuranEdition[];
  resolvedCoords?: { latitude: number; longitude: number };
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
}

export default function ToolsDrawer({
  initialTab,
  now,
  effectiveTimezone,
  audioEditions,
  resolvedCoords,
  onClose,
  returnFocusRef,
}: ToolsDrawerProps) {
  const { settings } = useSettings();
  const t = getTranslations(settings.language);
  const [activeTab, setActiveTab] = useState<ToolTab>(initialTab);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);
  const returnFocusTargetRef = useRef(returnFocusRef);

  useEffect(() => {
    onCloseRef.current = onClose;
    returnFocusTargetRef.current = returnFocusRef;
  }, [onClose, returnFocusRef]);

  useEffect(() => {
    closeButtonRef.current?.focus();
    const trigger = returnFocusTargetRef.current?.current;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      trigger?.focus();
    };
  }, []);

  const tabs: ReadonlyArray<{ id: ToolTab; label: string; Icon: typeof BookOpen }> = [
    { id: "quran", label: t.tools.tabs.quran, Icon: BookOpen },
    { id: "hadith", label: t.tools.tabs.hadith, Icon: ScrollText },
    { id: "tasbih", label: t.tools.tabs.tasbih, Icon: Repeat },
    { id: "qibla", label: t.tools.tabs.qibla, Icon: Compass },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tools-modal-title"
        className="glass-surface-elevated flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl text-[var(--text-main)]"
      >
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-4">
          <div>
            <h2 id="tools-modal-title" className="text-lg font-semibold">
              {t.tools.title}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">{t.tools.subtitle}</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={t.tools.close}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label={t.tools.title}
          onKeyDown={(e) => {
            const idx = tabs.findIndex((item) => item.id === activeTab);
            if (e.key === "ArrowRight") {
              e.preventDefault();
              setActiveTab(tabs[(idx + 1) % tabs.length]!.id);
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              setActiveTab(tabs[(idx - 1 + tabs.length) % tabs.length]!.id);
            }
          }}
          className="flex gap-1.5 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5"
        >
          {tabs.map(({ id, label, Icon }) => {
            const selected = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  selected
                    ? "bg-[var(--primary)] text-white"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text-main)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {activeTab === "quran" ? <QuranReaderTool audioEditions={audioEditions} /> : null}
          {activeTab === "hadith" ? (
            <HadithTool now={now} effectiveTimezone={effectiveTimezone} />
          ) : null}
          {activeTab === "tasbih" ? <TasbihTool /> : null}
          {activeTab === "qibla" ? <QiblaTool resolvedCoords={resolvedCoords} /> : null}
        </div>
      </div>
    </div>
  );
}
