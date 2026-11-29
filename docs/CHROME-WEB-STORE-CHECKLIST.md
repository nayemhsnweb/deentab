# Chrome Web Store Release Checklist — DeenTab

Use this pre-submission checklist when packaging and publishing `dist/` to the Chrome Web Store.

---

## 1. Manifest & Security Audit

- [x] `manifest_version`: `3`
- [x] `name`: `"DeenTab — Your Daily Islamic Companion"` (`short_name`: `"DeenTab"`)
- [x] `version`: `"0.1.0"` (semantic versioning synchronized with `package.json`)
- [x] `chrome_url_overrides.newtab`: `"newtab.html"`
- [x] **Minimum Permissions:** Only `["storage"]` requested (no `tabs`, `history`, `cookies`, `<all_urls>`, `geolocation` permission prompt in manifest — GPS stays explicit browser opt-in).
- [x] **Minimal Host Permissions:**
  - `https://api.alquran.cloud/*`
  - `https://cdn.islamic.network/*`
  - `https://api.aladhan.com/*`
  - `https://api.kafela.net/*`
- [x] **Strict Content Security Policy:** `"extension_pages": "script-src 'self'; object-src 'self';"`
- [x] **Zero Remote Code Execution:** No `<script src="https://...">`, no external font CDNs (`fonts.googleapis.com` removed; `@fontsource` WOFF/WOFF2 bundled locally), no `eval` / `new Function`.
- [x] **Icons Provided:** PNG `16x16`, `32x32`, `48x48`, `128x128` bundled in `dist/icons/`.

---

## 2. Chrome Web Store Privacy Tab Disclosures

When filling out the Chrome Web Store **Privacy practices** form:

- **Single Purpose Description:**
  > Replaces the New Tab page with a calm Islamic dashboard providing daily prayer times, a daily Quran Ayah with Bengali and English translations, a daily Dua, customizable quick links, and optional offline-resilient Islamic tools (Quran reader, Hadith browser, Tasbih counter, Qibla compass).
- **Justification for `storage`:**
  > Persists user settings (language, theme, prayer city/method/adjustments, Quran editions) and quick links locally in `chrome.storage.local` across browser restarts.
- **Justification for `host_permissions`:**
  > Enables direct HTTPS requests from the extension New Tab page to AlQuran.cloud (Quran text & translations), Islamic Network CDN (audio recitations), AlAdhan (prayer times, Hijri dates, Qibla), and Kafela Hadith API (Hadith collections) without a proxy server or backend.
- **Remote Code Usage:** Select **No, I am not using Remote code**.
- **Data Usage Certification:** Declare that DeenTab does **not** collect, transmit to developer servers, or sell personal/sensitive user data; optional location settings remain local on the user's device and go solely to AlAdhan when querying prayer times/Qibla.
- **Privacy Policy URL:** Publish or host [docs/PRIVACY.md](PRIVACY.md) in the public GitHub repository and link it in the Store dashboard.

---

## 3. Store Assets Preparation (Manual Before Upload)

- [ ] Export at least 3–4 crisp `1280x800` screenshots (Dark mode dashboard, Light mode / Bengali dashboard, Tools drawer Quran/Qibla, Settings prayer configuration).
- [ ] Prepare `440x280` small promo tile (optional `1400x560` marquee).
- [ ] Zip the contents of `dist/` (such that `manifest.json` sits at the archive root, not inside a nested `dist/` folder).
- [ ] Smoke-test the zipped archive unpacked in a clean Chrome profile before uploading.
