# DeenTab API Integration & Attribution Guide

DeenTab communicates directly from the Chrome Extension New Tab page (`chrome-extension://`) to public HTTPS APIs with no backend, proxy server, Cloudflare Worker, or private API keys.

All requests go through [src/services/api/httpClient.ts](../src/services/api/httpClient.ts) (`fetchJson`) and [src/services/cache/cacheStore.ts](../src/services/cache/cacheStore.ts) (`deentab-cache-v1` IndexedDB database with stale-cache offline fallback).

---

## 1. HTTP Client Behavior

- **Default Timeout:** `12,000 ms` per attempt via `AbortController`.
- **Bounded Retries:** Up to `2` retries (`1` retry on Kafela failover) for HTTP `429` (respecting `Retry-After` headers when supplied), HTTP `5xx`, and transient network/timeout errors using exponential backoff (`450 ms` base). HTTP `4xx` errors other than `429` are not retried.
- **Typed Error Classification (`ApiError`):** `TIMEOUT`, `NETWORK`, `RATE_LIMIT`, `SERVER_ERROR`, `HTTP_ERROR`, `INVALID_JSON`, `INVALID_RESPONSE`, `ABORTED`.
- **Stale-While-Offline Resilience:** When cached data exists beyond its TTL (`stale`), `getOrFetchWithCache` optionally emits stale cached data immediately (`onStale`) for non-blocking rendering while refreshing in the background, or falls back to stale cache if the live request fails offline.

---

## 2. Integrated Public Providers

### A. AlQuran.cloud (Quran Text, Translations & Reciter Editions)

- **Origin Permission:** `https://api.alquran.cloud/*`
- **Audio CDN Permission:** `https://cdn.islamic.network/*`
- **Adapter:** [src/services/api/alquranCloudClient.ts](../src/services/api/alquranCloudClient.ts)
- **Endpoints Used:**
  - `GET /v1/ayah/{ref}/editions/{arabicId},{bengaliId},{englishId}` — fetches synchronized Arabic (`quran-uthmani` default), Bengali (`bn.bengali` default), and English (`en.sahih` default) editions and verifies Surah, global Ayah number, and Ayah-in-Surah alignment across all three editions.
  - `GET /v1/edition` — discovers available Bengali/English text translations and Arabic audio reciters (`format=text|audio`).
  - `GET /v1/surah` — loads the 114-Surah metadata index for the Quran Reader.
  - `GET /v1/surah/{number}/editions/{arabicId},{bengaliId},{englishId}` — fetches a full Surah for the reader drawer and validates aligned verse counts.
- **Audio Streaming Constraint:** `https://cdn.islamic.network/quran/audio/{bitrate}/{edition}/{globalAyahNumber}.mp3` serves `audio/mpeg` without `Access-Control-Allow-Origin` CORS headers. Audio plays exclusively via native HTML `<audio>` elements in [src/hooks/useAudioPlayer.ts](../src/hooks/useAudioPlayer.ts), never via `fetch()` or `crossOrigin="anonymous"`.
- **Integrity Rules:** Arabic Uthmani text and diacritics are preserved verbatim without mutation; edition IDs and translator names are always attributed in the UI.

### B. AlAdhan Islamic Prayer API (Prayer Times, Hijri Date & Qibla)

- **Origin Permission:** `https://api.aladhan.com/*`
- **Adapter:** [src/services/api/aladhanClient.ts](../src/services/api/aladhanClient.ts)
- **Endpoints Used:**
  - `GET /v1/timingsByCity/{DD-MM-YYYY}?city=...&country=...&method=...&school=...`
  - `GET /v1/timings/{DD-MM-YYYY}?latitude=...&longitude=...&method=...&school=...`
  - `GET /v1/methods` — loads official calculation method IDs/names (excluding custom ID `99`).
  - `GET /v1/qibla/{latitude}/{longitude}` — returns Qibla compass bearing for user coordinates.
- **Mapping & Normalization:**
  - `asrSchool === "hanafi"` maps to `school=1`; `"standard"` maps to `school=0`.
  - Timezone annotations such as `"05:03 (+06)"` are stripped to validated `"HH:MM"` before timezone-aware calculations.
  - Both today and tomorrow timings are prefetched so post-Isha transitions immediately count down to tomorrow's Fajr.

### C. Kafela Hadith API (Daily Hadith & Collection Browser)

- **Origin Permission:** `https://api.kafela.net/*`
- **Adapter:** [src/services/api/kafelaHadithClient.ts](../src/services/api/kafelaHadithClient.ts)
- **Base Failover:** `https://api.kafela.net/v1` -> `https://api.kafela.net/v2`
- **Endpoints Used:**
  - `GET /collections` — retrieves available collections and metadata.
  - `GET /collections/{name}/hadiths?page={page}` — retrieves paginated English and Arabic Hadith entries.
- **API Reality Notes:**
  - `/v1/hadiths/random` and `/v2/hadiths/random` currently return HTTP `404`. Daily Hadith instead uses a deterministic FNV-1a hash of the local `YYYY-MM-DD` date to pick deterministically across featured collections (`nawawi40`, `riyadussalihin`, `bukhari`, `muslim`, `tirmidhi`, `abudawud`).
  - API responses may include benign HTML tags (`<p>`, `<br>`) in narrator/body text; these are sanitized to plain text without altering Arabic diacritics.
  - Hadith grades are rendered strictly if supplied by the API; missing grades are omitted rather than invented.

---

## 3. Local Cache TTL Schedule

Defined in `CACHE_TTL_MS` inside [src/services/cache/cacheStore.ts](../src/services/cache/cacheStore.ts):

| Resource            | Cache Key Prefix                      | TTL        |
| ------------------- | ------------------------------------- | ---------- |
| Daily Prayer Day    | `aladhan:city:*` / `aladhan:coords:*` | `24 hours` |
| Daily Quran Ayah    | `alquran:daily:*`                     | `24 hours` |
| Daily Hadith        | `kafela:daily:*`                      | `24 hours` |
| AlQuran Editions    | `alquran:editions:*`                  | `7 days`   |
| Kafela Collections  | `kafela:collections`                  | `14 days`  |
| Surah Index (`114`) | `alquran:surahs`                      | `30 days`  |
| Full Surah Content  | `alquran:surah:*`                     | `30 days`  |
| AlAdhan Methods     | `aladhan:methods`                     | `30 days`  |
| Qibla Bearing       | `aladhan:qibla:*`                     | `30 days`  |

---

## 4. Curated Local Data

- **Daily Duas** ([src/data/curatedDuas.ts](../src/data/curatedDuas.ts)): 10 Qur'anic supplications verified directly against AlQuran.cloud (`quran-uthmani`, `bn.bengali`, `en.sahih`) with source attribution and concise transliteration. Zero network calls are required to display Daily Dua.
