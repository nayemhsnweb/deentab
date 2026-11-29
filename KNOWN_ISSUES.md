# DeenTab — Known Issues

No blocking issues open.

## API & Platform Findings

- **SupportKori MV3 Embed Limitation:** Inspected `https://www.supportkori.com/widget.js` and `https://www.supportkori.com/widget/nayemhossain`. SupportKori's `widget.js` relies on external script execution (disallowed under Chrome Manifest V3 CSP) and injects an undocumented iframe that forwards `window.location.href` (`parentUrl`) for payment gateway return redirects (`?sk_payment=...`), which does not apply cleanly to `chrome-extension://` New Tab pages and has no published Chrome Extension iframe specification. Per `docs/09-SUPPORTKORI-WIDGET.md`, DeenTab renders an unobtrusive, WCAG-high-contrast fixed bottom-right Support button linking directly to `https://www.supportkori.com/nayemhossain` (`#10B981`) without executing remote scripts or transmitting page context.
- **Kafela Random Endpoint:** `https://api.kafela.net/v1/hadiths/random` and `/v2/hadiths/random` currently return HTTP 404 (`"Resource not found or database unavailable."`). DeenTab uses deterministic date-seeded selection via `/v1/collections/{collection}/hadiths?page={page}` (with `/v2` failover) instead.
- **Kafela Missing Grades / Bengali:** Some collections (e.g., Sahih al-Bukhari) return `grades: []`, and Kafela provides `en` and `ar` texts without `bn`. DeenTab displays grades only when supplied and never fabricates missing grades or translations.
- **AlQuran Audio CDN CORS:** `https://cdn.islamic.network` streams `audio/mpeg` without `Access-Control-Allow-Origin: *`, so audio playback streams via native HTML `<audio>` elements without `fetch()` or `crossOrigin="anonymous"`.
- **Branded Chrome `--load-extension` behavior:** Automated unpacked extension tests run on Playwright's Chrome for Testing 159 (`channel: "chromium"`); users load `dist/` manually via `chrome://extensions` Developer Mode.
