# Specification: `pastel-pop` Color-Blocked Studio Template

- **Date:** 2026-12-22
- **Status:** Active
- **Classification:** Level 2 (Standard feature on a reversible branch; extends ADR-0001 with backward-compatible manifest enum additions, cross-platform CSS line-ending normalization, and a new `templates/pastel-pop/` package)
- **Related ADR:** [ADR-0001: Separate Templates from Palettes](../decisions/0001-separate-templates-from-palettes.md)
- **Related Specs:** [2026-12-16-template-system-neo-tactile.md](2026-12-16-template-system-neo-tactile.md), [2026-12-17-template-field-notes.md](2026-12-17-template-field-notes.md), [2026-12-17-template-mission-brief.md](2026-12-17-template-mission-brief.md)

## 1. Problem & Goal

`slide-generator` decouples structural templates (`templates/<id>/`) from color palettes (`palette_preset` and `palette`) per ADR-0001. It currently ships four templates: `clean-minimal` (corporate flat `1px` hairline cards), `field-notes` (card-free warm paper with open-bottom rules and tilted tape tags), `mission-brief` (photo-free Swiss-technical borderless tonal blocks with dark top rail and radial gauges), and `neo-tactile` (dot-grid canvas, thick ink borders, hard offset shadows, and segmented progress pills).

None of the four captures a **warm-cream and multi-pastel color-blocked editorial playbook** style like the attached 15-slide reference deck (*Sales Growth Strategy Slides.pptx*, 12 presentation slides plus 3 template resource/credit slides). That style combines a warm vanilla-cream ground (`#FFFAF1`), deep espresso-brown ink (`#3C201F`), rotating full-bleed pastel canvas washes (blush pink, olive lime, ice cyan, sky blue, soft lavender, warm peach), sharp `0px`-corner cream panels framed in `1.5px` espresso borders, borderless `16px`-rounded pastel cards, thick `4px` pastel-ringed capsule pills, underlined uppercase section kickers, and rounded pill progress/star meters.

This change:
1. Documents the complete OOXML color, typography, component, and layout analysis of the 12 presentation slides in `Sales Growth Strategy Slides.pptx`.
2. Extends `TemplateManifestSchema` (`scripts/lib/schemas.ts`) and `schemas/template.schema.json` backward-compatibly with `card_style: "pastel_panel"`, `header_style: "underlined_kicker"`, and `decorative_motif: "pastel_pills"`.
3. Normalizes `\r\n` line endings in `loadTemplate()` (`scripts/lib/templates.ts`) and showcase CSS parity assertions (`scripts/__tests__/pipeline.test.ts`) so `npm test` runs deterministically across Windows (`core.autocrlf=true`), macOS, and Linux.
4. Ships the fifth structural template package `templates/pastel-pop/` (*Pastel Pop Studio*) with 1 signature palette preset (`pastel-confetti`, *Warm Cream & Pastel Pop*), 15 components, and 13 layouts covering all 12 reference presentation slides (11 distinct reference layouts; Slides 6 and 7 share `color_block_split_box` with different pastel washes) plus 2 cohesive companion layouts (`section_divider` and `dark_statement`).
5. Ships an offline 13-slide showcase fixture (`fixtures/pastel_pop_plan.json` and `fixtures/pastel_pop_showcase.html`), 6 README preview PNGs (`assets/templates/pastel-pop-{1..6}.png`), updated documentation, synced skill mirror, and behavioral tests.

## 2. Reference Deck Analysis (`Sales Growth Strategy Slides.pptx`)

All hex colors, stroke widths, font families, and layout structures below were extracted directly from the source `.pptx` OOXML (`ppt/slides/slide1..15.xml`, `ppt/media/image13.png`) and visual renders. Slides 13–15 are SlidesCarnival resource/credit slides and are excluded from the template grammar. No third-party copy, logos, or names (`Dream Travel & Tours`, `Sarina Gwan`, `SlidesCarnival`, `Pexels`, `Pixabay`, `Sketchify`) appear in shipped files.

### 2.1 Visual Identity & Surface Grammar
- **Aesthetic archetype:** Pastel Color-Blocked Playbook — warm, approachable, modern editorial presentation pairing a vanilla-cream base (`#FFFAF1`) and deep warm espresso ink (`#3C201F`) with full-bleed rotating pastel slide washes, crisp `1.5px` espresso-framed cream boxes, soft-rounded solid pastel cards, and thick `4px` pastel-outlined capsule pills.
- **Dual-container structural grammar (`card_style: "pastel_panel"`):**
  - On **full-bleed pastel slides** (Slides 6, 7, 8, 9, 10) and data frames (Slide 4), content sits inside sharp `0px`-corner cream (`--sg-ground`) boxes with crisp `1.5px` ink borders (`border_width_px: 1.5`, zero drop shadow, `radius.card_px: 0`). Strategy slides (Slides 6–7) use one full-width cream box split by a `1.5px` vertical ink center rule.
  - On **cream base slides** (Slide 5), parallel pillar cards invert the contrast into borderless `16px`-rounded solid pastel blocks (`tint_accent`, `semantic_ok_bg`, `semantic_warn_bg`) with dark ink copy.
  - For **navigation and contact chips** (Slides 2, 12), capsule pills (`radius.pill_px: 999`) use cream fills with thick `4px` rotating pastel outlines.
- **Underlined-kicker header chrome (`header_style: "underlined_kicker"`, `footer_style: "none"`):**
  - Section slides open with an uppercase bold kicker (`16px`) underlined directly beneath its text (`border-bottom: 2px solid var(--sg-ink)`), followed by a large light/regular-weight geometric title (`52–60px`, `font-weight: 400` or `500`, tight tracking `-0.02em`).
  - Data and table slides (Slides 4, 9) pair a large left-aligned title with a compact right-aligned bold 2-line subtitle.
  - No heavy footer bar; slides keep open bottom breathing room (an optional muted ink-underlined footer cue replaces the reference deck's raw blue browser-link `BACK TO AGENDA PAGE`).
- **Color architecture (exact OOXML hex values mapped to existing 25 `--sg-*` tokens; zero schema changes to `PaletteSchema`):**
  - `ground`: `#FFFAF1` (exact warm vanilla cream canvas & framed box fill)
  - `surface`: `#FFFFFF` (clean white surface for cross-template card reuse)
  - `dark_ground`: `#3C201F` (exact deep espresso brown for `ink`, `text_primary`, table headers, progress-track remainders, timeline dots, and `dark_statement` interstitials; `14.24:1` on `ground`)
  - `primary`: `#266DA8` (deepened companion sky blue for WCAG AA light-ground text and cross-template badges; `5.35:1` on `ground`, `5.55:1` against `dark_text`)
  - `accent`: `#75BBEE` (exact Slide 4 chart blue & Slide 9 sky-blue canvas wash; `7.12:1` against `on_accent: #3C201F` and `accent_on_dark: #75BBEE`)
  - `text_primary`: `#3C201F` (deep espresso ink; `14.24:1` on `ground`, `8.28–12.10:1` across all 5 pastel slide washes)
  - `text_muted`: `#6B4E4B` (warm muted cocoa for secondary captions and axes; `7.17:1` on `ground`)
  - Extended exact pastel washes (every single swatch from Slide 13 Resource Page preserved verbatim):
    - `ink`: `#3C201F`, `dark_surface`: `#522E2D`, `dark_text`: `#FFFAF1`, `dark_muted`: `#DFCFC8`, `border_subtle`: `#DFD5C8`
    - `tint_primary`: `#C6EFFD` (exact Ice Cyan — Slide 8 timeline wash, Slide 4 meter, pill ring; `12.10:1` vs ink)
    - `tint_accent`: `#F5C7E2` (exact Blush Pink — Slide 6 strategy wash, Slide 5 card 1, pill ring; `9.98:1` vs ink)
    - `tint_accent_strong`: `#ECBEFC` (exact Soft Lavender — Slide 3 right split, Slide 10 takeaways wash, Slide 12 contact pill rings; `9.40:1` vs ink)
    - `semantic_ok`: `#3C201F` on `semantic_ok_bg`: `#C7D157` (exact Olive Lime — Slide 7 strategy wash, Slide 5 card 2, Slide 12 left split, pill ring; `8.94:1` vs ink)
    - `semantic_warn`: `#3C201F` on `semantic_warn_bg`: `#FFB07A` (exact Warm Peach — Slide 11 quote wash, Slide 5 card 3, Slide 4 star icons, pill ring; `8.28:1` vs ink)
    - `semantic_danger`: `#B42A1E` on `semantic_danger_bg`: `#FDE2DF` (`5.20:1`)
  - Cross-palette safety: `.pp-wash--sky` uses `background-color: var(--sg-accent); color: var(--sg-on-accent)` so swapping dark-accent presets (`broadside`, `swiss-modern`) automatically flips the Slide 9 heading and subtitle to crisp light `on_accent` while keeping the cream table body readable at `>= 14:1`. All 5 tint washes (`tint_primary`, `tint_accent`, `tint_accent_strong`, `semantic_ok_bg`, `semantic_warn_bg`) maintain `>= 8.2:1` ink contrast across all 9 curated presets.
- **Typography (English + Vietnamese safe, 100% bundled offline):**
  - Source deck uses *Radnika Next* (open geometric sans, light/regular display titles) and *Neue Montreal* (crisp neo-grotesque bold body copy).
  - Mapped to bundled **`Be Vietnam Pro`** static TTFs (`400`/`500` for large display headings, `600`/`700`/`800` for bold cover titles, body copy, and kickers) paired with `JetBrains Mono` for optional code or tabular figures. Using discrete static TTFs prevents variable-font weight collapse across Chromium, PowerPoint, and LibreOffice.
- **Editorial framing & graphic motif (`decorative_motif: "pastel_pills"`):**
  - Framed `1.5px`-ink-bordered visual tiles (`pp-media-frame`) accept either verified photos (`<img>`) or offline token-colored `<svg data-rasterize="true">` geometric editorial illustrations (zero `<text>` inside `<svg>`).
  - Capsule progress meters (`pp-meter-track` + `pp-meter-fill`) use native rounded `<div>` shapes; 5-star ratings use a compact token-colored `<svg data-rasterize="true">` row.

### 2.2 Slide-by-Slide Reference Mapping
| # | Reference Slide | Role | Composition & Signature Elements | Mapped `pastel-pop` Layout |
|---|---|---|---|---|
| 1 | *Sales Growth Strategy Slides* | `cover` | Warm cream canvas; top-center 2×2 pastel emblem + brand label; giant centered bold stacked title + subtitle + presenter line; 4 corner `1.5px`-ink-framed editorial visual tiles framing center copy without overlap. | `collage_cover` |
| 2 | *Agenda* | `content` | Warm cream canvas; top-left underlined `AGENDA` kicker; staggered multi-row cloud of 5–6 oversized cream capsule pills with thick `4px` rotating pastel outlines. | `pill_cloud_agenda` |
| 3 | *Why growth matters now* | `content` | Full-bleed 52/48 split: left warm cream with underlined kicker, large regular-weight headline, and two bold lead paragraphs; right solid lavender wash framing a `1.5px`-ink-bordered visual. | `split_pastel_media` |
| 4 | *Business snapshot* | `content` | Warm cream canvas; left title + right bold subtitle; full-width `1.5px`-ink-bordered rectangular KPI box with 3 capsule progress meters (lime, ice, lavender on dark ink track) + 1 5-star peach gauge; bottom 35/65 narrative + horizontal Flexbox sky-blue bar chart. | `snapshot_meters_chart` |
| 5 | *Growth objectives* | `content` | Warm cream canvas; giant left title; 3 equal borderless `16px`-rounded solid pastel cards (blush, lime, peach) with bold 2-digit index (`01`–`03`), bold heading, and concise body copy. | `three_pastel_cards` |
| 6–7 | *Growth Strategy 1 & 2* | `content` | Full-bleed pastel wash (blush `.pp-wash--blush` or lime `.pp-wash--lime`); underlined kicker + large title; single full-width `0px`-corner cream box (`1.5px` ink border + `1.5px` center vertical divider) splitting 2 equal bulleted columns. | `color_block_split_box` |
| 8 | *Timeline* | `content` | Full-bleed ice-cyan wash; large left title; full-width `1.5px` ink connector track with 3 solid ink circular nodes (`28px`) anchored above 3 sharp `0px`-corner cream boxes (`1.5px` ink border) for phased deliverables. | `pastel_timeline` |
| 9 | *Risks and mitigation* | `content` | Full-bleed sky-blue wash (`--sg-accent` with `--sg-on-accent` header text); split header (left title + right bold intro); full-width bordered semantic `<table>` (`1.5px` ink grid, solid dark ink header with cream text, cream body rows, custom column widths). | `pastel_data_table` |
| 10 | *Key takeaways* | `content` | Full-bleed lavender wash; large left title; 3 equal sharp `0px`-corner cream boxes (`1.5px` ink border) with bold titles and 3-line summary statements. | `three_framed_boxes` |
| 11 | *Quote slide* | `interstitial` | Full-bleed warm-peach wash; giant centered regular-weight quotation + bold attribution, framed cleanly by 4 corner editorial visual tiles with guaranteed clearance from the central quote. | `pastel_quote_collage` |
| 12 | *Contact us* | `closing` | Full-bleed 48/52 split: left solid olive-lime panel framing a `1.5px`-ink-bordered visual; right warm cream canvas with giant closing title and 3 stacked bold labels above thick `4px` lavender-ringed capsule contact pills. | `split_pastel_closing` |

Companion layouts for longer multi-section decks:
- `section_divider` (`divider`): Full-bleed pastel wash (or optional dark espresso `.pp-slide--dark`), bold section numeral pill, large regular-weight headline, ink underline bar, and 1-line focus prompt.
- `dark_statement` (`interstitial`, `divider`): Solid `dark_ground` (`#3C201F`) breathing pause with thick `accent_on_dark` capsule tag, giant cream display statement, and bottom-left follow-up line (satisfies `dark_roles: ["interstitial"]`).

### 2.3 Component Catalog (15 Components)
1. **Underlined Kicker (`pp-kicker`):** Uppercase bold section label underlined with a crisp `2px` bottom rule.
2. **Display Title (`pp-title`):** Large light/regular geometric headline (`.pp-title--cover` bold stacked variant, `.pp-title--quote` centered quote variant).
3. **Pastel Wash Canvas (`pp-wash`):** Full-bleed slide tint modifiers (`.pp-wash--blush`, `.pp-wash--lime`, `.pp-wash--ice`, `.pp-wash--sky`, `.pp-wash--lavender`, `.pp-wash--peach`).
4. **Pastel Ring Pill (`pp-pill`):** Cream capsule (`999px` radius) framed by a thick `4px` pastel outline (agenda cloud items and contact chips).
5. **Framed Cream Box (`pp-frame-box`):** Sharp `0px`-corner cream surface bounded by a crisp `1.5px` ink border.
6. **Divided Split Box (`pp-split-box`):** Single full-width `1.5px`-bordered cream box split evenly by a `1.5px` vertical ink rule.
7. **Rounded Pastel Card (`pp-pastel-card`):** Borderless `16px`-rounded solid pastel card (blush, lime, or peach) with two-digit index and dark ink copy.
8. **Framed Media Tile (`pp-media-frame`):** Crisp `1.5px`-ink-bordered rectangular frame for photos or token-colored inline editorial SVGs.
9. **Capsule Progress Meter (`pp-meter`):** Rounded dark-ink track filled proportionally by a rounded pastel bar (`lime`, `ice`, or `lavender`).
10. **Star Rating Gauge (`pp-stars`):** Five-star token-colored inline `<svg data-rasterize="true">` rating indicator (peach filled stars + dark ink remainder).
11. **Horizontal Bar Chart (`pp-bar-chart`):** Native Flexbox horizontal bars (`--sg-accent`) with right-aligned category labels and clean percentage axis ticks.
12. **Timeline Track & Node (`pp-timeline-track`):** Full-width `1.5px` ink horizontal line punctuated by solid `28px` circular ink milestone nodes.
13. **Framed Data Table (`pp-table`):** Bordered semantic `<table>` with `1.5px` ink gridlines, dark espresso header row, custom `<colgroup>` column widths, and cream body rows.
14. **Editorial Quote Block (`pp-quote`):** Centered large regular-weight quotation paired with a bold attribution line.
15. **Quiet Footer Cue (`pp-footer-cue`):** Optional small uppercase muted bottom-left section label replacing raw browser hyperlinks.

### 2.4 Presentation & Storytelling Cadence
- **Warm, energetic, human-centered voice:** Conversational action headings (*Why growth matters now*, *Business snapshot*, *Growth objectives*) paired with bold, scannable prose and zero corporate stiffness.
- **Color-blocking rhythm:** Open on warm cream (Cover → Agenda → Split Intro → Snapshot → 3 Pastel Cards) before shifting into alternating full-bleed pastel washes (Blush → Lime → Ice Cyan → Sky Blue → Lavender → Peach) and closing cleanly on a Split Lime + Cream contact slide. Never repeat the same full-bleed pastel wash on two adjacent slides.
- **No consecutive duplicate layouts:** Even when a deck presents two consecutive strategies (Ref Slides 6 & 7), interleave with a companion layout (`section_divider`, `dark_statement`, or `three_pastel_cards`) or distinct layout type per `validatePlanAgainstTemplate`.

## 3. Recorded Assumptions

Because `pauseOnAmbiguity` is `false` (default):
1. **Reversible feature branch:** All edits land on `feat/template-pastel-pop` branched from `main` (`6a4dd0c`).
2. **One signature palette preset:** `pastel-pop` ships 1 preset (`pastel-confetti`, *Warm Cream & Pastel Pop*), bringing total curated cross-template presets from 8 to 9 and shipped structural templates from 4 to 5.
3. **Zero `PaletteSchema` / compiler changes needed:** All 6 authentic pastel colors from `Sales Growth Strategy Slides.pptx` map cleanly onto existing `--sg-*` tokens (`accent`, `tint_primary`, `tint_accent`, `tint_accent_strong`, `semantic_ok_bg`, `semantic_warn_bg`) while preserving full cross-template WCAG compliance; existing `extract-dom.ts`, `compile-pptx.ts`, and `compile-gslides.ts` already support every visual primitive required (1-side underline/divider borders, rounded capsule fills, bordered tables with `<colgroup>`, `1.5px` frames, and isolated token-colored SVGs).
4. **CRLF normalization in `loadTemplate()` and CSS parity tests:** Normalizing `\r\n` to `\n` fixes the Windows baseline test failure without changing Linux/macOS output.
5. **Offline showcase graphics:** `fixtures/pastel_pop_showcase.html` uses crisp token-colored inline `<svg data-rasterize="true">` editorial artwork inside `.pp-media-frame` tiles (zero `<text>` inside `<svg>`, zero external URLs) so CI tests and palette-swap renders work 100% offline. Real decks may place verified Unsplash `<img>` photos in the exact same `.pp-media-frame` slots.
6. **English-only repository artifacts & zero third-party branding:** All templates, fixtures, docs, and tests stay strictly English (zero Vietnamese diacritics). No copy or names from `Sales Growth Strategy Slides.pptx` leak into shipped files.

## 4. Scope

### In Scope
- `scripts/lib/schemas.ts` & `schemas/template.schema.json`:
  - Add `"pastel_panel"` to `SurfaceGrammarSchema.card_style`.
  - Add `"underlined_kicker"` to `ChromeConfigSchema.header_style`.
  - Add `"pastel_pills"` to `ChromeConfigSchema.decorative_motif`.
- `scripts/lib/templates.ts`:
  - Normalize `\r\n` to `\n` when reading `style.css` inside `loadTemplate()`.
- `templates/pastel-pop/{template.json,style.css,GUIDE.md}`:
  - Complete template package (1 palette preset `pastel-confetti`, 15 components, 13 layouts, zero hardcoded hex colors inside `.slide-container`).
- `fixtures/pastel_pop_plan.json` & `fixtures/pastel_pop_showcase.html`:
  - Self-contained offline 13-slide showcase (*SUNBEAM ROASTERS — 2027 Retail Growth Strategy*) exercising all 11 reference layouts + `dark_statement` (zero consecutive duplicate layouts, using local bundled `Be Vietnam Pro` static TTFs via `@font-face`), wrapped with generated CSS parity markers.
- `assets/templates/pastel-pop-{1..6}.png`:
  - 6 curated 2× Retina preview screenshots rendered from `fixtures/pastel_pop_showcase.html`.
- Documentation & skill mirror:
  - Update `templates/README.md`, `references/design-system.md`, `references/schemas.md`, `SKILL.md`, and `README.md` (5 templates, 9 presets, updated test badge count, Pastel Pop Studio gallery section).
  - Run `npx tsx scripts/install-skill.ts --no-fonts` to sync `.agents/skills/slide-generator/`.
- `scripts/__tests__/pipeline.test.ts`:
  - Normalize `\r\n` on embedded CSS parity comparisons across all showcase tests.
  - Extend template registry assertions for 5 distinct `card_style` values, 5 distinct `header_style` values, 9 curated presets (WCAG contrast checks on `on_accent`, `accent_on_dark`, `accent_on_light`, and all 5 pastel tint washes), zero-hardcoded-hex CSS check on `pastel-pop`, and cross-palette CSS checks (`strategic-indigo` and `broadside` on `pastel-pop`).
  - Add end-to-end test for `fixtures/pastel_pop_showcase.html` (plan validation, CSS parity, zero third-party leak check, QA zero overflow, extraction of pastel washes / pill meters / bordered table / native bars / SVG rasters, and PPTX OOXML compilation).

### Out of Scope
- Copying third-party text, photography, or branding (`Dream Travel & Tours`, `Sarina Gwan`, `SlidesCarnival`, `Pexels`, `Pixabay`, `Sketchify`) from `Sales Growth Strategy Slides.pptx`.
- Adding new keys to `PaletteSchema` or `LayoutIRSchema`.
- Interactive slide hyperlinks (`BACK TO AGENDA PAGE`) inside static PPTX/Google Slides exports.
- Live Google Slides API calls.

## 5. Acceptance Criteria

1. `npm run typecheck` exits `0`.
2. `npm test` passes all existing and new tests (`20/20` when bundled/system fonts are installed; `18/20` on Windows hosts lacking DirectWrite registration for `Montserrat`/`Be Vietnam Pro` used by pre-existing `neo-tactile` and `mission-brief` fixtures, with `pastel-pop` and all 18 other tests passing cleanly via bundled `@font-face`), including zero-Vietnamese audit over `templates/**`, `fixtures/**`, `references/**`, and `README.md`.
3. `npx tsx scripts/templates.ts list`, `inspect --template pastel-pop`, `validate --plan fixtures/pastel_pop_plan.json`, `css --template pastel-pop --palette strategic-indigo`, and `css --template pastel-pop --palette broadside` all exit `0`.
4. Full pipeline (`qa-screenshot` -> `extract-dom` -> `compile-pptx`) succeeds on `fixtures/pastel_pop_showcase.html` with `total_slides: 13`, `overflow_slides: []`, rotating pastel slide backgrounds, native pill meters and horizontal bar shapes, bordered semantic table with custom column widths, isolated token-colored SVG rasters, and a valid editable `.pptx`.
5. Visual inspection of all 13 Playwright 2× QA PNGs confirms visual faithfulness to the reference deck's color-blocking, pill clouds, framed cream boxes, rounded pastel cards, timeline, table, quote collage, and split closing with zero clipping or overlap; cross-palette QA renders (`strategic-indigo` and `broadside`) confirm clean automatic recoloring and readable contrast without HTML edits.
6. `npx tsx scripts/install-skill.ts --no-fonts` syncs cleanly into `.agents/skills/slide-generator/` with zero drift.
7. `sync-docs` and independent read-only `code-review` pass with zero Critical or Important findings.
