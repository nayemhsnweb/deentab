# 02 — Design Specification

## 1. Art direction

Premium, modern, calm and functional. Use a refined Islamic visual identity without making the interface ornamental or crowded.

Keywords:
- premium
- minimal
- calm
- spacious
- glass surfaces
- subtle Islamic geometry
- high readability
- purposeful motion

Avoid:
- excessive gold borders
- too many glowing effects
- multiple competing background images
- oversized decorative Arabic calligraphy behind content
- dense widget grids
- heavy animations
- visual imitation of another extension

## 2. Suggested palette

Dark theme:
- Page background: `#071713`
- Secondary background: `#0B211B`
- Surface: `rgba(18, 43, 35, 0.72)`
- Surface border: `rgba(220, 242, 231, 0.10)`
- Primary: `#10B981`
- Primary hover: `#059669`
- Soft gold accent: `#D6B879`
- Main text: `#F4F7F4`
- Muted text: `#A7B7AE`
- Error: `#F87171`

Light theme:
- Page background: `#F4F7F4`
- Surface: `rgba(255,255,255,0.82)`
- Surface border: `rgba(20,50,38,0.10)`
- Primary: `#087F5B`
- Main text: `#13231C`
- Muted text: `#66756D`

Gold is an accent, not a dominant color. Emerald should carry the identity.

## 3. Typography

- UI Latin: Inter or system sans-serif.
- Bengali: Noto Sans Bengali.
- Arabic Quran: a legible Quran-compatible Arabic font such as Amiri or another properly licensed font.
- Arabic must render with shaping and diacritics intact.
- Do not use a decorative display font for small Quran text.

Fonts should be bundled locally when license permits. If loaded from an external font service, document the network request and privacy impact; local bundled fonts are preferred.

## 4. Layout

Desktop target:
- Full viewport height.
- Content max-width around 1120–1240 px.
- Header height around 64 px.
- Main content centered with generous spacing.
- Hero clock centered or slightly above center.
- Prayer strip horizontal.
- Ayah card is the main content card.
- Dua and quick links occupy a secondary row.
- SupportKori entry anchored bottom-right, with enough safe spacing from browser viewport edges.

Suggested structure:

```text
┌──────────────────────────────────────────────────────────┐
│ DeenTab                         Date   EN/বাংলা   Settings│
│                                                          │
│                         08:42                            │
│                   Sunday, 29 November                    │
│                                                          │
│  FAJR       DHUHR       ASR       MAGHRIB       ISHA      │
│  05:02      11:48       15:10      17:03        18:20     │
│               Next prayer: Asr · 02:14:32                │
│                                                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │                    DAILY AYAH                      │  │
│  │                                                    │  │
│  │             Arabic Quran text                      │  │
│  │             Bengali translation                    │  │
│  │             English translation                    │  │
│  │             Surah · Ayah · Source                   │  │
│  └────────────────────────────────────────────────────┘  │
│                                                          │
│  ┌──────────────────────┐  ┌──────────────────────────┐  │
│  │ Daily Dua             │  │ Quick Links              │  │
│  └──────────────────────┘  └──────────────────────────┘  │
│                                               [Support]  │
└──────────────────────────────────────────────────────────┘
```

## 5. Component behavior

### Header
- Logo/wordmark.
- Current date.
- Language toggle.
- Settings icon/button.
- No large navigation bar.

### Clock
- Large but not excessively oversized.
- 12/24-hour setting.
- Seconds hidden by default to reduce visual noise.
- Greeting is optional and understated.

### Prayer strip
- Five evenly spaced items.
- Highlight only the next prayer.
- Show countdown in one clear place.
- Do not use five different accent colors.

### Daily Ayah
- Main card, comfortable line length.
- Arabic text centered and right-to-left.
- Translation labels clearly identify Bengali and English.
- Reference visible without opening a menu.
- Copy/share actions are secondary and unobtrusive.
- Avoid decorative effects behind Arabic text.

### Secondary cards
- Dua card and Quick Links.
- Hadith can be a later optional card.
- No more than two secondary cards in the default home layout.

### Settings
Sections:
1. Appearance: theme, background, reduced motion.
2. Language: English/Bengali.
3. Prayer: location, calculation method, madhhab/asr method, time adjustment.
4. Quran: translation edition, reciter.
5. Dashboard: show/hide optional cards.
6. Privacy: location permission status, clear cached data, export settings.

## 6. Responsive behavior

- Desktop wide: full layout.
- Laptop: reduce horizontal gaps and card padding.
- Narrow window: stack secondary cards, allow prayer strip to wrap or horizontally scroll.
- Never truncate prayer names or Quran references.
- SupportKori floating control must not cover content or keyboard focus targets.

## 7. Motion

- Subtle fade/slide for card changes.
- No continuous animated backgrounds.
- Respect `prefers-reduced-motion`.
- Countdown updates should not cause layout shifts.

## 8. Accessibility

- Semantic headings and buttons.
- Keyboard navigation.
- Visible focus ring.
- Sufficient contrast.
- Accessible labels for icon-only controls.
- Arabic region uses `lang="ar"` and `dir="rtl"`.
- Bengali region uses `lang="bn"`.
- Do not rely on color alone to indicate next prayer or errors.

## 9. Background imagery

Default should be a dark, low-contrast gradient or subtle geometric texture. Optional photographic backgrounds may be added later. Ensure text contrast remains strong and do not ship unlicensed photography.
