# DeenTab

[![CI](https://github.com/jamesfnaim-blip/deentab/actions/workflows/ci.yml/badge.svg)](https://github.com/jamesfnaim-blip/deentab/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981.svg)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-087F5B.svg)](manifest.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6.svg)](tsconfig.json)

**A free, open-source, privacy-first Islamic New Tab Chrome Extension (Manifest V3).**

DeenTab transforms every new browser tab into a calm, fast, distraction-free Islamic sanctuary featuring daily prayer times with live countdowns, a daily Quran Ayah with verified Arabic Uthmani script and Bengali/English translations, a curated daily Dua with transliteration and meaning, a privacy-clean web search bar, above-the-fold quick shortcuts, and optional study tools in English (`en`) and Bengali (`bn`).

---

## Screenshots

|                   Dark Mode Dashboard                   |                   Light Mode Dashboard                    |              Islamic Tools (Qibla & Reader)              |
| :-----------------------------------------------------: | :-------------------------------------------------------: | :------------------------------------------------------: |
| ![DeenTab Dark Mode](docs/screenshots/desktop-dark.png) | ![DeenTab Light Mode](docs/screenshots/desktop-light.png) | ![DeenTab Tools Qibla](docs/screenshots/tools-qibla.png) |

---

## Core Highlights

- **Calm Home Dashboard**
  - Digital clock (`12h` / `24h`, optional seconds), localized Gregorian date, and Hijri date from AlAdhan.
  - **Web Search Bar & Quick Shortcuts:** Centered privacy-clean search bar (`Google`, `DuckDuckGo`, `Bing`, plus direct domain/URL navigation) and above-the-fold Quick Shortcuts row with an instant **+ Add shortcut** / edit / reorder bar (`http://` and `https://` validated).
  - Five daily prayer times (`Fajr`, `Dhuhr`, `Asr`, `Maghrib`, `Isha`) plus Sunrise, next prayer highlight, live countdown, manual city presets/search, optional browser geolocation, 20+ calculation methods, `Hanafi` / `Standard` Asr juristic schools, and per-prayer minute offsets (`-30` to `+30` min).
  - **Daily Ayah:** Deterministic date-seeded daily verse (`1..6236`) displaying exact Arabic Uthmani text (`dir="rtl"`), Bengali translation, English translation, Surah/Ayah references, edition attribution, audio recitation streaming, and one-click copy.
  - **Daily Dua:** Verified Qur'anic supplications with Arabic text, transliteration, Bengali & English meanings, reference attribution, prev/next browsing, and Today reset.
  - **Optional Daily Hadith Card:** Toggleable dashboard Hadith summary sourced directly from Kafela Hadith API.
- **Lazy-Loaded Islamic Tools Drawer** (code-split to keep New Tab startup fast)
  - **Quran Reader:** Full 114-Surah index and search, aligned Arabic/Bengali/English reader, verse audio streaming with reciter selection, bookmarks, and last-read progress.
  - **Hadith Browser:** Daily Hadith view and collection browser displaying explicit grades strictly when returned by the source API.
  - **Tasbih Counter:** Five verified dhikr presets, target tracking (`33` / `99` / `100`), undo/reset, and IndexedDB persistence.
  - **Qibla Compass:** Great-circle Qibla bearing & distance to Makkah with AlAdhan API cross-check.
- **Privacy & Security First**
  - **Zero backend, zero analytics, zero telemetry, zero accounts, zero remote JavaScript, zero embedded API keys.**
  - All preferences and quick links persist locally via `chrome.storage.local` (with JSON export/import and granular cache/location reset controls); offline API cache and reader/tasbih state live in local IndexedDB.
  - Fonts (`Inter`, `Noto Sans Bengali`, `Amiri`) are subsetted and bundled locally inside the extension package.
- **Bilingual & Accessible**
  - Instant UI switching between English (`en`) and Bengali (`bn`), full RTL Arabic (`lang="ar" dir="rtl"`), dark / light / system themes, `prefers-reduced-motion` support, keyboard navigation (`Escape`, modal tablist arrow keys, visible focus rings).

---

## Tech Stack

- **UI:** React 19, TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), Tailwind CSS v4, Lucide React
- **Build & Extension:** Vite 8, Manifest V3 (`chrome_url_overrides.newtab`), bundled `@fontsource` WOFF/WOFF2 subsets
- **Quality & Testing:** ESLint 10 (`--max-warnings 0`), Prettier, Vitest + React Testing Library (`jsdom`), Playwright (Chromium unpacked extension E2E, CORS, restart persistence, and bundle audit)

---

## Development Setup

### Prerequisites

- Node.js `20+` (verified on `v24.11.0`)
- npm `10+` (verified on `11.6.2`)

### Install & Run

```bash
npm install
npm run dev        # Local Vite preview server
```

### Verification & Build Commands

```bash
npm run format:check   # Verify Prettier formatting
npm run typecheck      # Run strict TypeScript compiler check
npm run lint           # Run ESLint with --max-warnings 0
npm test               # Run unit and integration test suites (Vitest)
npm run build          # Typecheck and generate production bundle in dist/
```

### Extension E2E Verification Scripts (Playwright Chromium)

After running `npm run build`:

```bash
node tests/e2e/verify-bundle-audit.mjs   # Audit dist/ manifest, CSP, icons, bundled assets, secrets
node tests/e2e/verify-cors.mjs           # Verify live chrome-extension:// CORS calls to all APIs
node tests/e2e/verify-extension.mjs      # Verify New Tab override, RTL, themes, i18n, Tools, narrow viewport, offline reload
node tests/e2e/verify-persistence.mjs    # Verify persistence across full browser restart
node tests/e2e/verify-deep-audit.mjs     # Exhaustive browser interaction audit (0 console/page/HTTP errors)
```

---

## Loading DeenTab in Chrome / Edge (Developer Mode)

### Option A — Download Pre-Built Release

1. Download the latest `deentab-v*-chrome.zip` from [GitHub Releases](https://github.com/jamesfnaim-blip/deentab/releases) and extract it to a folder.
2. Open Chrome (`chrome://extensions/`) or Edge (`edge://extensions/`) and enable **Developer mode**.
3. Click **Load unpacked** and select the extracted folder (containing `manifest.json`).

### Option B — Build from Source

1. Build the production bundle:
   ```bash
   npm install
   npm run build
   ```
   This outputs the unpacked Chrome extension into `dist/`.
2. Open Chrome and navigate to `chrome://extensions/` (or `edge://extensions/` in Microsoft Edge).
3. Enable **Developer mode** using the toggle in the top-right corner.
4. Click **Load unpacked** and select the `dist/` folder.
5. Open a new browser tab (`Ctrl+T` / `Cmd+T`). Confirm Chrome's "Keep it" / New Tab notice if prompted on first run, and DeenTab will load immediately as your New Tab page.

---

## SupportKori Integration Note

In accordance with Chrome Manifest V3 Content Security Policy (`script-src 'self'; object-src 'self';`), third-party remotely hosted scripts such as `https://www.supportkori.com/widget.js` cannot execute inside extension pages. DeenTab renders an unobtrusive, accessible bottom-right Support button linking directly to `https://www.supportkori.com/nayemhossain` (`#10B981`, `Support nayemhossain`) without executing external scripts or exposing local browser context.

---

## Documentation

- [API Integration & Attribution Guide](docs/API.md)
- [Privacy Policy](docs/PRIVACY.md)
- [Contributing Guidelines](CONTRIBUTING.md)
- [Chrome Web Store Submission Checklist](docs/CHROME-WEB-STORE-CHECKLIST.md)
- [Project Status](PROJECT_STATUS.md) · [Development Log](DEVELOPMENT_LOG.md) · [Test Report](TEST_REPORT.md) · [Known Issues](KNOWN_ISSUES.md)

---

## License & Attribution

Released under the [MIT License](LICENSE).

You are free to use, fork, modify, and redistribute DeenTab for personal or community projects, **provided that you keep the original copyright notice and give clear credit to Nayem Hossain ([jamesfnaim-blip](https://github.com/jamesfnaim-blip)) and DeenTab** in all copies, forks, and derivative works.
