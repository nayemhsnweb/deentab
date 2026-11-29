# 03 — Direct API Integration Plan

## 1. Architecture rule

All requests are made directly from the browser extension to public provider endpoints. There is no application backend, proxy, Cloudflare Worker or server-side database.

A public API may still have usage terms, CORS restrictions, rate limits, attribution requirements or content licensing restrictions. Confirm these before release.

Never put a private API key, client secret or OAuth secret in extension source code.

## 2. Quran — AlQuran.cloud

Official API documentation:
- https://alquran.cloud/api
- https://legacy.alquran.cloud/api
- Terms: https://alquran.cloud/terms-and-conditions
- Audio CDN: https://alquran.cloud/cdn

Base URL:
`https://api.alquran.cloud/v1`

Useful endpoints:
- `GET /surah` — list 114 surahs.
- `GET /surah/{number}` — Arabic surah.
- `GET /surah/{number}/editions/{editions}` — same surah in multiple editions.
- `GET /ayah/{number}` — ayah by global number.
- `GET /ayah/{surah}:{ayah}` — ayah by surah and ayah.
- `GET /ayah/{surah}:{ayah}/editions/{editions}` — ayah in multiple editions.
- `GET /edition?format=text&language=bn` — discover Bengali text editions.
- `GET /edition?format=text&language=en` — discover English text editions.
- `GET /edition?format=audio` — discover audio editions.
- `GET /ayah/random` — random ayah; prefer a stable daily selection in DeenTab instead of random per tab open.
- `GET /search/{keyword}/all/{language}` — search translations/text; validate exact route and language behavior against current docs.

Suggested daily ayah request:
`GET https://api.alquran.cloud/v1/ayah/2:255/editions/quran-uthmani,bn.bengali,en.sahih`

Important: edition IDs must be discovered from the API, not assumed permanently. `bn.bengali` and `en.sahih` are examples to validate; if unavailable or unsuitable, let the user select another available edition.

Audio:
- API audio editions can be discovered from `/edition?format=audio`.
- Ayah CDN pattern documented by provider:
  `https://cdn.islamic.network/quran/audio/{bitrate}/{edition}/{globalAyahNumber}.mp3`
- Example edition: `ar.alafasy`.
- Confirm the reciter and bitrate are available before exposing them in Settings.

Terms and content:
- Provider states the API/CDN are free and do not require an account or key.
- Quran text must be kept exactly, including diacritics and spelling.
- Credit the source.
- Translation and recitation rights remain with their translators/reciters. Attribute them and follow their use terms.
- Cache reasonably; do not repeatedly fetch the same full Quran data on every new tab.

## 3. Prayer times, Hijri calendar and Qibla — AlAdhan

Official documentation:
- https://aladhan.com/prayer-times-api
- https://aladhan.com/calculation-methods

Base URL:
`https://api.aladhan.com/v1`

Useful endpoints:
- `GET /timings/{date}?latitude={lat}&longitude={lng}&method={method}`
- `GET /timingsByCity/{date}?city={city}&country={country}&method={method}`
- `GET /timingsByAddress/{date}?address={address}&method={method}`
- `GET /calendar/{year}/{month}?latitude={lat}&longitude={lng}&method={method}`
- `GET /qibla/{latitude}/{longitude}`
- `GET /methods`

Date path format in docs: `DD-MM-YYYY`.

Use coordinates when user explicitly grants geolocation or enters coordinates. Manual city/country is the privacy-friendly default. Avoid sending a precise address.

Prayer settings:
- Calculation method should be user-selectable.
- Asr madhhab selection should map to the provider's supported school parameter (commonly `school=1` for Hanafi and `school=0` for Shafi; verify against current docs before implementation).
- Show the selected method in Settings.
- Provide minute adjustments only if needed and clearly identify them as user adjustments.
- Prayer times can differ from local mosque or government timetables; state this in the UI.

Do not assume one calculation method is correct for every country or user. A Bangladesh-oriented default may be offered but must remain editable and should be checked against current AlAdhan method definitions and local practice.

## 4. Hadith — Kafela API

Documentation:
- https://api.kafela.net/docs

Base:
- Primary: `https://api.kafela.net/v1`
- Backup: `https://api.kafela.net/v2`

Documented endpoints:
- `GET /collections`
- `GET /collections/{collectionName}`
- `GET /collections/{collectionName}/books`
- `GET /collections/{collectionName}/books/{bookNumber}`
- `GET /collections/{collectionName}/hadiths?page={page}`
- `GET /collections/{collectionName}/books/{bookNumber}/hadiths?page={page}`
- `GET /hadiths/random`
- `GET /search?q={query}`

The API documentation currently describes it as free, no key, no authentication and no rate limits, with primary/backup endpoints. Treat those as provider claims, not an uptime guarantee.

Before showing Hadith of the Day:
- Verify collection, book and hadith number are included.
- Display the available grade/authenticity information exactly as provided.
- Do not label all results “Sahih” unless the individual record supports it.
- Check data provenance, licensing and attribution policy.
- If metadata or grading is missing, show that it is not supplied rather than infer it.

## 5. Dua content

Do not scrape random blogs or generate religious text. Prefer a small curated local dataset with:
- Arabic text
- Bengali meaning
- English meaning
- transliteration only if verified
- source/reference
- review status

The dataset should be reviewed before inclusion. If redistribution rights are unclear, use a source with explicit reuse permission or show a link to the original source instead of bundling its content.

## 6. Direct fetch implementation pattern

```ts
export async function fetchJson<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 12_000);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }

    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timeout);
  }
}
```

Do not add arbitrary retry loops. Handle:
- network failure
- timeout
- HTTP 429
- HTTP 5xx
- invalid JSON
- missing edition
- stale cache

Use a short exponential backoff for retryable errors and do not retry indefinitely.

## 7. Cache policy

Suggested local cache:
- Prayer times: cache current date and next day; refresh after local date rollover or settings change.
- Daily ayah: cache one selected ayah per local date.
- Surah metadata: cache for 30 days.
- Quran surah content: cache on demand; do not download the entire Quran on first install.
- Hadith daily item: cache for one day.
- Audio: stream by default; do not download automatically.
- API edition list: cache for several days.

These are application defaults, not provider-imposed TTLs. Allow cache clearing in Settings.

## 8. Failure and fallback

- If network is offline, show cached data and a small “Offline · showing saved content” status.
- If no cache exists, show a calm empty state and retry control.
- Do not substitute a different translation silently.
- Do not replace a failed Quran response with generated text.
- If prayer API fails, show last cached times with the cache date; do not imply they are current.
- If location is missing, ask for city/country or optional location permission.

## 9. API smoke test

Use `examples/api-smoke-test.js` in a browser console on a normal HTTPS page or in the extension development environment. Confirm actual CORS behavior from the extension origin during development. Do not assume CORS based only on a third-party list.

## 10. Provider verification checklist

Before release, verify for each provider:
- current docs and endpoint schema
- HTTPS
- CORS from `chrome-extension://` origin
- rate limits and fair-use expectations
- uptime/status page if available
- attribution requirements
- license and redistribution rights for text/audio
- language edition quality
- response shape and error behavior
