# Specification: `field-notes` Editorial Template & Native Pipeline Primitives

- **Date:** 2026-12-17
- **Status:** Active
- **Classification:** Level 2 (Standard feature on reversible branch; builds on ADR-0001 with backward-compatible schema additions, minimal pipeline upgrades, and a new `templates/field-notes/` package)
- **Related ADR:** [ADR-0001: Separate Templates from Palettes](../decisions/0001-separate-templates-from-palettes.md)
- **Related Spec:** [2026-12-16-template-system-neo-tactile.md](2026-12-16-template-system-neo-tactile.md)

## 1. Problem & Goal

`slide-generator` already decouples structural templates (`templates/<id>/`) from color palettes (`palette_preset` and `palette`) per ADR-0001, shipping two templates: `clean-minimal` (flat hairline cards, dark cover/closing) and `neo-tactile` (dot-grid canvas, thick borders, hard offset shadows, pill chrome, segmented progress pills, dark cover/dividers/interstitials/closing).

Neither template captures an open, card-free **editorial fieldbook / research handbook** layout grammar. In addition, four visual primitives required by the attached 9-slide reference deck (*User Research — First-time booking interviews*) are either dropped or broken during DOM extraction and cross-palette rendering today:

1. **Tilted labels and stamps (`transform: rotate(-3deg)`):** `extract-dom.ts` reads the axis-aligned bounding box and discards rotation, flattening tilted tags into straight, oversized rectangles.
2. **Inline word highlight (`<mark>`):** Highlighting one word inside a heading currently splits the heading into separate text boxes and a standalone rectangle, breaking natural text reflow during editing.
3. **Monochrome / filtered photography (`filter: grayscale(100%)`):** `extract-dom.ts` passes raw `<img>` URLs straight to `ImageNode.src`, dropping CSS filters so exported PPTX and Google Slides render full-color photos.
4. **High-luminance accent contrast on palette swap:** Acid-lime (`#D8FF3E`) requires dark ink text on top of it, whereas dark accents such as `broadside` (`#1A1A18`) and `swiss-modern` (`#111111`) require light text on top of them and cannot be used directly as label text on `dark_ground`.

This change:
1. Documents the complete style, component, and presentation analysis of the 9-slide reference deck.
2. Adds four minimal, backward-compatible pipeline primitives (native editable `rotation_deg`, native inline `TextRun.background_color` for `<mark>`, isolated rasterization of CSS-filtered `<img>`, and WCAG-derived `--sg-on-accent` / `--sg-accent-on-dark` tokens).
3. Extends `TemplateManifestSchema` backward-compatibly with `header_style: "bare_title"` and `decorative_motif: "highlighter_tape"`.
4. Ships the third structural template package `templates/field-notes/` (*Editorial Field Notes*) with 1 signature palette preset (`acid-lime`, *Paper & Acid Lime*), 15 components, and 13 layouts covering all 9 reference compositions plus 4 matching editorial companion layouts (divider, 3-column ruled grid, editorial big stats, and ruled native bar chart).
5. Ships an offline 11-slide showcase fixture (`fixtures/field_notes_plan.json` and `fixtures/field_notes_showcase.html`), README preview gallery PNGs, and updated docs and tests.

## 2. Reference Deck Analysis (9 Slides — *User Research*)

All hex values and type sizes below are visually sampled from the 9 attached slide renders (not parsed from a source `.pptx` binary). No third-party copy, logos, or `OfficeDex` attribution are copied into the shipped template or fixtures.

### 2.1 Visual Identity & Surface Grammar
- **Aesthetic archetype:** Editorial Field Notes / Research Zine — stark, card-free typography on warm matte paper, sharp `0px` highlighter-marker blocks, playful `-3deg` tilted label-maker tape stamps, crisp open-bottom hairline rules, and full-bleed high-contrast monochrome photography.
- **Zero-card structural grammar (`card_style: "borderless_rule"`):** No rounded containers, no 4-sided card boxes, no drop shadows, and no decorative shapes or pills. Hierarchy comes solely from scale contrast, negative space (40%+ minimum), horizontal hairline rules, and selective highlighter placement.
- **Zero-chrome restraint (`header_style: "bare_title"`, `footer_style: "none"`):** No top eyebrow labels, no progress bar, no slide numbers, and no repeating logo. Only the closing slide (Slide 9) carries a quiet optional bottom-left credit line (`brand_slot: "bottom_left"`).
- **Inverted, restrained dark polarity (`dark_roles: ["interstitial"]`):**
  - 7 of 9 slides use solid warm paper (`~#F5F4EE`, zero dot grid).
  - Slide 1 (cover) is a full-bleed bright-center monochrome photograph (no dark wash).
  - Only **Slide 6** (interstitial / pause question) switches to solid matte olive-charcoal (`~#1A1E19`), turning dark ground into a single dramatic breath rather than a structural bookend.
  - Slide 9 (closing) returns to warm paper paired with a top full-bleed horizontal monochrome photo strip.
- **Color architecture (sampled from reference; independently swappable via `--sg-*`):**
  - `ground`: `#F5F4EE` (warm matte notebook paper)
  - `surface`: `#FFFFFF` (clean neutral surface for cross-template card reuse)
  - `dark_ground`: `#1A1E19` (deep matte olive-charcoal, Slide 6)
  - `primary`: `#2D332B` (dark charcoal-olive secondary tone, distinct from `dark_ground`)
  - `accent`: `#D8FF3E` (electric acid-lime highlighter; visually sampled `~#D6FF3E`–`#DCFF42`)
  - `text_primary`: `#141714` (near-black charcoal ink)
  - `text_muted`: `#52564F` (warm slate-olive muted ink)
  - Extended: `ink: #141714`, `dark_surface: #282E26`, `dark_text: #F6F6F2`, `dark_muted: #C2C6BC`, `border_subtle: #9E9D95` (refined warm-gray hairline rule for Slides 2, 4, 8), `semantic_warn: #7C6500` on `semantic_warn_bg: #FEF9C3` (for accessible warning pills if `acid-lime` is swapped onto sibling templates).
- **Two-voice typography (English + Vietnamese safe, 100% bundled offline):**
  - **Voice 1 — Swiss neo-grotesque (`Inter`, bundled in `assets/fonts/inter/`):** Tight, bold headlines (`52–104px`, `font-weight: 700`), crisp regular body copy (`20–28px`), and quiet regular two-digit indices (`01`–`04`, `20–22px`).
  - **Voice 2 — Chunky wide geometric stamp (`Be Vietnam Pro` Black `900`, bundled in `assets/fonts/bevietnampro/`):** Used exclusively for tilted `-3deg` subtitles, tape labels, kickers, and the closing stamp CTA, creating clear tactile separation between the narrator voice and the margin-note/field-sticker voice.
  - **Optional mono (`JetBrains Mono`):** For numeric codes or tabular alignment when needed.
- **Corner & rule geometry:**
  - `radius`: `{ card_px: 0, badge_px: 0, pill_px: 0 }` — razor-sharp square edges everywhere.
  - List dividers: `1px solid var(--sg-border-subtle)` on **top** of each row only (open bottom edge after the final row — Slides 2, 4, 8).
  - Column comparison rules: `2px solid var(--sg-ink)` spanning only each column's width with a wide center gap (Slide 5).
- **Photography treatment:** High-contrast black-and-white (`filter: grayscale(100%) contrast(1.06)`), always **full-bleed edge-to-edge** (100% cover, 45% vertical left split, 45% vertical right split, or 42% horizontal top strip), never boxed inside cards or rounded frames.

### 2.2 Slide-by-Slide Reference Mapping
| # | Reference Slide | Role | Composition & Signature Elements | Mapped `field-notes` Layout |
|---|---|---|---|---|
| 1 | *User Research* | `cover` | Full-bleed B&W photo with bright center negative space; giant 2-line bare title (`Research` highlighted in lime); tilted plain subtitle below. | `photo_hero_cover` |
| 2 | *Interview plan* | `content` | Bare top-left title; asymmetric 35/65 split: left tilted highlighted tape tag + plain note; right `01`–`04` top-ruled rows (open bottom). | `asymmetric_agenda` |
| 3 | *Is it confirmed?* | `content` | Edge-to-edge split: left 45% B&W photo; right 55% paper with inline-highlighted title, lead paragraph, tilted plain sub-heading, follow-up paragraph. | `split_photo_left` |
| 4 | *The interview guide* | `content` | Bare title; 3 full-width top-ruled rows: left 28% tilted highlighted tape tags (`Recall`, `Walkthrough`, `Follow-up`), right 72% bold line + regular follow-up. | `tagged_ruled_list` |
| 5 | *How wording shapes an interview* | `content` | Bare title; 2 unboxed columns: left tilted plain label vs. right tilted highlighted label, large quoted phrase, dark column rule, bold type label, 2-line rationale. | `two_col_contrast` |
| 6 | *What did you think would happen next?* | `interstitial` | Only dark slide (`#1A1E19`): top-left tilted acid-lime text kicker (no box), huge 2-line off-white question, bottom-left quiet follow-up line. | `dark_statement` |
| 7 | *Interview notes* | `content` | Mirror edge-to-edge split: left 55% paper with bare title + 3 stacked unboxed note groups (tilted highlighted tag + 2-line copy); right 45% B&W photo. | `split_photo_right` |
| 8 | *What did we observe?* | `content` | Inline-highlighted title + tilted plain subtitle; 3 full-width top-ruled rows: left 28% straight bold label (no tilt, no highlight), right 72% plain statement. | `ruled_key_value` |
| 9 | *Run a pilot interview* | `closing` | Top 42% full-bleed B&W photo strip; bottom 58% paper with inline-highlighted headline, left prompt + right tilted plain stamp CTA, tiny bottom-left credit slot. | `banner_photo_closing` |

### 2.3 Component Catalog
1. **Inline highlighter (`fn-mark`):** `<mark>` accent-filled inline highlight inside headings (compiles to a single editable text box via `TextRun.background_color`).
2. **Tilted tape tag (`fn-tag`):** `-3deg` rotated `inline-block` sharp rectangle with accent fill, `--sg-on-accent` text, and chunky black stamp typography.
3. **Tilted plain label (`fn-tag--plain`):** `-3deg` rotated chunky stamp label with transparent background for un-highlighted contrast headers, subtitles, and sub-headings.
4. **Tilted dark-ground kicker (`fn-tag--dark`):** `-3deg` rotated chunky stamp text colored with `--sg-accent-on-dark` directly on `dark_ground`.
5. **Offset stamp CTA (`fn-stamp`):** Larger `-4deg` rotated plain chunky action cue (closing slide).
6. **Bare editorial title (`fn-title`):** Large, tight-tracked left-aligned headline with no eyebrow above it (`.fn-title--xl` for cover, `.fn-title--lg` for dark interstitial).
7. **Monochrome full-bleed photo (`fn-photo`):** `object-fit: cover` edge-to-edge image with `filter: grayscale(100%) contrast(1.06)` (automatically rasterized in isolation during extraction).
8. **Open-bottom ruled row (`fn-row`):** Full-width or column-width flex row with `1px` top hairline rule and no bottom rule after the final item.
9. **Numbered index row (`fn-index-num` + `fn-index-label`):** Two-column ruled agenda row pairing a quiet regular numeral (`01`–`05`) with a bold heading.
10. **Strong column rule (`fn-rule-strong`):** `2px` dark horizontal divider separating quote/metric from explanation within a single unboxed column.
11. **Editorial pull quote (`fn-quote`):** Large bold quoted example without quotation-box framing or border.
12. **Unboxed note group (`fn-note-group`):** Stacked tilted tape tag paired directly with 1–2 lines of plain body text separated purely by whitespace.
13. **Editorial metric (`fn-stat-value`):** Oversized crisp numeral anchored above a strong column rule.
14. **Ruled native bar (`fn-bar-fill`):** Sharp `0px` Flexbox bar compiled to an editable native rectangle (`--sg-ink` or `--sg-accent`).
15. **Quiet closing credit (`fn-credit`):** Optional small bottom-left attribution or brand label reserved for the closing slide.

### 2.4 Presentation & Storytelling Cadence
- **Conversational field-manual voice:** Direct, practical, imperative and question-led phrasing (*Ask before taking notes*, *Try this instead*, *Read it aloud.*). Short sentences, zero corporate jargon.
- **Extreme word restraint & breathing room:** 20–42 words per content slide, 2–7 words per title, 40%+ open whitespace. Bullet dots are completely absent; whitespace and hairline rules replace bullet lists.
- **Selective highlighter discipline:** Highlight at most 1–2 words per heading, or the 1 recommended column in a comparison (Slide 5), or the row-tag column when labels represent steps/categories (Slides 4, 7). Keep descriptive key-value labels straight and un-highlighted (Slide 8) so the accent never loses emphasis.
- **Spatial alternation (photo-free vs. photo-bleed):** Photos alternate edge positions and never repeat the same crop back-to-back (Slide 1 full-bleed -> Slide 3 left 45% -> Slide 7 right 45% -> Slide 9 top 42%).
- **Single-breath dark pacing:** Place one `dark_statement` slide near the midpoint to pause and spotlight the deck's single sharpest question or thesis; avoid repeating dark slides consecutively.

## 3. Recorded Assumptions

Because `pauseOnAmbiguity` is `false` (default):
1. **Reversible feature branch:** Work proceeds on `feat/template-field-notes` branched from `main` (`a736e2b`).
2. **One signature palette preset:** Following commit `a736e2b` (which pruned curated palette presets to 6), `field-notes` ships 1 signature preset (`acid-lime`, *Paper & Acid Lime*), bringing total curated presets to 7. All 6 existing presets remain usable on `field-notes` and `acid-lime` remains usable on sibling templates.
3. **English-only repository artifacts:** Per `scripts/__tests__/pipeline.test.ts`, all runtime skill files, docs, schemas, templates, fixtures, and scripts remain strictly English (zero Vietnamese diacritics). `field-notes` fully supports Vietnamese and English user-generated decks via bundled `Inter` and `Be Vietnam Pro`.
4. **No third-party branding:** `OfficeDex` copy and attribution are excluded; `fn-credit` serves as an optional generic closing credit/brand slot.
5. **Existing templates untouched visually:** `clean-minimal` and `neo-tactile` stylesheets are not modified to avoid altering their visual contrast or layout contracts. Only the embedded generated CSS block in `fixtures/neo_tactile_showcase.html` is updated to include the two newly emitted `:root` variables (`--sg-on-accent` and `--sg-accent-on-dark`) so the CSS parity test remains exact.
6. **Cross-template layout comparison:** Adding `field-notes` alongside `clean-minimal` and `neo-tactile` demonstrates three distinct structural grammars under ADR-0001; users switch layout style via `design_system.template` and colors via `design_system.palette_preset` / `palette`.

## 4. Scope

### In Scope
- `scripts/lib/colors.ts`: Add pure WCAG 2.1 helpers `relativeLuminance(hex)`, `contrastRatio(hexA, hexB)`, and `pickContrastColor(bgHex, darkHex, lightHex)`.
- `scripts/lib/geometry.ts`: Add pure `normalizeRotationDeg(deg)` (normalizing into `(-180, 180]`) and `computeBufferedTextRect(x, y, w, h, align, rotationDeg)` so PPTX and Google Slides share one exact anchor-preserving `+4%` text width buffer formula for rotated and unrotated text boxes.
- `scripts/lib/schemas.ts` & `schemas/{layout-ir,template}.schema.json`:
  - Add optional `background_color: z.string().optional()` to `TextRunSchema`.
  - Add optional `rotation_deg: z.number().finite().min(-180).max(180).optional()` to `ShapeNodeSchema` and `TextNodeSchema`.
  - Extend `ChromeConfigSchema.header_style` with `"bare_title"` and `ChromeConfigSchema.decorative_motif` with `"highlighter_tape"`.
- `scripts/lib/templates.ts`: Add derived `on_accent` and `accent_on_dark` (`>= 4.5:1` against `dark_ground`, preferring `accent`, then `primary`, then `dark_text`) to `ResolvedPalette` and emit `--sg-on-accent` and `--sg-accent-on-dark` in `renderTemplateCss()`.
- `scripts/extract-dom.ts`:
  - Collapse inline, borderless, shadowless, square (`border-radius < 2px`) `<mark>` elements into parent `TextNode.runs[]` with `background_color` (leaving `<span class="highlight">` split-badge extraction untouched).
  - Track cumulative 2D linear `DOMMatrix` transforms from `.slide-container` down to descendants, rejecting 3D transforms (`!is2D`), reflections/singular matrices (`det <= 0`), skew (`|dot| > 0.05`), and non-unit scales (`|s - 1| > 0.01`) in favor of unrotated bounds; for pure rotations with `|deg| > ROTATION_EPSILON_DEG`, emit unrotated `(x, y, w, h)` anchored on the affine-invariant `getBoundingClientRect()` center (using `offsetWidth`/`offsetHeight` for `HTMLElement`s and inverse-AABB for bare text `Range`s where `|cos(2θ)| > 0.1`), rotate padding-inset text offsets and partial-border edge bars around `(cx, cy)`, and attach rounded, normalized `rotation_deg` in `(-180, 180]` (also forwarded to hard box-shadow shapes).
  - Automatically include visible, non-empty, finished & decoded (`el.complete && el.naturalWidth > 0`) `<img>` elements with computed `filter !== "none"` in isolated raster capture so monochrome/contrast toning and `object-fit: cover` framing export faithfully to both PPTX and Google Slides (timed-out or broken images fall through with their original `src`); emit any hard box-shadow on rasterized `<img>` before its image node.
- `scripts/compile-pptx.ts`: Pass `rotate: el.rotation_deg` on rotated shapes and text boxes, use `computeBufferedTextRect` for text box placement, and pass `highlight: cleanHex(run.background_color)` on inline text runs.
- `scripts/compile-gslides.ts`: Extend `makeElementProperties` to emit a centered 2D affine rotation matrix (`scaleX`, `shearX`, `shearY`, `scaleY`, `translateX`, `translateY`) when `rotation_deg` is non-zero, use `computeBufferedTextRect` for text boxes, and emit `TextStyle.backgroundColor` in `FIXED_RANGE` `updateTextStyle` when `run.background_color` is set.
- `templates/field-notes/{template.json,style.css,GUIDE.md}`: Complete template package (1 palette preset `acid-lime`, 15 components, 13 layouts, token-driven `fn-*` CSS, comprehensive guide and copy-ready HTML recipes).
- `fixtures/field_notes_plan.json` & `fixtures/field_notes_showcase.html`: Self-contained offline 11-slide showcase deck on a generic product discovery topic exercising all 9 reference compositions plus `big_stat_editorial` and `ruled_bar_chart`, with 4 embedded original resized color JPEG-in-`<img>` data URIs converted to monochrome via `filter: grayscale(100%) contrast(1.06)`.
- `fixtures/neo_tactile_showcase.html`: Refresh embedded generated template CSS block with `--sg-on-accent` and `--sg-accent-on-dark`.
- `assets/templates/field-notes-{1..6}.png`: 6 curated preview screenshots rendered from `fixtures/field_notes_showcase.html` for the README gallery.
- Docs & mirror: Update `templates/README.md`, `references/design-system.md`, `references/html-css-rules.md`, `references/schemas.md`, `SKILL.md`, `README.md`, and run `npx tsx scripts/install-skill.ts --no-fonts` to sync `.agents/skills/slide-generator/`.
- `scripts/__tests__/pipeline.test.ts`: Add behavioral tests for WCAG contrast helpers, `on_accent`/`accent_on_dark` across all 7 presets, `computeBufferedTextRect`, `normalizeRotationDeg`, rotated shape/text extraction + OOXML `rot` + Google Slides centered affine transform, `<mark>` inline highlight extraction + OOXML `<a:highlight>` + Google Slides `FIXED_RANGE` `backgroundColor` (while keeping `<span class="highlight">` split intact), filtered `<img>` isolated rasterization to monochrome PNG (verifying `R === G === B` within tolerance and empty-`src` skip), `field-notes` registry/validation, and `field_notes_showcase.html` end-to-end pipeline + embedded CSS parity.

### Out of Scope
- Copying third-party text, photos, fonts, or `OfficeDex` attribution.
- Rotating `ImageNode` or `TableNode` elements (no layout uses rotated photos or tables).
- Changing `clean-minimal` or `neo-tactile` visual styling or existing palette hex values.
- Live Google Slides API integration calls (verified via existing injected mock `slidesApi`/`driveApi` pattern).
- Automatic `plan.json` -> `deck.html` generation.

## 5. Acceptance Criteria

1. `npm run typecheck` exits `0`.
2. `npm test` passes all existing and new tests (including zero-Vietnamese audit over `templates/**` and `fixtures/**`, WCAG contrast derivation across all 7 curated presets, `<mark>` inline highlight vs. `<span class="highlight">` split, rotated shape/text geometry + OOXML `rot` + Google Slides affine transform invariance, filtered `<img>` monochrome rasterization, `field-notes` registry validation, and `field_notes_showcase.html` embedded CSS parity + full pipeline).
3. `npx tsx scripts/templates.ts list`, `validate --plan fixtures/field_notes_plan.json`, `css --template field-notes --palette broadside`, and `css --template field-notes --palette strategic-indigo` all exit `0`.
4. Full pipeline (`qa-screenshot` -> `extract-dom` -> `compile-pptx`) succeeds on `fixtures/field_notes_showcase.html` with `overflow_slides: []`, monochrome rasterized photos, single-box `<mark>` highlights, rotated tags, and a valid `.pptx`.
5. Visual inspection of Playwright 2x QA PNGs and LibreOffice-rendered `.pptx` PNGs confirms layout fidelity, crisp rotation alignment, clean inline highlight rendering, monochrome photos, and zero clipping/overlap; a `broadside` palette-swap QA render confirms readable `--sg-on-accent` and `--sg-accent-on-dark` contrast without markup edits.
6. `npx tsx scripts/install-skill.ts --no-fonts` syncs cleanly into `.agents/skills/slide-generator/` with zero drift on `diff -rq`.
7. `sync-docs` and read-only `code-review` pass with zero Critical or Important findings.
