# Contributing to DeenTab

Thank you for helping improve DeenTab — a free, privacy-first, open-source Islamic New Tab extension.

---

## Core Engineering & Content Principles

1. **Zero Backend & Privacy First:** Never introduce backend servers, proxy workers, analytics trackers, user accounts, external JavaScript execution, or private API keys.
2. **Religious Text Integrity (Strict):**
   - Never fabricate or manually alter Quranic Arabic Uthmani script, diacritics, translations, Surah/Ayah references, Duas, or Hadith texts/grades.
   - Always fetch Quran text from verified APIs (AlQuran.cloud) or include exact reference-verified sources (for curated Duas).
   - Display Hadith grades strictly when provided by the API (`Kafela Hadith API`), never inventing missing grades.
3. **Manifest V3 Compliance:** Comply strictly with `script-src 'self'; object-src 'self';` CSP. Bundle fonts, icons, and scripts locally in the build.
4. **Accessible & Bilingual:** Every UI change must support both English (`en`) and Bengali (`bn`), preserve Arabic RTL (`lang="ar" dir="rtl"`), work in both Dark and Light themes, and respect keyboard focus & `prefers-reduced-motion`.

---

## Local Development Workflow

```bash
npm install
npm run dev
```

Before opening a pull request, all quality gates must pass without warnings:

```bash
npm run format:check
npm run typecheck
npm run lint
npm test
npm run build
```

When modifying API adapters, extension manifest, storage/IndexedDB persistence, or UI layout, also run the Playwright extension verification scripts after `npm run build`:

```bash
node tests/e2e/verify-bundle-audit.mjs
node tests/e2e/verify-cors.mjs
node tests/e2e/verify-extension.mjs
node tests/e2e/verify-persistence.mjs
```

---

## Pull Request Checklist

- [ ] Code uses strict TypeScript (`no any` workarounds unless justified and typed).
- [ ] All user-facing strings exist in both English and Bengali in `src/i18n/translations.ts`.
- [ ] Safe URL validation is preserved for Quick Links (`http://` and `https://` only).
- [ ] New or changed behavior includes focused Vitest coverage under `tests/`.
- [ ] Prettier, ESLint (`--max-warnings 0`), TypeScript, Vitest, and Vite production build all pass cleanly.
