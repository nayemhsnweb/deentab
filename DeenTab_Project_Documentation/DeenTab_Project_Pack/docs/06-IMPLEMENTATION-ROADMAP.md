# 06 — Implementation Roadmap

## Milestone 0 — Repository foundation

Tasks:
- Create Vite + React + TypeScript project.
- Configure Manifest V3 and Vite output.
- Add linting, formatting and type checking.
- Add local icon/font assets with appropriate licenses.
- Verify unpacked extension loads in Chrome and Edge.

Definition of done:
- New Tab opens bundled app.
- No remote scripts.
- Build output can be loaded as an unpacked extension.

## Milestone 1 — Design shell

Tasks:
- Build page background and layout.
- Build header, clock, date and settings entry.
- Build prayer strip skeleton.
- Build daily ayah card skeleton.
- Build secondary cards and SupportKori placeholder link.
- Implement dark/light/system theme.
- Implement English/Bengali UI strings.
- Add Arabic RTL typography.

Definition of done:
- Responsive, accessible UI with mock data.
- No API dependency required to render the dashboard.

## Milestone 2 — Direct API services

Tasks:
- Implement generic fetch utility with timeout and HTTP error handling.
- Implement AlQuran.cloud adapter.
- Discover Bengali and English edition IDs dynamically or from a verified configuration.
- Implement AlAdhan adapter.
- Verify CORS from actual extension origin.
- Add response normalization and runtime validation.
- Add local cache and stale indicators.

Definition of done:
- API failures do not break the page.
- No secrets or backend.
- Provider and translation source are visible.

## Milestone 3 — Prayer experience

Tasks:
- Manual city/country or coordinates setup.
- Optional geolocation flow after user click.
- Calculation method selection.
- Hanafi/standard Asr option.
- Prayer time display.
- Next prayer calculation and countdown.
- Local date rollover handling.
- Prayer calculation disclaimer.

Definition of done:
- Correct timezone and selected method reflected.
- Countdown transitions correctly at prayer time boundaries.
- Cached data is labeled when stale.

## Milestone 4 — Daily Quran and dua

Tasks:
- Stable daily ayah selection.
- Fetch Arabic and two translations for the same reference.
- Add source/edition labels.
- Curate and review dua data.
- Add copy action and accessible feedback.

Definition of done:
- No random ayah change on each tab open.
- Arabic text remains unchanged.
- All references and translations are traceable.

## Milestone 5 — Quran reader (v1.1)

Tasks:
- Surah list.
- Surah reader.
- Translation selection.
- Audio playback.
- Bookmarks and last-read position.
- On-demand caching.

## Milestone 6 — Hadith and Tasbih (v1.1)

Tasks:
- Kafela adapter.
- Hadith metadata and source display.
- Review API content provenance and reuse terms.
- Tasbih counter stored locally.
- Daily Hadith cache.

## Milestone 7 — SupportKori integration

Tasks:
- Contact SupportKori to confirm extension-compatible embed method.
- Ask whether the widget supports iframe or a static embed URL.
- If iframe is supported, verify URL, sandbox permissions, frame ancestors and CSP.
- If no supported embed exists, use a normal link/button to the creator page.
- Do not execute remotely hosted JavaScript in the extension page.

## Milestone 8 — QA and release

Tasks:
- Run full test matrix.
- Verify no backend/network calls other than documented public APIs and optional SupportKori destination.
- Verify privacy disclosures.
- Add README, license and contribution guide.
- Prepare Chrome Web Store screenshots and listing.
- Publish source repository and release notes.

## Suggested issue labels

- `area:ui`
- `area:api`
- `area:prayer`
- `area:quran`
- `area:privacy`
- `area:docs`
- `type:bug`
- `type:feature`
- `priority:p0`
- `priority:p1`
