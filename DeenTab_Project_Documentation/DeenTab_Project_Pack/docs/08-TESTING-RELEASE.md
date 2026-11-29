# 08 — Testing and Release Plan

## 1. Unit tests

- daily ayah date seed is stable for the local date
- prayer next-event calculation
- countdown formatting
- timezone/date rollover
- settings defaults and migration
- URL validation for quick links
- API response normalization
- stale cache logic
- Bengali/English locale fallback

## 2. Integration tests

- AlQuran.cloud edition discovery
- Arabic + Bengali + English same-ayah mapping
- AlAdhan prayer timings by coordinates
- AlAdhan prayer timings by city
- Kafela collections and random Hadith
- offline cache fallback
- malformed API response
- HTTP 429 and 5xx behavior

## 3. Browser tests

- Chrome current stable
- Edge current stable
- New Tab override
- first install
- browser restart
- settings persistence
- keyboard navigation
- narrow window layout
- reduced motion
- Arabic RTL
- Bengali fonts

## 4. Prayer QA

- Verify location coordinates and timezone.
- Verify selected calculation method.
- Verify Asr school mapping against current provider docs.
- Compare several dates with a trusted local mosque timetable.
- Document expected differences; do not promise exact match for every locality.
- Test daylight-saving transitions for locations that use DST.

## 5. Quran QA

- Verify Surah and Ayah reference.
- Verify all editions refer to the same verse.
- Check Arabic diacritics and line wrapping.
- Check Bengali translation edition and attribution.
- Verify audio edition identity.
- Never silently fall back to another translation.

## 6. Accessibility QA

- keyboard-only operation
- visible focus
- screen-reader labels
- contrast
- no color-only state
- RTL navigation
- reduced-motion preference

## 7. Release checklist

- [ ] Manifest version and extension name correct.
- [ ] Only necessary permissions included.
- [ ] No remote executable scripts.
- [ ] No secrets in repository/build.
- [ ] API CORS tested from extension origin.
- [ ] API rate limits and terms reviewed.
- [ ] Quran text and translation attribution included.
- [ ] Audio rights reviewed.
- [ ] Hadith source and grade display reviewed.
- [ ] Privacy policy published.
- [ ] README and contribution guide complete.
- [ ] SupportKori embed approved or replaced by a link.
- [ ] Screenshots show actual product.
- [ ] Chrome Web Store listing does not make unsupported claims.
