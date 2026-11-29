import { ArrowRight, Search, X } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { useSettings } from "@/app/providers/settingsContext";
import { getTranslations } from "@/i18n/translations";
import type { SearchEngine } from "@/types/settings";
import { resolveSearchDestination, SEARCH_ENGINE_LABELS } from "@/utils/url";

export function SearchBar() {
  const { settings, updateSettings } = useSettings();
  const t = getTranslations(settings.language);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleSlashFocus = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      const active = document.activeElement;
      if (
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        active instanceof HTMLSelectElement ||
        (active instanceof HTMLElement && active.isContentEditable) ||
        document.querySelector('[role="dialog"]')
      ) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", handleSlashFocus);
    return () => window.removeEventListener("keydown", handleSlashFocus);
  }, []);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const targetUrl = resolveSearchDestination(query, settings.search.engine);
    if (!targetUrl) return;
    window.location.assign(targetUrl);
  };

  return (
    <section aria-label={t.search.inputLabel} className="mx-auto mb-4 w-full max-w-[660px]">
      <form
        onSubmit={handleSubmit}
        role="search"
        className="deentab-search-pill flex items-center gap-1.5 rounded-full py-1.5 pr-1.5 pl-4"
      >
        <Search className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />

        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.search.placeholder}
          aria-label={t.search.inputLabel}
          className="deentab-search-input min-w-0 flex-1 border-0 bg-transparent px-2 py-1.5 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] sm:text-[15px]"
        />

        {query.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            aria-label={settings.language === "bn" ? "সার্চ মুছুন" : "Clear search"}
            className="rounded-full p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <kbd
            aria-hidden="true"
            title={settings.language === "bn" ? "সার্চ করতে / চাপুন" : "Press / to focus search"}
            className="hidden rounded-md border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-sans text-[11px] font-medium text-[var(--text-muted)] sm:inline-flex"
          >
            /
          </kbd>
        )}

        <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-[var(--border-subtle)]" />

        <select
          value={settings.search.engine}
          onChange={(e) =>
            updateSettings((prev) => ({
              ...prev,
              search: { engine: e.target.value as SearchEngine },
            }))
          }
          aria-label={t.search.engineLabel}
          className="rounded-full border border-transparent bg-transparent px-2 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)]"
        >
          {(Object.keys(SEARCH_ENGINE_LABELS) as SearchEngine[]).map((engineKey) => (
            <option key={engineKey} value={engineKey}>
              {SEARCH_ENGINE_LABELS[engineKey]}
            </option>
          ))}
        </select>

        <button
          type="submit"
          aria-label={t.search.submitLabel}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[var(--primary)] px-4 text-xs font-semibold text-white transition-colors hover:bg-[var(--primary-hover)]"
        >
          <span className="hidden sm:inline">{t.search.submitLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
