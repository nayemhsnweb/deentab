import { Compass, Download, MapPin, ShieldCheck, Trash2, Upload, X } from "lucide-react";
import {
  type ChangeEvent,
  type FormEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { useSettings } from "@/app/providers/settingsContext";
import { CITY_PRESETS } from "@/data/prayerPresets";
import { getTranslations } from "@/i18n/translations";
import { clearAllCache } from "@/services/cache/cacheStore";
import type { AlAdhanMethod, QuranEdition } from "@/types/api";
import {
  type AsrSchool,
  type BackgroundStyle,
  DEFAULT_SETTINGS,
  type PrayerName,
  type ReducedMotionPreference,
  type SearchEngine,
  type ThemeMode,
} from "@/types/settings";
import { PRAYER_ORDER } from "@/utils/prayerTime";
import { SEARCH_ENGINE_LABELS } from "@/utils/url";

export type SettingsTab = "appearance" | "language" | "prayer" | "quran" | "dashboard" | "privacy";

interface SettingsModalProps {
  initialTab?: SettingsTab;
  methods: readonly AlAdhanMethod[];
  bengaliEditions: readonly QuranEdition[];
  englishEditions: readonly QuranEdition[];
  audioEditions: readonly QuranEdition[];
  activeTimezone: string;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
}

const TAB_ORDER: SettingsTab[] = [
  "appearance",
  "language",
  "prayer",
  "quran",
  "dashboard",
  "privacy",
];

export function SettingsModal({
  initialTab = "appearance",
  methods,
  bengaliEditions,
  englishEditions,
  audioEditions,
  activeTimezone,
  onClose,
  returnFocusRef,
}: SettingsModalProps) {
  const {
    settings,
    updateSettings,
    setLanguage,
    setTheme,
    resetSettings,
    clearSavedLocation,
    exportBackupJson,
    importBackupJson,
  } = useSettings();
  const t = getTranslations(settings.language);

  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [cityDraft, setCityDraft] = useState(settings.location.city);
  const [countryDraft, setCountryDraft] = useState(settings.location.country);
  const [locationSavedMsg, setLocationSavedMsg] = useState(false);
  const [geoStatus, setGeoStatus] = useState<{ loading: boolean; error: string | null }>({
    loading: false,
    error: null,
  });
  const [privacyStatus, setPrivacyStatus] = useState<{
    message: string;
    isError?: boolean;
  } | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const onCloseRef = useRef(onClose);
  const returnFocusTargetRef = useRef(returnFocusRef);

  useEffect(() => {
    onCloseRef.current = onClose;
    returnFocusTargetRef.current = returnFocusRef;
  }, [onClose, returnFocusRef]);

  useEffect(() => {
    closeButtonRef.current?.focus();
    const triggerToRestore = returnFocusTargetRef.current?.current;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      triggerToRestore?.focus();
    };
  }, []);

  const showPrivacyNotice = (message: string, isError = false) => {
    setPrivacyStatus({ message, isError });
    window.setTimeout(() => setPrivacyStatus(null), 3200);
  };

  const handleReset = () => {
    resetSettings();
    setCityDraft(DEFAULT_SETTINGS.location.city);
    setCountryDraft(DEFAULT_SETTINGS.location.country);
    showPrivacyNotice(t.settings.privacy.resetConfirm);
  };

  const handleClearCache = async () => {
    await clearAllCache();
    showPrivacyNotice(t.settings.privacy.clearCacheConfirm);
  };

  const handleRemoveLocation = () => {
    clearSavedLocation();
    setCityDraft(DEFAULT_SETTINGS.location.city);
    setCountryDraft(DEFAULT_SETTINGS.location.country);
    showPrivacyNotice(t.settings.privacy.removeLocationConfirm);
  };

  const handleExportBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: "application/json" });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = `deentab-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(objectUrl);
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const content = await file.text();
      const result = importBackupJson(content);
      if (result.ok) {
        showPrivacyNotice(t.settings.privacy.importConfirm);
      } else {
        showPrivacyNotice(result.error, true);
      }
    } catch {
      showPrivacyNotice("Unable to read backup file.", true);
    }
  };

  const handleApplyManualLocation = (event: FormEvent) => {
    event.preventDefault();
    const cleanCity = cityDraft.trim();
    const cleanCountry = countryDraft.trim();
    if (!cleanCity || !cleanCountry) return;
    const matchedPreset = CITY_PRESETS.find(
      (p) =>
        p.city.toLowerCase() === cleanCity.toLowerCase() &&
        p.country.toLowerCase() === cleanCountry.toLowerCase(),
    );
    updateSettings((prev) => ({
      ...prev,
      location: {
        ...prev.location,
        mode: "manual",
        city: cleanCity,
        country: cleanCountry,
        latitude: matchedPreset?.latitude,
        longitude: matchedPreset?.longitude,
        timezone:
          matchedPreset?.timezone ??
          Intl.DateTimeFormat().resolvedOptions().timeZone ??
          prev.location.timezone,
      },
    }));
    setLocationSavedMsg(true);
    window.setTimeout(() => setLocationSavedMsg(false), 2200);
  };

  const handleSelectPreset = (presetId: string) => {
    const preset = CITY_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    setCityDraft(preset.city);
    setCountryDraft(preset.country);
    updateSettings((prev) => ({
      ...prev,
      location: {
        mode: "manual",
        city: preset.city,
        country: preset.country,
        latitude: preset.latitude,
        longitude: preset.longitude,
        timezone: preset.timezone,
      },
      prayer: {
        ...prev.prayer,
        calculationMethod: preset.recommendedMethodId,
      },
    }));
    setLocationSavedMsg(true);
    window.setTimeout(() => setLocationSavedMsg(false), 2200);
  };

  const handleUseGeolocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoStatus({ loading: false, error: t.settings.prayer.geoUnsupported });
      return;
    }

    setGeoStatus({ loading: true, error: null });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const detectedTz =
          Intl.DateTimeFormat().resolvedOptions().timeZone || settings.location.timezone;
        updateSettings((prev) => ({
          ...prev,
          location: {
            ...prev.location,
            mode: "geolocation",
            latitude: Number(position.coords.latitude.toFixed(4)),
            longitude: Number(position.coords.longitude.toFixed(4)),
            timezone: detectedTz,
          },
        }));
        setGeoStatus({ loading: false, error: null });
      },
      () => {
        setGeoStatus({ loading: false, error: t.settings.prayer.geoDenied });
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 600_000 },
    );
  };

  const handleClearGeolocation = () => {
    updateSettings((prev) => ({
      ...prev,
      location: {
        ...prev.location,
        mode: "manual",
        latitude: undefined,
        longitude: undefined,
      },
    }));
  };

  const handleAdjustmentChange = (prayer: PrayerName, rawValue: string) => {
    const parsed = Number.parseInt(rawValue, 10);
    const clamped = Number.isNaN(parsed) ? 0 : Math.max(-30, Math.min(30, parsed));
    updateSettings((prev) => ({
      ...prev,
      prayer: {
        ...prev.prayer,
        adjustmentsMinutes: {
          ...prev.prayer.adjustmentsMinutes,
          [prayer]: clamped,
        },
      },
    }));
  };

  const hasAdjustments = PRAYER_ORDER.some(
    (name) => (settings.prayer.adjustmentsMinutes[name] ?? 0) !== 0,
  );
  const matchedPresetId =
    CITY_PRESETS.find(
      (preset) =>
        settings.location.mode === "manual" &&
        preset.city.toLowerCase() === settings.location.city.toLowerCase() &&
        preset.country.toLowerCase() === settings.location.country.toLowerCase(),
    )?.id ?? "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="glass-surface-elevated flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl text-[var(--text-main)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-4">
          <div>
            <h2 id="settings-modal-title" className="text-lg font-semibold">
              {t.settings.title}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">{t.settings.subtitle}</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={t.settings.close}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-main)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label={t.settings.title}
          onKeyDown={(e) => {
            const idx = TAB_ORDER.indexOf(activeTab);
            if (e.key === "ArrowRight") {
              e.preventDefault();
              setActiveTab(TAB_ORDER[(idx + 1) % TAB_ORDER.length]!);
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              setActiveTab(TAB_ORDER[(idx - 1 + TAB_ORDER.length) % TAB_ORDER.length]!);
            }
          }}
          className="flex gap-1 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2"
        >
          {TAB_ORDER.map((tab) => {
            const selected = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                id={`settings-tab-${tab}`}
                aria-selected={selected}
                aria-controls={`settings-panel-${tab}`}
                onClick={() => setActiveTab(tab)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  selected
                    ? "bg-[var(--primary)] text-white"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text-main)]"
                }`}
              >
                {t.settings.tabs[tab]}
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`settings-panel-${activeTab}`}
          aria-labelledby={`settings-tab-${activeTab}`}
          className="flex-1 space-y-5 overflow-y-auto p-6"
        >
          {activeTab === "appearance" ? (
            <div className="space-y-5">
              <div>
                <span className="block text-xs font-semibold tracking-wide text-[var(--text-muted)] uppercase">
                  {t.settings.appearance.themeLabel}
                </span>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(
                    [
                      ["dark", t.settings.appearance.themeDark],
                      ["light", t.settings.appearance.themeLight],
                      ["system", t.settings.appearance.themeSystem],
                    ] as ReadonlyArray<[ThemeMode, string]>
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setTheme(value)}
                      aria-pressed={settings.theme === value}
                      className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                        settings.theme === value
                          ? "border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--text-main)]"
                          : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-muted)]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold tracking-wide text-[var(--text-muted)] uppercase">
                  {t.settings.appearance.backgroundLabel}
                </span>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(
                    [
                      ["geometry", t.settings.appearance.backgroundGeometry],
                      ["gradient", t.settings.appearance.backgroundGradient],
                    ] as ReadonlyArray<[BackgroundStyle, string]>
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() =>
                        updateSettings((prev) => ({ ...prev, backgroundStyle: value }))
                      }
                      aria-pressed={settings.backgroundStyle === value}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                        settings.backgroundStyle === value
                          ? "border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--text-main)]"
                          : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-muted)]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold tracking-wide text-[var(--text-muted)] uppercase">
                  {t.settings.appearance.reducedMotionLabel}
                </span>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(
                    [
                      ["system", t.settings.appearance.motionSystem],
                      ["reduce", t.settings.appearance.motionReduce],
                      ["no-preference", t.settings.appearance.motionNormal],
                    ] as ReadonlyArray<[ReducedMotionPreference, string]>
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => updateSettings((prev) => ({ ...prev, reducedMotion: value }))}
                      aria-pressed={settings.reducedMotion === value}
                      className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                        settings.reducedMotion === value
                          ? "border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--text-main)]"
                          : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-muted)]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold tracking-wide text-[var(--text-muted)] uppercase">
                  {t.settings.appearance.clockFormatLabel}
                </span>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(
                    [
                      ["12h", t.settings.appearance.format12h],
                      ["24h", t.settings.appearance.format24h],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => updateSettings((prev) => ({ ...prev, clockFormat: value }))}
                      aria-pressed={settings.clockFormat === value}
                      className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                        settings.clockFormat === value
                          ? "border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--text-main)]"
                          : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-muted)]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-3">
                <span className="text-sm font-medium">
                  {t.settings.appearance.showSecondsLabel}
                </span>
                <input
                  type="checkbox"
                  checked={settings.showSeconds}
                  onChange={(e) =>
                    updateSettings((prev) => ({ ...prev, showSeconds: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[var(--primary)]"
                />
              </label>
            </div>
          ) : null}

          {activeTab === "language" ? (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold">{t.settings.language.label}</h3>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {t.settings.language.description}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setLanguage("en")}
                  aria-pressed={settings.language === "en"}
                  className={`rounded-xl border px-4 py-3 text-left text-sm font-medium ${
                    settings.language === "en"
                      ? "border-[var(--primary)] bg-[var(--primary-soft)]"
                      : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-muted)]"
                  }`}
                >
                  {t.settings.language.english}
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage("bn")}
                  aria-pressed={settings.language === "bn"}
                  className={`font-bengali rounded-xl border px-4 py-3 text-left text-sm font-medium ${
                    settings.language === "bn"
                      ? "border-[var(--primary)] bg-[var(--primary-soft)]"
                      : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-muted)]"
                  }`}
                >
                  {t.settings.language.bengali}
                </button>
              </div>
            </div>
          ) : null}

          {activeTab === "prayer" ? (
            <div className="space-y-5">
              <h3 className="text-sm font-semibold">{t.settings.prayer.locationTitle}</h3>

              <label className="block space-y-1 text-xs">
                <span className="text-[var(--text-muted)]">{t.settings.prayer.presetLabel}</span>
                <select
                  value={matchedPresetId}
                  onChange={(e) => handleSelectPreset(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm text-[var(--text-main)]"
                >
                  <option value="" disabled>
                    {t.settings.prayer.presetPlaceholder}
                  </option>
                  {CITY_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.city}, {preset.country}
                    </option>
                  ))}
                </select>
              </label>

              <form onSubmit={handleApplyManualLocation} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="space-y-1 text-xs">
                    <span className="text-[var(--text-muted)]">{t.settings.prayer.cityLabel}</span>
                    <input
                      type="text"
                      value={cityDraft}
                      onChange={(e) => setCityDraft(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 text-sm text-[var(--text-main)]"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="text-[var(--text-muted)]">
                      {t.settings.prayer.countryLabel}
                    </span>
                    <input
                      type="text"
                      value={countryDraft}
                      onChange={(e) => setCountryDraft(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 text-sm text-[var(--text-main)]"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-[var(--primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--primary-hover)]"
                  >
                    {t.settings.prayer.applyLocation}
                  </button>
                  {locationSavedMsg ? (
                    <span role="status" className="text-xs font-medium text-[var(--primary)]">
                      {t.settings.prayer.locationApplied}
                    </span>
                  ) : null}
                </div>
              </form>

              <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUseGeolocation}
                    disabled={geoStatus.loading}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--primary-border)] bg-[var(--primary-soft)] px-3 py-1.5 text-xs font-medium text-[var(--text-main)] hover:opacity-90 disabled:opacity-60"
                  >
                    <Compass className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                    <span>
                      {geoStatus.loading
                        ? t.settings.prayer.locating
                        : t.settings.prayer.useGeolocation}
                    </span>
                  </button>

                  {settings.location.mode === "geolocation" ? (
                    <button
                      type="button"
                      onClick={handleClearGeolocation}
                      className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-main)]"
                    >
                      {t.settings.prayer.clearGeolocation}
                    </button>
                  ) : null}
                </div>

                {settings.location.mode === "geolocation" &&
                typeof settings.location.latitude === "number" &&
                typeof settings.location.longitude === "number" ? (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--primary)]">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.settings.prayer.geoActivePrefix}: {settings.location.latitude.toFixed(4)},{" "}
                    {settings.location.longitude.toFixed(4)}
                  </p>
                ) : null}

                {geoStatus.error ? (
                  <p role="alert" className="text-xs text-[var(--error)]">
                    {geoStatus.error}
                  </p>
                ) : null}

                <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                  {t.settings.prayer.geoPrivacyNote}
                </p>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 text-xs">
                <span className="text-[var(--text-muted)]">{t.settings.prayer.timezoneLabel}</span>
                <code className="font-medium text-[var(--text-main)]">{activeTimezone}</code>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="text-[var(--text-muted)]">{t.settings.prayer.methodLabel}</span>
                <select
                  value={settings.prayer.calculationMethod}
                  onChange={(e) => {
                    const methodId = Number.parseInt(e.target.value, 10);
                    if (!Number.isNaN(methodId)) {
                      updateSettings((prev) => ({
                        ...prev,
                        prayer: { ...prev.prayer, calculationMethod: methodId },
                      }));
                    }
                  }}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm text-[var(--text-main)]"
                >
                  {methods.map((method) => (
                    <option key={method.id} value={method.id}>
                      {method.id} — {method.name}
                    </option>
                  ))}
                </select>
              </label>

              <div>
                <span className="block text-xs text-[var(--text-muted)]">
                  {t.settings.prayer.asrSchoolLabel}
                </span>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(
                    [
                      ["hanafi", t.settings.prayer.asrHanafi],
                      ["standard", t.settings.prayer.asrStandard],
                    ] as ReadonlyArray<[AsrSchool, string]>
                  ).map(([school, label]) => (
                    <button
                      key={school}
                      type="button"
                      onClick={() =>
                        updateSettings((prev) => ({
                          ...prev,
                          prayer: { ...prev.prayer, asrSchool: school },
                        }))
                      }
                      aria-pressed={settings.prayer.asrSchool === school}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-medium ${
                        settings.prayer.asrSchool === school
                          ? "border-[var(--primary)] bg-[var(--primary-soft)]"
                          : "border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-muted)]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="block text-xs font-semibold text-[var(--text-main)]">
                      {t.settings.prayer.adjustmentsTitle}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {t.settings.prayer.adjustmentsHint}
                    </span>
                  </div>
                  {hasAdjustments ? (
                    <button
                      type="button"
                      onClick={() =>
                        updateSettings((prev) => ({
                          ...prev,
                          prayer: { ...prev.prayer, adjustmentsMinutes: {} },
                        }))
                      }
                      className="text-xs font-medium text-[var(--primary)] hover:underline"
                    >
                      {t.settings.prayer.resetAdjustments}
                    </button>
                  ) : null}
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {PRAYER_ORDER.map((prayerName) => (
                    <label key={prayerName} className="space-y-1 text-xs">
                      <span className="block text-[var(--text-muted)]">
                        {t.prayer.names[prayerName]}
                      </span>
                      <input
                        type="number"
                        min={-30}
                        max={30}
                        value={settings.prayer.adjustmentsMinutes[prayerName] ?? 0}
                        onChange={(e) => handleAdjustmentChange(prayerName, e.target.value)}
                        aria-label={`${t.prayer.names[prayerName]} ${t.settings.prayer.adjustmentsTitle}`}
                        className="tabular-nums w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-sm text-[var(--text-main)]"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {activeTab === "quran" ? (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold">{t.settings.quran.editionsTitle}</h3>

              <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-3 text-xs">
                <span className="text-[var(--text-muted)]">
                  {t.settings.quran.arabicEditionLabel}
                </span>
                <code className="font-medium text-[var(--text-main)]">
                  {settings.quran.arabicEdition}
                </code>
              </div>

              <label className="block space-y-1.5 text-xs">
                <span className="block text-[var(--text-muted)]">
                  {t.settings.quran.bengaliEditionLabel}
                </span>
                <select
                  value={settings.quran.bengaliEdition}
                  onChange={(e) =>
                    updateSettings((prev) => ({
                      ...prev,
                      quran: { ...prev.quran, bengaliEdition: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm text-[var(--text-main)]"
                >
                  {bengaliEditions.map((ed) => (
                    <option key={ed.identifier} value={ed.identifier}>
                      {ed.englishName} ({ed.name}) — {ed.identifier}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5 text-xs">
                <span className="block text-[var(--text-muted)]">
                  {t.settings.quran.englishEditionLabel}
                </span>
                <select
                  value={settings.quran.englishEdition}
                  onChange={(e) =>
                    updateSettings((prev) => ({
                      ...prev,
                      quran: { ...prev.quran, englishEdition: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm text-[var(--text-main)]"
                >
                  {englishEditions.map((ed) => (
                    <option key={ed.identifier} value={ed.identifier}>
                      {ed.englishName} — {ed.identifier}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5 text-xs">
                <span className="block text-[var(--text-muted)]">
                  {t.settings.quran.audioEditionLabel}
                </span>
                <select
                  value={settings.quran.audioEdition}
                  onChange={(e) =>
                    updateSettings((prev) => ({
                      ...prev,
                      quran: { ...prev.quran, audioEdition: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm text-[var(--text-main)]"
                >
                  {audioEditions.map((ed) => (
                    <option key={ed.identifier} value={ed.identifier}>
                      {ed.englishName} — {ed.identifier}
                    </option>
                  ))}
                </select>
              </label>

              <p className="text-xs text-[var(--text-muted)]">{t.settings.quran.editionNote}</p>
            </div>
          ) : null}

          {activeTab === "dashboard" ? (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold">{t.settings.dashboard.cardsTitle}</h3>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-3">
                <span className="text-sm">{t.settings.dashboard.showSearchBarLabel}</span>
                <input
                  type="checkbox"
                  checked={settings.dashboard.showSearchBar}
                  onChange={(e) =>
                    updateSettings((prev) => ({
                      ...prev,
                      dashboard: { ...prev.dashboard, showSearchBar: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 accent-[var(--primary)]"
                />
              </label>

              {settings.dashboard.showSearchBar ? (
                <label className="block space-y-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-3 text-xs">
                  <span className="block text-[var(--text-muted)]">
                    {t.settings.dashboard.searchEngineLabel}
                  </span>
                  <select
                    value={settings.search.engine}
                    onChange={(e) =>
                      updateSettings((prev) => ({
                        ...prev,
                        search: { engine: e.target.value as SearchEngine },
                      }))
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-sm text-[var(--text-main)]"
                  >
                    {(Object.keys(SEARCH_ENGINE_LABELS) as SearchEngine[]).map((engineKey) => (
                      <option key={engineKey} value={engineKey}>
                        {SEARCH_ENGINE_LABELS[engineKey]}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-3">
                <span className="text-sm">{t.settings.dashboard.showQuickLinksLabel}</span>
                <input
                  type="checkbox"
                  checked={settings.dashboard.showQuickLinks}
                  onChange={(e) =>
                    updateSettings((prev) => ({
                      ...prev,
                      dashboard: { ...prev.dashboard, showQuickLinks: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 accent-[var(--primary)]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-3">
                <span className="text-sm">{t.settings.dashboard.showDuaLabel}</span>
                <input
                  type="checkbox"
                  checked={settings.dashboard.showDua}
                  onChange={(e) =>
                    updateSettings((prev) => ({
                      ...prev,
                      dashboard: { ...prev.dashboard, showDua: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 accent-[var(--primary)]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-3">
                <span className="text-sm">{t.settings.dashboard.showHadithLabel}</span>
                <input
                  type="checkbox"
                  checked={settings.dashboard.showHadith}
                  onChange={(e) =>
                    updateSettings((prev) => ({
                      ...prev,
                      dashboard: { ...prev.dashboard, showHadith: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 accent-[var(--primary)]"
                />
              </label>
            </div>
          ) : null}

          {activeTab === "privacy" ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <ShieldCheck className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
                  {t.settings.privacy.title}
                </h3>
                <span className="rounded-full border border-[var(--primary-border)] bg-[var(--primary-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--primary)]">
                  {t.settings.privacy.localOnlyBadge}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                {t.settings.privacy.summary}
              </p>

              <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-3 text-xs">
                <span className="text-[var(--text-muted)]">
                  {t.settings.privacy.locationStatusLabel}
                </span>
                <span className="font-medium text-[var(--text-main)]">
                  {settings.location.mode === "geolocation"
                    ? t.settings.privacy.locationStatusGps
                    : t.settings.privacy.locationStatusManual}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs font-medium text-[var(--text-main)] hover:border-[var(--primary-border)]"
                >
                  <Download className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                  <span>{t.settings.privacy.exportButton}</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs font-medium text-[var(--text-main)] hover:border-[var(--primary-border)]"
                >
                  <Upload className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                  <span>{t.settings.privacy.importButton}</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  className="hidden"
                  aria-label={t.settings.privacy.importButton}
                />

                <button
                  type="button"
                  onClick={handleClearCache}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs font-medium text-[var(--text-main)] hover:border-[var(--gold)]/50"
                >
                  <Trash2 className="h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
                  <span>{t.settings.privacy.clearCacheButton}</span>
                </button>

                <button
                  type="button"
                  onClick={handleRemoveLocation}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs font-medium text-[var(--text-main)] hover:border-[var(--gold)]/50"
                >
                  <MapPin className="h-3.5 w-3.5 text-[var(--gold)]" aria-hidden="true" />
                  <span>{t.settings.privacy.removeLocationButton}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border-subtle)] pt-3">
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-xl border border-[var(--error)]/40 bg-[var(--error-soft)] px-4 py-2 text-xs font-semibold text-[var(--error)] hover:opacity-90"
                >
                  {t.settings.privacy.resetButton}
                </button>
                {privacyStatus ? (
                  <span
                    role="status"
                    className={`text-xs font-medium ${
                      privacyStatus.isError ? "text-[var(--error)]" : "text-[var(--primary)]"
                    }`}
                  >
                    {privacyStatus.message}
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
