import { LayoutGrid, Monitor, Moon, Settings, Sun } from "lucide-react";
import type { RefObject } from "react";
import { useSettings } from "@/app/providers/settingsContext";
import { getTranslations } from "@/i18n/translations";
import type { ThemeMode } from "@/types/settings";
import { formatCompactDate } from "@/utils/dateTime";
import { DeenTabLogo } from "./DeenTabLogo";

interface HeaderProps {
  now: Date;
  effectiveTimezone?: string;
  onOpenTools: () => void;
  onOpenSettings: () => void;
  toolsTriggerRef: RefObject<HTMLButtonElement | null>;
  settingsTriggerRef: RefObject<HTMLButtonElement | null>;
}

const NEXT_THEME: Record<ThemeMode, ThemeMode> = {
  dark: "light",
  light: "system",
  system: "dark",
};

export function Header({
  now,
  effectiveTimezone,
  onOpenTools,
  onOpenSettings,
  toolsTriggerRef,
  settingsTriggerRef,
}: HeaderProps) {
  const { settings, setLanguage, setTheme } = useSettings();
  const t = getTranslations(settings.language);
  const compactDate = formatCompactDate(
    now,
    settings.language,
    effectiveTimezone || settings.location.timezone,
  );

  const ThemeIcon = settings.theme === "light" ? Sun : settings.theme === "dark" ? Moon : Monitor;
  const themeLabel =
    settings.theme === "light"
      ? t.header.themeLight
      : settings.theme === "dark"
        ? t.header.themeDark
        : t.header.themeSystem;

  return (
    <header className="w-full border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/40 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1160px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <DeenTabLogo className="h-8 w-8 shrink-0" />
          <div className="min-w-0">
            <span className="block truncate text-base font-semibold tracking-tight text-[var(--text-main)]">
              {t.brand.name}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <span className="hidden rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--text-muted)] md:inline-flex">
            {compactDate}
          </span>

          <button
            ref={toolsTriggerRef}
            type="button"
            onClick={onOpenTools}
            aria-label={t.header.tools}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text-main)] transition-colors hover:border-[var(--primary-border)] hover:bg-[var(--primary-soft)]"
          >
            <LayoutGrid className="h-4 w-4 shrink-0 text-[var(--gold)]" aria-hidden="true" />
            <span className="hidden sm:inline">{t.header.tools}</span>
          </button>

          <div
            role="group"
            aria-label={t.header.languageLabel}
            className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] p-0.5"
          >
            <button
              type="button"
              onClick={() => setLanguage("en")}
              aria-pressed={settings.language === "en"}
              aria-label={t.header.switchToEnglish}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                settings.language === "en"
                  ? "bg-[var(--primary)] text-white"
                  : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage("bn")}
              aria-pressed={settings.language === "bn"}
              aria-label={t.header.switchToBengali}
              className={`font-bengali rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                settings.language === "bn"
                  ? "bg-[var(--primary)] text-white"
                  : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
              }`}
            >
              বাংলা
            </button>
          </div>

          <button
            type="button"
            onClick={() => setTheme(NEXT_THEME[settings.theme])}
            aria-label={`${t.header.themeToggle} (${themeLabel})`}
            title={`${t.header.themeToggle}: ${themeLabel}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-main)]"
          >
            <ThemeIcon className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />
            <span className="hidden sm:inline">{themeLabel}</span>
          </button>

          <button
            ref={settingsTriggerRef}
            type="button"
            onClick={onOpenSettings}
            aria-label={t.header.settings}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text-main)] transition-colors hover:border-[var(--primary-border)] hover:bg-[var(--primary-soft)]"
          >
            <Settings className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />
            <span className="hidden sm:inline">{t.header.settings}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
