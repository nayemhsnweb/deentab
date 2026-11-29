# DeenTab Privacy Policy

**Effective Date:** November 29, 2026

DeenTab is built as a free, open-source, privacy-first Chrome Extension. We do not operate any backend servers, user accounts, analytics pipelines, advertising trackers, or telemetry collectors.

---

## 1. Data Stored Locally on Your Device

All user settings and cached content stay exclusively inside your browser:

1. **Extension Preferences & Quick Links (`chrome.storage.local`)**
   - Stored under keys `deentab:settings:v1` and `deentab:quick-links:v1` (with `localStorage` fallback when previewed outside an extension environment):
     - Language (`en` / `bn`), theme (`dark` / `light` / `system`), background style, reduced-motion preference, clock format (`12h` / `24h`), seconds visibility, preferred search engine (`Google`, `DuckDuckGo`, or `Bing`)
     - Prayer location settings (manual city/country or explicit opt-in coordinates), calculation method ID, Asr school (`hanafi` / `standard`), per-prayer minute adjustments
     - Selected Quran translation and audio reciter editions, dashboard section visibility toggles, and user Quick Shortcuts (`chrome.storage.local` only; no autocomplete keystroke telemetry — search form submits only navigate on user Enter/click)
2. **Offline API Cache (IndexedDB `deentab-cache-v1`)**
   - Caches public responses from AlQuran.cloud, AlAdhan, and Kafela Hadith API so New Tab pages render cleanly offline and minimize duplicate network calls.
3. **Reading & Practice State (IndexedDB `deentab-userdata-v1`)**
   - Stores your Quran bookmarks, last-read Surah/Ayah position, and Tasbih counter state locally on your device.

We never upload, sell, share, or sync your personal preferences, bookmarks, or browsing history to any DeenTab server.

---

## 2. Location Access & Default Behavior

- **Manual Location by Default:** DeenTab defaults to a manual city (`Dhaka, Bangladesh`) and never requests device GPS automatically on load.
- **Explicit User Opt-In:** Browser geolocation (`navigator.geolocation`) is invoked **only** when you explicitly click **Use Current Location** inside Settings -> Prayer.
- **Clear Disclosure & Removal:** Your coordinates are stored locally solely to calculate prayer times and Qibla direction via AlAdhan and local spherical trigonometry, and can be deleted anytime via **Settings -> Privacy -> Remove Saved Location**.

---

## 3. External API Requests

When online, DeenTab makes direct HTTPS requests from your browser to the following third-party Islamic content APIs solely to retrieve public data:

| Provider                | Host Permission                 | Purpose                                                    | Data Sent                                                                  |
| ----------------------- | ------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------- |
| **AlQuran.cloud**       | `https://api.alquran.cloud/*`   | Daily Ayah, Surah reader text, translation & reciter lists | Requested Surah/Ayah and edition IDs                                       |
| **Islamic Network CDN** | `https://cdn.islamic.network/*` | Audio Ayah recitation streaming (`<audio>`)                | Selected reciter ID and Ayah number                                        |
| **AlAdhan API**         | `https://api.aladhan.com/*`     | Prayer times, Hijri date, methods, Qibla bearing           | City/country (or opt-in coordinates), date, calculation method, Asr school |
| **Kafela Hadith API**   | `https://api.kafela.net/*`      | Daily Hadith & Hadith collection reader                    | Selected collection/page                                                   |

DeenTab only visits `https://www.supportkori.com/nayemhossain` in a new tab if you explicitly click the optional Support button.

---

## 4. Permissions Explanation

- **`storage`:** Stores user preferences and quick links persistently across Chrome restarts via `chrome.storage.local`.
- **Host permissions (`api.alquran.cloud`, `cdn.islamic.network`, `api.aladhan.com`, `api.kafela.net`):** Allows direct HTTPS requests and audio streaming from the `chrome-extension://` New Tab origin without third-party proxy servers.
- **No broad browsing permissions:** DeenTab does **not** request `tabs`, `history`, `cookies`, `bookmarks`, `<all_urls>`, or `scripting`.

---

## 5. User Control & Data Deletion

Inside **Settings -> Privacy**, you can at any time:

- **Export Backup (JSON):** Download a portable JSON snapshot of your settings and quick links.
- **Import Backup (JSON):** Restore validated settings and quick links (`http://` / `https://` URLs enforced).
- **Clear Cached API Data:** Delete cached API entries from IndexedDB without affecting your settings or quick links.
- **Remove Saved Location:** Erase stored coordinates and revert to default city settings.
- **Reset All Settings:** Restore defaults across preferences and quick links.
- Uninstalling DeenTab from `chrome://extensions` removes extension storage completely.

---

## 6. Contact & Source Transparency

Because DeenTab is open-source (MIT License), every network call, storage key, and permission can be audited directly in the repository source code.
