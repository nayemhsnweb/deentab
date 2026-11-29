# DeenTab — Project Documentation Pack

**Tagline:** Your Daily Islamic Companion  
**Product:** Free, open-source browser New Tab extension  
**Languages:** Bengali, English, Arabic  
**Design direction:** Premium, modern, restrained glassmorphism  
**Scope:** Balanced — useful daily essentials, not an overloaded dashboard  
**Backend:** None  
**Cloudflare Workers:** Not used  
**API model:** Direct browser-to-public-API requests  
**Proposed code license:** MIT (verify third-party assets and content separately)

## What is included

- `docs/01-PRD.md` — product requirements and acceptance criteria
- `docs/02-DESIGN-SPEC.md` — layout, visual system, responsive and interaction rules
- `docs/03-API-INTEGRATION.md` — direct API endpoints, data mapping, caching and limitations
- `docs/04-TECH-STACK-ARCHITECTURE.md` — stack, Manifest V3 architecture and folder structure
- `docs/05-DATA-MODELS.md` — local data models and storage rules
- `docs/06-IMPLEMENTATION-ROADMAP.md` — milestones and developer tasks
- `docs/07-PRIVACY-SECURITY.md` — permissions, privacy and threat model
- `docs/08-TESTING-RELEASE.md` — test plan and release checklist
- `docs/09-SUPPORTKORI-WIDGET.md` — requested SupportKori widget integration notes
- `examples/manifest.example.json` — starter Manifest V3 example
- `examples/api-smoke-test.js` — simple browser-console API connectivity checks

## Important implementation decisions

1. DeenTab has no application backend, server database, proxy, serverless function or Cloudflare Worker.
2. The extension calls public APIs directly from the browser.
3. API keys and secrets must never be embedded in the extension. If a provider requires a confidential client secret, that provider cannot be used in this no-backend architecture.
4. Public availability does not automatically mean open-source licensing, unlimited usage, CORS support or permission to redistribute content. Verify provider terms, CORS, rate limits and attribution before release.
5. Quran text must be displayed accurately and separately from translations. Preserve Arabic script and diacritics; always show the translation edition and source.
6. The SupportKori script supplied by the project owner is preserved in the requirements. Chrome Extension Manifest V3 normally blocks remotely hosted JavaScript in extension pages. Do not silently load it as a remote script. Ask SupportKori for an extension-compatible iframe/embed method or an approved packaged integration. Until confirmed, show a small SupportKori link/button in the bottom-right area instead.

## Recommended first release

Build the Home dashboard first:
- clock and date
- prayer times and next-prayer countdown
- daily Quran ayah with Arabic, Bengali and English
- small dua card
- user-defined quick links
- language, theme and prayer settings
- local caching and graceful offline state

Quran Reader, Hadith library, Tasbih and Qibla should be subsequent small releases, not all crammed into the first screen.
