# Specification: `mission-brief` Technical-Ops Template & Native Table Fidelity

- **Date:** 2026-12-17
- **Status:** Active
- **Classification:** Level 2 (Standard feature on a reversible branch; builds on ADR-0001 with backward-compatible schema additions, minimal native table upgrades, and a new `templates/mission-brief/` package)
- **Related ADR:** [ADR-0001: Separate Templates from Palettes](../decisions/0001-separate-templates-from-palettes.md)
- **Related Specs:** [2026-12-16-template-system-neo-tactile.md](2026-12-16-template-system-neo-tactile.md), [2026-12-17-template-field-notes.md](2026-12-17-template-field-notes.md)

## 1. Problem & Goal

`slide-generator` decouples structural templates (`templates/<id>/`) from color palettes (`palette_preset` and `palette`) per ADR-0001. It currently ships three templates: `clean-minimal` (flat `1px` hairline cards, rounded corners, dark cover/closing), `field-notes` (card-free warm paper, open-bottom hairline rules, tilted tape tags, `<mark>` highlighter, monochrome photos, single dark interstitial), and `neo-tactile` (dot-grid canvas, thick ink borders, hard offset shadows, pill chrome, segmented progress pills, dark dividers/interstitials/closing).

None of the three covers a sharp, photo-free **Swiss-technical operational brief** grammar characterized by flat borderless `0px` tonal blocks, a full-width dark top rail, hairline-ruled metadata footers, and geometric radial-gauge instrumentation. In addition, the attached 9-slide reference deck (*DOCKSHIFT — 2027 Go-to-Market Plan*) relies on crisp **borderless zebra-striped tables with uneven column widths** (Slides 4 and 8). Today, `extract-dom.ts` drops table column widths, row heights, border visibility, font family, and cell padding, while `compile-pptx.ts` hardcodes equal column widths and a `0.5pt #CBD5E1` gray grid border on every `<table>`.

This change:
1. Documents the complete visual style, component, and presentation analysis of the 9-slide reference deck.
2. Adds minimal, backward-compatible `TableNode` / `TableCell` fields (`col_widths_px`, `row_heights_px`, `border_color`, `border_width_px`, `cell_padding_x_px`, `cell_padding_y_px`, and `font_family`) across schemas, `extract-dom.ts`, `compile-pptx.ts`, and `compile-gslides.ts` so semantic `<table>` elements export as natively editable borderless or bordered tables with faithful column proportions.
3. Extends `TemplateManifestSchema` backward-compatibly with `card_style: "tonal_block"` and `decorative_motif: "radial_gauge"` (reusing existing `header_style: "editorial_bar"` and `footer_style: "minimal_counter"`).
4. Ships the fourth structural template package `templates/mission-brief/` (*Mission Brief*) with 1 signature palette preset (`midnight-signal`, *Midnight & Signal Orange*), 15 components, and 13 layouts covering all 9 reference slides (8 distinct layouts; Slides 4 and 8 share `zebra_table`) plus 5 cohesive companion layouts.
5. Ships an offline 12-slide showcase fixture (`fixtures/mission_brief_plan.json` and `fixtures/mission_brief_showcase.html`), 6 README preview PNGs, updated docs, synced skill mirror, and behavioral tests.

## 2. Reference Deck Analysis (9 Slides — Go-to-Market Plan)

All hex values and proportions below are visually calibrated from the 9 attached slide renders (no source `.pptx` binary was supplied). No third-party copy, logos, brand names (`Dockshift`), or `OfficeDex` attribution are copied into the shipped template or fixtures.

### 2.1 Visual Identity & Surface Grammar
- **Aesthetic archetype:** Technical Operational Brief / Launch Control — flat, borderless, shadowless Swiss-industrial precision with zero photography, sharp `0px` corners, high-contrast midnight-navy vs. cool ice-blue tonal blocking, and surgical vermilion-orange signal accents paired with radial dial/radar vector graphics.
- **Tonal-block structural grammar (`card_style: "tonal_block"`):** Zero 4-sided card borders (`border_width_px: 0`), zero drop shadows, zero rounded rectangles (`radius: { card_px: 0, badge_px: 0, pill_px: 0 }`), and zero pill badges. Spatial grouping relies solely on flat solid fills (`dark_ground` anchor blocks and `tint_primary` cool pale blocks), crisp gutters, and thin rectangular accent signal bars (`8px` thick).
- **Top-rail + minimal-counter chrome (`header_style: "editorial_bar"`, `footer_style: "minimal_counter"`):**
  - Every light content slide (Slides 2–8) opens with a full-width `14px` edge-to-edge solid `dark_ground` top rail, followed by a bold bare left-aligned title with no eyebrow pill above it.
  - Every light content slide closes with a `1px` top hairline rule spanning the content width, an uppercase bold muted slash-separated metadata breadcrumb (`BRAND  /  TOPIC  /  YEAR`) on the left (`brand_slot: "bottom_left"`), and a bare bold slide number on the right.
- **Bookend dark polarity (`dark_roles: ["cover", "closing"]`):**
  - Slides 1 and 9 use solid `dark_ground` (`#0E1626`) with no top rail or light footer bar.
  - Slides 2–8 sit on solid cool off-white (`#F4F6FA`, zero dot grid).
- **Color architecture (calibrated for WCAG AA; independently swappable via `--sg-*`):**
  - `ground`: `#F4F6FA` (crisp cool off-white canvas)
  - `surface`: `#FFFFFF` (clean neutral surface for cross-template card reuse)
  - `dark_ground`: `#0E1626` (deep midnight navy for bookends, top rail, anchor blocks, table headers, and dark chart bars)
  - `primary`: `#1E3A63` (deep steel navy secondary tone; `10.55:1` on `ground`)
  - `accent`: `#E84B1C` (signal vermilion-orange; `4.70:1` against `#0E1626` for both `on_accent` and `accent_on_dark`, `3.56:1` against `#F4F6FA` for large KPI numerals and UI graphics)
  - `text_primary`: `#0E1626` (midnight navy ink; `14.65:1` on `tint_primary`)
  - `text_muted`: `#4A586E` (cool slate-navy for footers, axis labels, and dates; `6.66:1` on `ground`)
  - Extended: `ink: #0E1626`, `dark_surface: #1B263B`, `dark_text: #F8FAFC`, `dark_muted: #C5D0E0` (`11.60:1` on `dark_ground`), `tint_primary: #DFE8F6` (flat pale ice-blue tonal block and zebra-row tint), `border_subtle: #D6DFEC` (footer hairline and chart gridlines), `semantic_warn: #B4340E` on `semantic_warn_bg: #FDE7DF` (`5.14:1` for cross-template warning pills).
  - `resolvePalette()` emits 25 `--sg-*` tokens by adding one template-agnostic WCAG-derived light-surface signal token `--sg-accent-on-light` (`accent` or `primary` meeting `>= 2.0:1` on `ground` and `>= 1.5:1` from `ink`, falling back to visible `accent`/`primary` or `ink` rather than `dark_text`). Inside `.slide-container`, `style.css` sets `--mb-signal: var(--sg-accent-on-light)`, while `.mb-slide--dark` and `.mb-anchor` override `--mb-signal: var(--sg-accent-on-dark)`. This keeps inverted dark-accent presets (`broadside` `#E85D26`, `swiss-modern` `#FF3300`) distinct from dark `ink` blocks, promotes dark `primary` (`#2D332B`) on neon `acid-lime`, and preserves dark custom `accent` overrides (e.g., `#1D4ED8`) on light slides instead of falling back to `dark_text`.
- **Typography (English + Vietnamese safe, 100% bundled offline):**
  - Single wide, crisp geometric-humanist sans family **`Be Vietnam Pro`** (bundled static TTFs in `assets/fonts/bevietnampro/` from Thin to Black) for both headings (`700`/`800`, tight tracking `-0.02em`) and body (`400`/`500`, clean readability), paired with `JetBrains Mono` for optional code or tabular data. Using discrete static TTFs ensures reliable weight mapping in both Chromium and LibreOffice Impress.
- **Signature geometric instrumentation (`decorative_motif: "radial_gauge"`):**
  - Precision radial tick rings, concentric orbital arcs, 90-degree radar sweep wedges with crosshair reticles, progressive quarter-pie milestone dials (`25%`, `50%`, `75%`, `100%`), and bracketed `[✓]` readiness seals.
  - Authored as inline `<svg data-rasterize="true">` strictly contained within `.slide-container` (`1280x720`) so `viewBox` handles crisp edge-bleed cropping without triggering QA overflow.
  - All SVG fills and strokes reference `var(--sg-*)` / `var(--mb-signal)` CSS custom properties directly (using `var(--mb-signal)` for signal geometry and an opaque `<rect fill="var(--sg-ground)"/>` backing behind light-ground dials to prevent subpixel alpha fringing in LibreOffice), and contain zero `<text>` elements, so swapping a palette automatically recolors every instrument with no HTML edits.

### 2.2 Slide-by-Slide Reference Mapping
| # | Reference Slide | Role | Composition & Signature Elements | Mapped `mission-brief` Layout |
|---|---|---|---|---|
| 1 | *2027 Go-to-Market Plan* | `cover` | Solid dark ground; left horizontal signal bar + uppercase brand, giant 4-line stacked white title, muted bottom subtitle; right edge-bleed orbital arc SVG with tick ring, 3 milestone nodes, white pointer arrow, and target bullseye. | `orbital_cover` |
| 2 | *The first 90 days* | `content` | Top rail + bare title; 45/55 split: left tall solid dark anchor block (bold white thesis + supporting paragraph); right 3 stacked unboxed KPI callouts (2 dark, bottom-line KPI in accent). | `anchor_kpi_stack` |
| 3 | *Which warehouses qualify for a trial?* | `content` | Top rail + bare title; 54/46 split: left 3 stacked unboxed criteria blocks (bold subhead + 2-line body, zero bullets); right centered radial radar-sweep target dial SVG with tick ring and crosshair reticle. | `criteria_dial_split` |
| 4 | *What each buyer needs to see* | `content` | Top rail + bare title; full-width 4-column borderless zebra table (dark header, bold first column, alternating ground and pale-tint rows, generous row height). | `zebra_table` |
| 5 | *Workflow fit and setup time* | `content` | Top rail + bare title; 2×2 tonal positioning matrix with uppercase column axis labels, bold row axis labels, 3 pale-tint quadrants, and 1 featured dark quadrant topped by a full-width accent signal bar. | `positioning_matrix_2x2` |
| 6 | *12 weeks to launch* | `content` | Top rail + bare title + 1-line intro; 4 horizontal progressive quarter-dial gauges (25/50/75/100%) joined by a thick dark connector track; left-aligned milestone heading, muted bold date, and 2-line description below each dial. | `dial_timeline` |
| 7 | *How 250 leads could yield 10 contracts* | `content` | Top rail + bare title; 62/38 split: left uppercase kicker, centered square-swatch legend, flush-paired vertical Flexbox grouped bar chart with faint horizontal gridlines and numeric labels; right tall pale-tint KPI spotlight panel. | `grouped_bar_spotlight` |
| 8 | *Sales and partner checklist* | `content` | Top rail + bare title; same borderless zebra table grammar with uneven column widths (narrow `Owner` and `Status` columns, wide `Acceptance test` column, plain text status without pills). | `zebra_table` |
| 9 | *Ready to launch?* | `closing` | Solid dark ground; 56/44 split: left uppercase slash-separated kicker, giant 2-line title, 2 stacked HOLD/GO decision-gate rows with tall vertical accent signal bars, quiet bottom-left credit slot; right centered tick-ringed bracketed checkmark seal SVG. | `decision_gate_closing` |

### 2.3 Component Catalog (15 Components)
1. **Top Rail (`mb-top-rail`):** Full-width `14px` edge-to-edge solid `dark_ground` stripe pinned to the top of light content slides.
2. **Slide Title (`mb-title`):** Bold, tight-tracked left-aligned bare heading (`.mb-title--cover`, `.mb-title--closing`, `.mb-title--divider` variants).
3. **Section Kicker (`mb-kicker`):** Small uppercase bold muted label for chart subtitles, matrix column axes, and dark-slide metadata tags.
4. **Footer Bar (`mb-footer`):** Top-hairline footer pairing uppercase slash-separated metadata on the left with a bare bold slide counter on the right.
5. **Horizontal Signal Bar (`mb-signal-h`):** Sharp `0px` horizontal accent bar marking the cover brand slot, section dividers, or the top edge of a featured matrix quadrant.
6. **Vertical Signal Bar (`mb-signal-v`):** Tall sharp `0px` vertical accent bar marking HOLD/GO decision gates and two-column signal headers.
7. **Dark Anchor Block (`mb-anchor`):** Solid borderless `dark_ground` `0px`-radius container for primary thesis statements, objectives, or featured columns.
8. **Tonal Panel (`mb-panel`):** Solid borderless `tint_primary` `0px`-radius container for KPI spotlights, matrix quadrants, and summary blocks.
9. **KPI Callout (`mb-kpi`):** Unboxed oversized numeral (`ink` or `accent`) paired with a short label and optional caption.
10. **Criteria Block (`mb-criteria`):** Stacked unboxed bold subheading and concise body copy without bullets, borders, or rules.
11. **Zebra Table (`mb-table`):** Borderless semantic `<table>` with dark header row, bold first column, custom `<colgroup>` column widths, and alternating tinted rows.
12. **Matrix Cell (`mb-matrix-cell`):** Flat `0px`-radius 2×2 positioning quadrant (pale tonal default or dark featured variant with top accent stripe).
13. **Radial Dial Gauge (`mb-dial`):** Token-colored inline SVG instrument (orbital cover, radar sweep, progressive quarter-pie dial, or bracketed checkmark seal) with zero `<text>` nodes.
14. **Grouped Bar Chart (`mb-chart`):** Flush-paired sharp `0px` native Flexbox vertical columns over subtle horizontal gridlines with square-swatch legend and numeric labels.
15. **Decision Gate Row (`mb-gate`):** Horizontal closing row pairing a vertical signal bar, fixed-width uppercase gate label (`HOLD`/`GO`), and criteria copy.

### 2.4 Presentation & Storytelling Cadence
- **Crisp executive-operational voice:** Direct, concrete, metric-anchored statements and decision-oriented framing questions (*The first 90 days*, *Which regions qualify for pilot?*, *Ready to launch?*). Zero fluff or buzzwords.
- **No bullet dots, no pills:** Separate parallel ideas with stacked unboxed criteria blocks, borderless zebra tables, flat tonal columns, or horizontal dial tracks instead of bulleted lists or rounded status pills.
- **Surgical accent restraint:** Restrict `accent` (`--sg-accent` / `--sg-accent-on-dark`) to one focal cue per slide — the bottom-line KPI (Slide 2), the target sweep wedge (Slide 3), the single winning matrix cell's top stripe (Slide 5), milestone completion wedges (Slide 6), the secondary conversion bar series (Slide 7), and HOLD/GO signal bars (Slide 9).
- **Narrative arc:** Dark cover (promise) → Thesis + headline targets → Qualification criteria → Audience matrix → Competitive 2×2 positioning → Countdown timeline → Conversion chart + math → Readiness checklist → Dark HOLD/GO gate closing.
- **No consecutive duplicate layouts:** Separate repeated `zebra_table` slides with matrix, timeline, or chart slides. Companion layouts (`section_divider`, `agenda_rail`, `three_col_tonal`, `two_col_signal`, `kpi_band_summary`) support longer 10–20 slide decks cleanly.

## 3. Recorded Assumptions

Because `pauseOnAmbiguity` is `false` (default):
1. **Reversible feature branch:** Work proceeds on `feat/template-mission-brief` branched from `main` (`c69ac98`).
2. **One signature palette preset:** `mission-brief` ships 1 preset (`midnight-signal`, *Midnight & Signal Orange*), bringing total curated cross-template presets from 7 to 8. All 7 existing presets remain usable on `mission-brief` (with `design-system.md` noting that neon `acid-lime` is intended for highlighter fills rather than light-ground text).
3. **Reuse existing chrome enums where accurate:** `editorial_bar` (currently unused) represents the full-width top solid bar + bare title, and `minimal_counter` (currently unused) represents the hairline footer breadcrumb + slide number. Only two new enum values are added: `card_style: "tonal_block"` and `decorative_motif: "radial_gauge"`.
4. **Existing template stylesheets untouched visually:** `clean-minimal`, `field-notes`, and `neo-tactile` stylesheets are not modified. Only `resolvePalette()` / `renderTemplateCss()` emit the new `--sg-accent-on-light` token, and the single `:root` line is refreshed inside `fixtures/neo_tactile_showcase.html` and `fixtures/field_notes_showcase.html` so CSS parity tests remain exact.
5. **Backward-compatible `TableNode` contract:** Hand-authored or legacy `LayoutIR` objects omitting `col_widths_px`, `row_heights_px`, `border_color`, `border_width_px`, `cell_padding_*_px`, and `cell.font_family` remain valid and keep their prior `0.5pt #CBD5E1` PPTX fallback.
6. **English-only repository artifacts & zero third-party branding:** All runtime skill files, templates, fixtures, docs, and scripts stay strictly English (zero Vietnamese diacritics). No `Dockshift` or `OfficeDex` copy appears anywhere in shipped assets.

## 4. Scope

### In Scope
- `scripts/lib/schemas.ts` & `schemas/template.schema.json`:
  - Add `"tonal_block"` to `SurfaceGrammarSchema.card_style`.
  - Add `"radial_gauge"` to `ChromeConfigSchema.decorative_motif`.
- `scripts/lib/schemas.ts` & `schemas/layout-ir.schema.json`:
  - Add optional `font_family: z.string().min(1).optional()` to `TableCellSchema`.
  - Add optional `col_widths_px` (`number[]`, finite positive, length matches `cols`), `row_heights_px` (`number[]`, finite positive, length matches `rows`), `border_color` (`string | null`), `border_width_px` (`number`, finite `>= 0`), `cell_padding_x_px` (`number`, finite `>= 0`), and `cell_padding_y_px` (`number`, finite `>= 0`) to `TableNodeSchema` (enforcing length parity via shared `refineTableDimensions` `superRefine` on both `TableNodeSchema` and `LayoutNodeSchema`).
- `scripts/lib/templates.ts`: Add derived `accent_on_light` (`>= 2.0:1` vs. `ground` and `>= 1.5:1` vs. `ink`, preferring `accent`, then `primary`, then visible `accent`/`primary`, then `ink`) to `ResolvedPalette` (25 tokens) and emit `--sg-accent-on-light` in `renderTemplateCss()`. Refresh the embedded generated `:root` block in `fixtures/neo_tactile_showcase.html` and `fixtures/field_notes_showcase.html`.
- `scripts/extract-dom.ts`:
  - In the `TABLE` branch, extract rendered `col_widths_px` (from single-span cells, falling back to `<col>` elements expanded by `col.span`, then proportional distribution for merged-only columns, normalized to sum to `rawW`), `row_heights_px` (from `tr.getBoundingClientRect().height`), `border_color` / `border_width_px` (`null` / `0` when the table, row groups `<thead>`/`<tbody>`/`<tfoot>`, `<tr>` rows, and cells all have zero visible borders; otherwise first visible border's hex and width), `cell_padding_x_px` / `cell_padding_y_px` (from the first cell's averaged horizontal and vertical padding), and per-cell `font_family`.
- `scripts/compile-pptx.ts`:
  - Use `col_widths_px` (scaled to rounded integer px for columns `0..cols-2` when `el.w >= el.cols` so integer-width tables emit exact `<a:gridCol>` EMU totals, or scaled proportionally `(cw / rawSum) * w` when `el.w < el.cols`), optional `rowH` alongside explicit `h` (`sum(rowH)` when `rowH` is set so `<p:xfrm><a:ext cy>` never stays at PptxGenJS's 1 in default), `{ type: "none" }` when `border_color === null || border_width_px === 0` (else custom border defaulting a single omitted half to `0.5pt` / `#CBD5E1`, or legacy `0.5pt #CBD5E1`), optional `fontFace`, and `margin` scaled in `pt` when `padYPx * PX_TO_PT >= 1` or `in` when `< 1` to match `pptxgenjs@3.12.0`'s `margin[0] >= 1` unit heuristic.
- `scripts/compile-gslides.ts`:
  - Emit `updateTableColumnProperties` scaled proportionally to `pxToEmu(el.w)` and iteratively rebalanced after clamping narrow columns to the `406400` EMU (32 pt) Google Slides API minimum (so tables preserve `el.w` whenever `totalEmu > cols * 406400`), `updateTableRowProperties` (`minRowHeight`), `updateTableBorderProperties` (`alpha: 0` transparent `solidFill` with explicit `rgbColor` when borderless; selective `solidFill.color` and/or `weight` field mask when bordered), optional `fontFamily` on cell text, and `contentAlignment: "MIDDLE"` on cells when `row_heights_px`, `col_widths_px`, `border_color`, or `border_width_px` is set.
- `templates/mission-brief/{template.json,style.css,GUIDE.md}`: Complete template package (1 palette preset `midnight-signal`, 15 components, 13 layouts, token-driven `mb-*` stylesheet with zero hardcoded hex colors inside `.slide-container`, comprehensive guide and copy-ready HTML/SVG recipes).
- `fixtures/mission_brief_plan.json` & `fixtures/mission_brief_showcase.html`: Self-contained offline 12-slide showcase deck (*NORTHSTAR — 2027 Field Launch Plan*) exercising all 9 reference compositions plus 3 companion layouts (`agenda_rail`, `section_divider`, `three_col_tonal`), wrapped with generated CSS parity markers.
- `assets/templates/mission-brief-{1..6}.png`: 6 curated preview screenshots rendered from `fixtures/mission_brief_showcase.html` for the README gallery.
- Docs & mirror: Update `templates/README.md`, `references/design-system.md`, `references/html-css-rules.md`, `references/schemas.md`, `SKILL.md`, `README.md`, and run `npx tsx scripts/install-skill.ts --no-fonts` to sync `.agents/skills/slide-generator/`.
- `scripts/__tests__/pipeline.test.ts`: Add behavioral tests for `TableNode` schema length validation, borderless + uneven-width table extraction/PPTX OOXML (`<a:noFill/>`, `<a:gridCol>`, `<a:tr h>`, `<a:latin>`, `<a:tcPr marL>`) & Google Slides requests (`updateTableBorderProperties`, `updateTableColumnProperties`, `updateTableRowProperties`, `fontFamily`, `contentAlignment`), `mission-brief` registry/contrast/cross-palette/no-hex checks, and the 12-slide `mission_brief_showcase.html` end-to-end pipeline + embedded CSS parity.

### Out of Scope
- Copying `Dockshift` or `OfficeDex` copy, logos, or attribution.
- Modifying `clean-minimal`, `field-notes`, `neo-tactile`, or `resolvePalette()`.
- Per-edge independent HTML table borders (`border-bottom` only vs. 4-sided grid) or merged-cell (`colSpan`/`rowSpan`) export in PPTX/Google Slides.
- Live Google Slides API calls (verified via injected mock `slidesApi`/`driveApi` and `buildPresentationRequests`).
- Automatic `plan.json` -> `deck.html` generation.

## 5. Acceptance Criteria

1. `npm run typecheck` exits `0`.
2. `npm test` passes all existing and new tests (including exact `10,972,800` EMU table width on `sample_deck.html`, zero-Vietnamese audit over `templates/**` and `fixtures/**`, WCAG contrast derivation across all 8 curated presets, borderless/uneven-width table extraction + PPTX OOXML + Google Slides compilation, `mission-brief` registry validation with 4 distinct `card_style` and 4 distinct `header_style` values, and `mission_brief_showcase.html` embedded CSS parity + full pipeline).
3. `npx tsx scripts/templates.ts list`, `inspect --template mission-brief`, `validate --plan fixtures/mission_brief_plan.json`, `css --template mission-brief --palette strategic-indigo`, and `css --template mission-brief --palette broadside` all exit `0`.
4. Full pipeline (`qa-screenshot` -> `extract-dom` -> `compile-pptx`) succeeds on `fixtures/mission_brief_showcase.html` with `overflow_slides: []`, borderless native tables, native grouped bar shapes, isolated token-colored SVG rasters, and a valid `.pptx`.
5. Visual inspection of Playwright 2× QA PNGs and LibreOffice-rendered `.pptx` PNGs confirms layout fidelity, crisp radial SVGs, borderless zebra tables with proportional columns, clean grouped bar chart alignment, and zero clipping/overlap; a `broadside` or `strategic-indigo` palette-swap QA render confirms automatic SVG & block recoloring with zero HTML edits.
6. `npx tsx scripts/install-skill.ts --no-fonts` syncs cleanly into `.agents/skills/slide-generator/` with zero drift on `diff -rq`.
7. `sync-docs` and independent read-only `code-review` pass with zero Critical or Important findings.
