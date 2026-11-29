# DeenTab — Development Log

## 2026-11-29 — Phase 0: Project Inspection and Setup (Complete)

### Documentation Reviewed

- Reviewed all files in `DeenTab_Project_Documentation/DeenTab_Project_Pack/`:
  - `README.md`
  - `docs/01-PRD.md` through `docs/09-SUPPORTKORI-WIDGET.md`
  - `examples/manifest.example.json` and `examples/api-smoke-test.js`
- Reviewed Gravitas skill (`SKILL.md`, `gravitas-typescript/SKILL.md`, `references/*`, `resources/*`).

### Files Created & Configured

- `.gitignore`, `.prettierrc`, `.prettierignore`
- `package.json`, `tsconfig.json`, `eslint.config.js`, `vite.config.ts`, `vitest.config.ts`
- `manifest.json` (MV3 with `chrome_url_overrides.newtab`, `storage` permission, documented `host_permissions`, strict CSP)
- `newtab.html`
- `public/icons/icon.svg` and generated PNG icons `icon16.png`, `icon32.png`, `icon48.png`, `icon128.png` via `scripts/generate-icons.mjs`
- `src/styles/index.css` (Tailwind v4 + bundled `@fontsource/inter`, `@fontsource/noto-sans-bengali`, `@fontsource/amiri` subsets)
- `src/main.tsx`, `src/app/App.tsx`
- `tests/setup.ts`, `tests/smoke.test.tsx`, `tests/e2e/verify-extension.mjs`

### Key Technical Decisions

- **TypeScript ~5.9.3:** Selected within `typescript-eslint` peer bounds (`<6.1.0`) with `strict: true` and `noUncheckedIndexedAccess: true`.
- **Font Subsetting:** Imported only `inter/latin`, `noto-sans-bengali/bengali`, and `amiri/arabic` CSS weights locally (`dist/assets` JS 68.83 kB gzip, CSS 2.95 kB gzip).
- **Manifest Copy Plugin:** Built-in Vite `copyManifestPlugin` validates and copies `manifest.json` to `dist/manifest.json` without heavy bundler plugins.
- **Extension Verification:** Verified real unpacked MV3 extension loading and `chrome://newtab/` override in Chrome for Testing 159 via Playwright.

## 2026-11-29 — Phase 1: Premium UI Foundation (Complete)

- Created core TypeScript types (`src/types/settings.ts`, `src/types/dashboard.ts`) and full English/Bengali i18n dictionary (`src/i18n/translations.ts`).
- Implemented CSS design tokens (`src/styles/index.css`) with dark, light, and system themes, subtle Islamic geometric texture, visible focus rings, `tabular-nums`, and `prefers-reduced-motion` support.
- Built `SettingsProvider` (`src/app/providers/SettingsProvider.tsx`, `src/app/providers/settingsContext.ts`), `useNow` hook, URL validator (`src/utils/url.ts`), and localized date/time/preview prayer utilities (`src/utils/dateTime.ts`).
- Built dashboard components: `DeenTabLogo`, `Header`, `HeroClock`, `PrayerStrip`, `DailyAyahCard`, `DailyDuaCard`, `QuickLinksCard`, `SupportKoriButton`, and accessible 6-tab `SettingsModal`.
- Extracted `settingsContext.ts` to keep Vite Fast Refresh clean (`0` ESLint warnings).

## 2026-11-29 — Phase 2: API Integration Foundation (Complete)

- Audited live responses from AlQuran.cloud, AlAdhan, and Kafela Hadith API prior to adapter implementation:
  - Confirmed `api.kafela.net/v1/hadiths/random` and `/v2/hadiths/random` return HTTP 404 while `/v1/collections` and `/v1/collections/{name}/hadiths?page={n}` return HTTP 200.
  - Confirmed `cdn.islamic.network` MP3 audio serves `audio/mpeg` without `Access-Control-Allow-Origin`, confirming HTML `<audio>` streaming (not `fetch` blob downloads) is required.
  - Confirmed AlAdhan `/calendar` returns `"HH:MM (+TZ)"` suffixes and `school=1` maps to `HANAFI` while `school=0` maps to `STANDARD`.
- Created domain API types (`src/types/api.ts`), shared `fetchJson` client (`src/services/api/httpClient.ts`) with timeouts, bounded retries for HTTP 429/5xx, and typed `ApiError` codes.
- Created IndexedDB-backed local cache (`src/services/cache/cacheStore.ts`) with TTL freshness, stale-cache offline fallback via `getOrFetchWithCache`, and graceful memory/localStorage fallback.
- Created independent service adapters: `alquranCloudClient.ts`, `aladhanClient.ts`, and `kafelaHadithClient.ts` (including v1→v2 failover and deterministic date-seeded daily Hadith selection).
- Verified all 31 unit/integration tests and confirmed live HTTP 200 + CORS from the actual `chrome-extension://` New Tab origin via Playwright.

## 2026-11-29 — Phase 3: Prayer Times System (Complete)

- Added `src/data/prayerPresets.ts` (10 city presets + 23 verified AlAdhan calculation methods fallback).
- Added `src/utils/prayerTime.ts` for IANA timezone-aware `YYYY-MM-DD` resolution, minute adjustment wrapping (`-30` to `+30` min), exact prayer boundary transitions, after-Isha rollover to tomorrow's Fajr, and stale date mismatch detection.
- Added `src/hooks/usePrayerTimes.ts` with non-blocking stale cache callback (`onStale` in `cacheStore.ts`), today + tomorrow prefetching, and automatic local date rollover refresh.
- Updated `HeroClock`, `Header`, `PrayerStrip`, `SettingsModal` (Prayer tab with presets, manual city/country, explicit-click GPS geolocation with privacy disclosure, calculation method selector, Hanafi/Standard Asr, and minute offsets), and `App.tsx`.
- Added `tests/prayerTime.test.ts` and `tests/prayerIntegration.test.tsx`; verified all 37 unit/integration tests and live prayer loading in Chromium MV3 New Tab.

## 2026-11-29 — Phase 4: Quran Integration (Complete)

- Added `src/utils/dailySelection.ts` (`getDailyAyahGlobalNumber`) using deterministic FNV-1a hashing on the local `YYYY-MM-DD` date across all 6,236 Quranic ayahs.
- Added `src/hooks/useDailyAyah.ts` with dynamic Bengali/English edition discovery via AlQuran.cloud (`/v1/edition`), non-blocking stale cache fallback (`onStale`), and automatic date rollover refresh.
- Updated `DailyAyahCard.tsx` with exact Arabic Uthmani rendering (`lang="ar" dir="rtl"`), clearly separated Bengali and English translations, Surah/Ayah references, edition attribution, Copy button feedback, loading skeleton, error retry state, and offline stale cache notice.
- Added Bengali & English edition selectors to `SettingsModal.tsx` (Quran tab) and verified in `tests/dailyAyah.test.tsx` (40 total passing tests) plus live Chromium MV3 verification.

## 2026-11-29 — Phase 5: Daily Dua (Complete)

- Verified 10 standalone Qur'anic supplications directly against AlQuran.cloud (`quran-uthmani`, `bn.bengali`, `en.sahih`) and stored them in `src/data/curatedDuas.ts` with exact references and verified transliterations where concise.
- Added deterministic date-seeded Dua selection (`getDailyDuaIndex` in `src/utils/dailySelection.ts`).
- Enhanced `DailyDuaCard.tsx` with previous/next browsing and instant `"Today"` reset while preserving Arabic RTL (`lang="ar" dir="rtl"`), localized primary/secondary meanings, and copy feedback.
- Added `tests/dailyDua.test.tsx`; 43/43 tests pass and Chromium MV3 E2E passes.

## 2026-11-29 — Phase 6: Local Storage and Settings (Complete)

- Added `src/services/storage/localStore.ts` providing `chrome.storage.local` persistence, automatic legacy `localStorage` migration, multi-tab `chrome.storage.onChanged` synchronization, strict schema normalization, and JSON backup build/parse validation (rejecting non-http/https quick links).
- Added `src/services/storage/userDataDb.ts` using IndexedDB (`deentab-userdata-v1`) with fallback for Quran bookmarks, last-read progress, and Tasbih state.
- Refactored `SettingsProvider.tsx` to hydrate asynchronously from `chrome.storage.local` without overwrite races and persist mutator updates reliably.
- Expanded `SettingsModal.tsx` (Privacy tab) with location mode indicator, JSON export/import, separate Clear Cached API Data, Remove Saved Location, and Reset All Settings controls.
- Verified with `tests/localStore.test.ts` (45/45 tests pass) and `tests/e2e/verify-persistence.mjs` across full Chromium browser close and relaunch.

## 2026-11-29 — Phase 7: SupportKori Integration (Complete)

- Inspected `https://www.supportkori.com/widget.js` and `https://www.supportkori.com/widget/nayemhossain` headers/source: confirmed `widget.js` executes remotely (prohibited by MV3 CSP) and creates an undocumented iframe passing `window.location.href` for `?sk_payment=` gateway return redirects, with no official Chrome Extension embed documentation.
- Updated `SupportKoriButton.tsx` preserving fixed bottom-right placement, creator ID `nayemhossain`, message `Support nayemhossain`, `#10B981` background color, and high-contrast `#042419` foreground text (`>8.5:1` contrast) linking safely to `https://www.supportkori.com/nayemhossain`.
- Added `tests/supportKori.test.tsx` and bottom-right/zero-remote-script checks in `verify-extension.mjs` (46/46 tests pass).

## 2026-11-29 — Phase 8: Additional Islamic Features (Complete)

- Implemented `src/utils/qibla.ts` (great-circle bearing and Haversine distance to Kaaba) and sanitized HTML markup in `kafelaHadithClient.ts` without touching Arabic diacritics.
- Added `useAudioPlayer.ts` (native HTML `<audio>` streaming from `cdn.islamic.network` with auto-advance support), `useDailyHadith.ts`, and audio reciter discovery in `useDailyAyah.ts`.
- Implemented lazy-loaded `ToolsDrawer.tsx` (`React.lazy` code-split into `ToolsDrawer-*.js`, `8.85 kB` gzip) containing:
  - `QuranReaderTool.tsx` (114-Surah search, verse-by-verse Arabic/Bengali/English view, on-demand Surah cache, audio playback, bookmarks, last-read tracking)
  - `HadithTool.tsx` + optional `DailyHadithCard.tsx` (Hadith of the Day, collection browser, grade shown strictly when supplied)
  - `TasbihTool.tsx` (5 verified dhikr presets, target progress bar, undo/reset, IndexedDB persistence)
  - `QiblaTool.tsx` (SVG compass rose, bearing, distance to Makkah, AlAdhan cross-check)
- Added `tests/phase8Tools.test.tsx` (50/50 tests pass) and updated Chromium E2E to test ToolsDrawer, Tasbih, and Qibla.

## 2026-11-29 — Phase 9: Final UI/UX Polish (Complete)

- Improved light-mode `--gold` accent contrast (`#8a651d`), cursor states for buttons, Suspense fallback copy when lazy-loading the Tools drawer, `ArrowLeft`/`ArrowRight` tablist keyboard navigation in `SettingsModal.tsx` and `ToolsDrawer.tsx`, and bookmark jump highlighting in `QuranReaderTool.tsx`.
- Fixed Arabic Surah name bidi parenthesis mirroring in `DailyAyahCard.tsx` (`dir="ltr"` wrapper around parentheses outside the `lang="ar" dir="rtl"` span).
- Refined `SupportKoriButton.tsx` and `App.tsx` responsive layout so the Support link stays `fixed right-5 bottom-5` on desktop viewports (`>= 768px`) and flows cleanly bottom-right beneath main cards on narrow (`< 768px`) windows without overlapping interactive controls.
- Rebuilt and visually verified rendered Chromium screenshots (`desktop-dark`, `desktop-light`, `tools-qibla`, `narrow-mobile`) plus offline reload via Playwright.

## 2026-11-29 — Phase 10: Final QA and Production Build (Complete)

- Added open-source documentation and store readiness deliverables: `LICENSE` (MIT), `README.md` (with Chrome/Edge Developer Mode installation instructions), `docs/API.md`, `docs/PRIVACY.md`, `CONTRIBUTING.md`, and `docs/CHROME-WEB-STORE-CHECKLIST.md`.
- Added automated production bundle audit (`tests/e2e/verify-bundle-audit.mjs`) verifying Manifest V3 schema, minimal `["storage"]` permission, 4 explicit API `host_permissions`, strict `script-src 'self'; object-src 'self';` CSP, local icon files, zero remote script/font CDN references, and zero embedded secret patterns across `dist/`.
- Fixed Settings & Tools modal dropdown bug caused by `useNow(1000)` re-rendering inline `onClose` closures every second and re-running the modal mount focus effect (`SettingsModal.tsx` and `ToolsDrawer.tsx`), stabilized `onClose` via `useCallback` + refs, added clean Arabic verse-by-verse reciter filtering in `useDailyAyah.ts`, and added an inline Reciter selector in `QuranReaderTool.tsx`.
- Added above-the-fold Hero `SearchBar` (Google / DuckDuckGo / Bing + direct domain/URL navigation, `/` focus shortcut, zero keystroke telemetry, toggleable in Settings -> Dashboard) and `QuickShortcutsBar` directly beneath Search with instant `+ Add shortcut` / edit / reorder controls synced to `chrome.storage.local` and bare-domain normalization (`youtube.com` -> `https://youtube.com/`).
- Conducted full code + live Chromium MV3 audit (`tests/e2e/verify-deep-audit.mjs`), catching and fixing five additional edge-case bugs:
  - Fixed Kafela Hadith pagination math (`Math.ceil(total / limit)` instead of treating total items as `totalPages`) + page-1 fallback on sparse upstream pages (`kafelaHadithClient.ts`) and removed the 10-item page slice cap in `HadithTool.tsx`.
  - Fixed `QuranReaderTool.tsx` overwriting saved `lastRead` progress with `Surah 1:1` on initial mount before clicking `Resume`.
  - Fixed `SettingsModal.tsx` retaining previous city coordinates (`latitude`/`longitude`) when entering custom manual cities and synced draft inputs cleanly on `Reset saved location` / `Reset all settings`; forwarded live AlAdhan coordinates to `QiblaTool.tsx`.
  - Fixed `useAudioPlayer.ts` triggering a spurious error on empty-src `stop()` and added `<form noValidate>` in `QuickShortcutsBar.tsx` so custom validation runs cleanly in real Chrome.
- Executed full pre-release QA across Prettier, TypeScript (`tsc --noEmit`), ESLint (`--max-warnings 0`), Vitest (`14` files, `55` tests), Vite production build, bundle audit, extension CORS verification, desktop/narrow/dropdown/offline Chromium E2E, restart persistence, and deep Chrome audit.
