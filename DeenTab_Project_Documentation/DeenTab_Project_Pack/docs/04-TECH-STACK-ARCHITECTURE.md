# 04 — Technology Stack & Architecture

## 1. Selected stack

- React
- TypeScript
- Vite
- Tailwind CSS
- Chrome Extension Manifest V3
- Chrome Storage API
- IndexedDB (Dexie.js optional)
- Vitest
- Playwright (extension-compatible test setup)
- ESLint + Prettier

Keep dependencies modest. Do not add a UI library unless it improves maintainability and does not make the extension heavy.

## 2. Runtime architecture

### New Tab page
React application rendered as the extension's `newtab.html`.

Responsibilities:
- dashboard UI
- clock/countdown display
- user interactions
- API fetch orchestration or calls to service modules
- settings screens
- local data reads/writes

### Background service worker
Use only when required for:
- scheduling Chrome notifications
- handling alarms
- background refresh where supported

Manifest V3 service workers are event-driven and may be suspended. Do not rely on them as an always-running process. Do not keep the countdown timer in the background; calculate it in the New Tab page.

### Local storage
- `chrome.storage.local`: small settings and UI preferences.
- IndexedDB: cached API content, Quran content requested by the user, bookmarks and progress.
- No server database.

### API services
One adapter per provider:
- `alquranCloudClient`
- `aladhanClient`
- `kafelaHadithClient`

UI components must not contain raw fetch URLs. Keep request and response normalization in service modules.

## 3. Data flow

1. New Tab loads.
2. Render shell and locally saved preferences immediately.
3. Read cached prayer and daily content.
4. Display cache without blocking the UI.
5. Refresh stale data through direct HTTPS API calls.
6. Normalize API responses into internal types.
7. Save successful responses locally.
8. Update the UI.
9. If API fails, retain cache and show a non-intrusive status.

## 4. Manifest V3 considerations

- `chrome_url_overrides.newtab` points to the bundled New Tab page.
- Use a strict extension CSP.
- Do not load remote JavaScript libraries or remote script tags.
- Declare only the API host permissions actually required.
- Use `storage` and `alarms` only if used.
- Request `notifications` only if prayer notifications are implemented.
- Request `geolocation` through the browser API only after user action; verify extension/browser behavior.
- Avoid broad `<all_urls>` host permissions.

## 5. Suggested folder structure

```text
deentab/
├── public/
│   ├── icons/
│   └── fonts/
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   └── providers/
│   ├── components/
│   │   ├── layout/
│   │   ├── clock/
│   │   ├── prayer/
│   │   ├── quran/
│   │   ├── dua/
│   │   └── quick-links/
│   ├── features/
│   │   ├── settings/
│   │   ├── quran-reader/
│   │   ├── hadith/
│   │   └── tasbih/
│   ├── services/
│   │   ├── api/
│   │   ├── cache/
│   │   └── storage/
│   ├── background/
│   │   └── service-worker.ts
│   ├── hooks/
│   ├── types/
│   ├── utils/
│   └── styles/
├── tests/
├── docs/
├── examples/
├── manifest.json
├── newtab.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## 6. Type boundaries

- Keep provider response types separate from internal application types.
- Normalize dates and times at service boundaries.
- Store timestamps in ISO 8601 or epoch milliseconds.
- Store prayer times as local wall-clock strings plus an IANA timezone identifier.
- Do not assume API date values are UTC.
- Store Quran references using numeric Surah and Ayah identifiers.

## 7. Performance rules

- Lazy-load secondary screens.
- Do not fetch the entire Quran on startup.
- Use code splitting for Quran Reader and tools.
- Avoid large background images and autoplay media.
- Use local fonts.
- Cache stable metadata.
- Keep the Home dashboard responsive while API requests are pending.
