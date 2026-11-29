# 01 — Product Requirements Document (PRD)

## 1. Product summary

DeenTab replaces the browser's default New Tab page with a calm, premium Islamic daily companion. It helps users stay aware of prayer times, encounter a Quranic ayah, and access a small number of useful Islamic tools without turning the page into a crowded portal.

## 2. Product vision

Make every new tab a gentle reminder of Allah and a useful starting point for the user's browsing session.

## 3. Product principles

- Free forever; no ads, subscriptions or paid feature gates.
- Open-source application code.
- No account or sign-in.
- No application backend and no Cloudflare Workers.
- Direct calls to public APIs from the extension.
- Local-first preferences, bookmarks and progress.
- Minimal permissions and no tracking by default.
- Premium visual quality with restrained content density.
- Islamic content must be sourced, attributed and handled accurately.

## 4. Target users

- Muslims who use a desktop browser daily.
- Students and professionals who want prayer awareness and Quran reminders.
- Bengali- and English-speaking users, with Arabic content display.
- Users who value privacy and lightweight browser tools.

## 5. Platforms

- Google Chrome desktop, Manifest V3.
- Microsoft Edge desktop, Chromium-compatible Manifest V3.
- Other Chromium browsers may work but are not guaranteed until tested.
- Mobile browser support is out of scope for v1.

## 6. Languages

UI locales:
- English (`en`)
- Bengali (`bn`)

Arabic is a content language and must use right-to-left rendering (`dir="rtl"`). Do not treat Arabic as a fully translated UI locale in v1 unless translation strings are completed.

Default UI language: English. User can change it to Bengali. Store the choice locally.

## 7. Feature scope

### P0 — v1 Home dashboard

1. Digital clock with 12/24-hour preference.
2. Gregorian date and Hijri date.
3. Prayer times: Fajr, Dhuhr, Asr, Maghrib, Isha.
4. Next prayer label and live countdown.
5. Daily Quran ayah:
   - Arabic text
   - Bengali translation
   - English translation
   - Surah and ayah reference
   - translation edition/source attribution
6. Daily dua card with source/reference where available.
7. User-managed quick links.
8. Settings for language, theme, location and prayer calculation.
9. Local caching and visible offline/error states.
10. SupportKori support entry in the bottom-right corner, subject to compatible embedding approval.

### P1 — v1.1

- Basic Quran reader: Surah list, Surah view, verse navigation.
- Ayah audio playback.
- Quran bookmarks and last-read position.
- Daily Hadith card with collection and hadith reference.
- Tasbih counter.

### P2 — v1.2+

- Qibla direction (requires reliable device orientation; graceful unsupported state).
- Prayer completion tracker.
- More reciters and translation choices.
- Additional themes/backgrounds.
- Optional local export/import.

## 8. Explicitly out of scope for v1

- User accounts or cloud sync.
- Backend, server database, proxy, Cloudflare Worker or serverless function.
- Social feed, community chat or comments.
- AI-generated Quran or Hadith content.
- Large set of always-visible widgets.
- Ads, analytics, tracking pixels or monetization.
- Automatic precise geolocation without user consent.

## 9. Main user stories

- As a user, I open a new tab and immediately see the current time and next prayer.
- As a user, I can set my city manually without granting location permission.
- As a user, I can optionally allow browser geolocation for prayer calculations.
- As a user, I can read the daily ayah in Arabic, Bengali and English.
- As a user, I can identify the source and edition of the translation.
- As a user, I can switch the interface between English and Bengali.
- As a user, I can use the dashboard even if an API is temporarily unavailable, using cached content.
- As a user, I can hide optional cards and keep the page uncluttered.
- As a user, I can manage quick links without an account.

## 10. Dashboard content hierarchy

1. Header: DeenTab mark, date, language selector, settings.
2. Hero: clock and a short greeting.
3. Prayer strip: five prayer times, next prayer and countdown.
4. Main content: daily ayah card.
5. Secondary row: dua card and quick links.
6. Bottom-right: SupportKori support control, only through an approved compatible integration; otherwise a link.

Do not display every P1/P2 feature on the home page. Put secondary tools in a compact Tools panel or dedicated view.

## 11. Functional requirements

### Prayer times
- User selects a city or coordinates manually.
- Geolocation is optional and only requested after user action.
- User selects calculation method and madhhab/asr method where provider supports it.
- Times are displayed in the selected location's local timezone.
- Countdown is calculated locally and refreshed once per second.
- Recalculate on local date rollover and when location/settings change.
- Show provider attribution and a note that calculation may differ from local mosque timetables.

### Daily ayah
- Select a stable daily ayah using local date as the seed, not a random API call on every new tab.
- Fetch Arabic and selected translations from the same ayah reference.
- Always show Surah name, number and ayah number.
- Do not mix translation text with Arabic Quran text.
- Preserve all Arabic diacritics and spelling.
- Cache the daily item locally and reuse it for the day.

### Daily dua
- Use a curated, reviewed source with Arabic, translation, transliteration only when verified, and source reference.
- Do not fabricate references or claim authenticity without evidence.
- If verified data is not available, hide the card or show a clearly labeled general reminder rather than invented religious text.

### Quick links
- User can add, edit, remove and reorder links.
- Validate URLs and allow only `https:` and `http:`.
- Store locally.

## 12. Non-functional requirements

- First meaningful dashboard render target: under 2 seconds on a typical modern desktop with cached data. This is a target, not a measured guarantee.
- Avoid blocking initial render on network requests.
- No remote JavaScript dependencies.
- No telemetry by default.
- Keyboard-accessible controls and visible focus states.
- Respect reduced-motion preference.
- Correct Arabic RTL shaping and Bengali glyph rendering.
- Graceful offline mode.
- Minimal browser permissions.

## 13. Acceptance criteria for v1

- Extension installs in Chrome and Edge developer mode.
- New Tab opens DeenTab reliably.
- No console-breaking errors when APIs are unavailable.
- Prayer times show the selected location and method.
- Countdown remains correct across minute boundaries and prayer transitions.
- Daily ayah has correct Arabic, translations and reference.
- Bengali and English UI switching works.
- Arabic text is RTL and readable.
- Settings persist after browser restart.
- User can use manual location without geolocation permission.
- No backend or secret keys are required.
- No unnecessary permissions or tracking.
- SupportKori integration is either verified and compatible or safely represented by a normal link.

## 14. Success measures

Since DeenTab has no analytics by default, do not add user tracking to measure success. Use public GitHub signals (stars, issues, pull requests) and voluntary community feedback. Do not add telemetry without a separate, explicit privacy decision.
