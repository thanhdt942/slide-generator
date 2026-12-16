# Specification: Pluggable Slide Template Architecture & `neo-tactile` Template

- **Date:** 2026-12-16
- **Status:** Active
- **Classification:** Level 3 (Architectural — introduces template registry, extends `DeckPlan` and `LayoutIR` schemas backward-compatibly, and adds native rendering primitives in DOM extraction and PPTX/Google Slides compilers)
- **Related ADR:** [ADR-0001: Separate Templates from Palettes](../decisions/0001-separate-templates-from-palettes.md)
- **Related Spec:** [2026-12-14-english-skill-refactor.md](2026-12-14-english-skill-refactor.md)

## 1. Problem & Goal

`slide-generator` currently parameterizes only colors (`design_system.palette`, 7 roles) and fonts (`design_system.fonts`), while hardcoding one flat corporate aesthetic and one 10-layout catalog in `references/design-system.md`. Users cannot switch a deck's structural style, surface grammar, slide chrome, dark/light cadence, or layout library without rewriting HTML/CSS conventions by hand.

This change:
1. Captures the complete visual style, component catalog, and presentation grammar of the 51-slide reference deck (*Securing Autonomous AI Agents*, AIIC, 12/2026).
2. Introduces a first-class, directory-based template system (`templates/<id>/`) where **template** (visual grammar, chrome, layout catalog, component stylesheet, and narrative pacing) is decoupled from **palette** (color theme).
3. Ships two templates: `clean-minimal` (preserving the existing default style and 10 layouts) and `neo-tactile` (derived from the 51-slide reference deck, with 27 layouts and 3 swappable palette presets).
4. Extends the extraction and compilation pipeline minimally so tactile primitives (zero-blur hard offset shadows, cached canvas dot-grid/ruled patterns, exact pill/ellipse corner radii, dashed/dotted borders, italic text, inline styled text runs, and overlap-safe SVG rasterization) export cleanly to editable PowerPoint (`.pptx`) and Google Slides.

## 2. Reference Deck Analysis (51 Slides — *Securing Autonomous AI Agents*)

All color hex codes below are visually sampled from the attached 51 slide renders (not extracted from a source `.pptx` binary).

### 2.1 Visual Identity & Surface Grammar
- **Aesthetic archetype:** Soft Neo-Brutalist / Tactile Pop Blueprint — crisp geometric outlines, zero-blur solid offset shadows, playful pill geometry, and high-contrast indigo/orange polarity balanced by generous whitespace.
- **Canvas polarity & texture:**
  - Light content slides (41 of 51 slides, including sub-dividers and the references slide): near-white canvas (`~#FAF9FC`) overlaid with a subtle uniform dot grid (`~#D6D4E4`, ~24px pitch).
  - Dark contrast slides (10 of 51 slides): solid deep indigo (`~#1B144B`, no dot grid) used for cover (3), closing (50), five major section dividers (5, 15, 35, 40, 47), two rhetorical/demo pivots (12, 44), and the key takeaways grid (48). Note that Slide 1 and Slide 2 open on light dot-grid as a cold-open hook *before* the Slide 3 cover.
- **Color architecture (swappable independently of layout):**
  - Primary dark/ink: `#1B144B` (dark canvas, primary headings, borders, dark shadows, dark takeaway banners).
  - Elevated dark surface: `#383070` (cards, pills, and presenter box on dark slides, paired with crisp white thin borders).
  - Primary warm accent: `#EE7621` (active progress pills, divider number tiles, inline emphasis, alternating hard shadows, circular number badges, primary chart series).
  - Tints for structural alternation and heat escalation: soft lavender (`#EEEDF7`), soft peach (`#FDE9D7`), deeper apricot (`#F9CCA8`, used in Slides 37 & 39), coral (`#F4A99E`, Slide 39).
  - Semantic status colors: green (`#2E9E44` on `#DCF2DF`), amber/orange (`#EE7621` on `#FDE9D7`), red (`#D63324` on `#FDE2DF`).
  - Muted ink: `#554F73` (subtitles, citations, dimmed comparison items).
- **Typography:**
  - Geometric sans throughout (`Montserrat` ExtraBold/Bold for display titles, card headings, KPIs, and badges; Medium/Regular for compact labels; Italic for guiding questions in agenda cards and bottom-left source citations). Full Latin + Vietnamese diacritic support (verified on Slide 3 presenter names).
  - Monospace (`JetBrains Mono`) for terminal/code blocks (Slide 28), boundary-crossing arrows (`data -> model`, Slide 34), and log correlation keys (Slide 37).
- **Border, radius, and elevation grammar:**
  - Uniform `2px–2.5px` solid dark-ink borders on cards, pills, nodes, and badges.
  - Hard flat offset shadows (`+6px, +6px`, `0px` blur, `0px` spread) alternating between `#1B144B` (ink) and `#EE7621` (accent) across adjacent sibling cards (and `#FDE9D7` cream shadow on the orange dark-divider tile).
  - Consistent corner hierarchy: cards `16–20px`, square badges `12–16px`, pills/eyebrows/progress tracks `999px` (full capsule), numbered/status indicators `50%` (true circle).
  - Dashed `2px` rounded rectangles denote trust/isolation boundaries (Slides 7–10, 42, 43).

### 2.2 Persistent Chrome & Decorative Motifs
- **Top-left pill eyebrow:** Soft peach capsule with dark border on light slides; `dark_surface` capsule with thin white border on dark slides; solid accent on cover/closing/demo slides. Uses uppercase short metadata (`1.2 · ATTACK SURFACES & TRUST BOUNDARIES`).
- **Top-right brand mark slot:** Optional logo/wordmark switching between dark-on-light and light-on-dark variants.
- **Bottom-right segmented progress strip:** Present on all non-cover/non-closing slides (`OPEN | I | II | III | IV | V`). Active section pill filled in accent with white bold text; inactive pills use soft lavender (light slides) or `dark_surface` (dark slides).
- **Bottom-left source citation:** Small italic muted footnote anchored flush with the bottom margin (Slides 20, 24, 25, 42, 45, 46).
- **Decorative motifs (restrained to dark anchor slides):**
  - Cover & closing: 4-circle cluster on the right (1 large thin-cream outlined ring, 1 solid accent circle overlapping its lower-right arc, 1 small solid cream circle, 1 tiny solid white circle).
  - Dark dividers & rhetorical pivots: 4 ascending diagonal dots on the bottom-left (2 accent, 2 cream).

### 2.3 Component Catalog
1. **Eyebrow pill** (light tint, dark outlined, solid accent).
2. **Offset-shadow card** (white, `tint_primary`, `tint_accent`, `dark_ground`, `dark_surface`; shadow variant `ink`, `accent`, or `cream`).
3. **Headered comparison card** (tinted rounded top header bar separated by ink border from clean body).
4. **Square index badge** (Roman numerals `I`–`V`, alternating accent/lavender).
5. **Giant divider tile** (`01`–`05` on dark ground with cream shadow; `2.1`–`2.4` on light dot-grid with ink shadow).
6. **Circular badge / pin** (numbered `1`–`8`, lettered `A`/`B`, `?`, `!`, `+`, `×`, mini icon badges pinned to card corners).
7. **Horizontal pill stepper tabs** (sub-section navigation row, Slides 16/21/27/30).
8. **Bottom takeaway banner** (full-width rounded, borderless; dark indigo with inline accent highlight or soft peach with inline accent highlight).
9. **Callback strip** (full-width soft lavender rounded strip recalling an earlier question, Slide 49).
10. **Tag / chip pill strip** (compact white or tinted bordered pills summarizing properties, Slides 1, 19, 22, 28, 31, 38, 43).
11. **Semantic status pill** (compact rounded score badge `0/10`, `10/10` in ok/warn/danger tints, Slide 45).
12. **Pill-track progress bar** (bordered capsule track with filled capsule bar, light and dark variants, Slides 24, 45).
13. **Grouped vertical bar chart** (native Flexbox bars with legend, faint horizontal gridlines, and direct value labels, Slide 20).
14. **Dark terminal / code block** (rounded `dark_ground` container with syntax-colored monospace lines, Slide 28).
15. **Prompt / guiding-question box** (bottom-pinned borderless tinted rounded inset with italic text, Slide 4).
16. **Dashed boundary zone** (dashed ink, accent, or danger rounded container for grouping diagram nodes, Slides 7–10, 42, 43).
17. **Diagram node card** (white, tinted, or dark rounded card with line icon and internal or external HTML label).
18. **Dark sidebar list panel** (tall `dark_ground` card with accent shadow holding stacked `dark_surface` pill rows or sub-cards, Slides 7–10, 26, 29, 37).
19. **Interlocking chevron bar** (SVG chevron outlines/fills with HTML labels overlaid, key stages accented, Slide 39).
20. **Annotated screenshot frame** (bordered, shadowed image with overlaid accent highlight boxes and numbered circular pins, Slide 46).

### 2.4 Presentation Style & Storytelling Grammar
- **Cold-open hook + full-circle payoff:** Slides 1–2 establish urgency and ask one core question *before* the title slide (Slide 3). Slide 49 quotes Slide 2 verbatim in a callback strip before delivering the 4-pillar answer.
- **Question-led action titles:** Nearly every section divider and content slide title is phrased as a crisp, scannable question (5–10 words), creating curiosity that the visual immediately answers.
- **One idea per slide, extreme brevity:** Bullets are 2–5 word noun phrases, not full sentences. Every dense content slide terminates in a single full-width takeaway banner summarizing the claim in 6–12 words with 1–3 accent-highlighted keywords.
- **Alternating polarity & rhythm:** Dark anchor slides separate major sections (with long light sections such as Slides 16–34 broken every 3–5 slides by light sub-section dividers and frequent dark takeaway banners or sidebars). Within multi-card slides, alternating fills and alternating ink/accent offset shadows establish scannable rhythm without clutter.
- **Static progressive reveal:** Complex diagrams unfold across consecutive slides sharing a layout (`reveal_group`, Slides 7–10) rather than relying on fragile slide animations.
- **Two-tier navigation:** Major parts (`01`–`05`) use full dark dividers; sub-parts (`2.1`–`2.4`) stay on light dot-grid with a horizontal 4-tab stepper bar so audiences see both macro and micro position.
- **Evidence grounding:** Conceptual slides alternate with real incidents (Slide 23), benchmark charts/stats (Slides 20, 24, 25), an architecture diagram (Slides 41–43), repeated-run experimental results (Slide 45), and an annotated live screenshot (Slide 46), citing sources in bottom-left footnotes and collecting them on Slide 51.

## 3. Recorded Assumptions

Because `pauseOnAmbiguity` is `false` (default):
1. **Stacked reversible branch:** Created `feat/template-system-neo-tactile` from `refactor/english-skill` (`f36f8c7`) because PR #1 carries the English-only skill contract and bundled fonts.
2. **English-only repository artifacts:** Per `scripts/__tests__/pipeline.test.ts`, all runtime skill files (`SKILL.md`, `README.md`, `references/`, `schemas/`, `templates/`, `fixtures/`, `scripts/`) are written in English with zero Vietnamese diacritics. Both templates remain fully capable of generating Vietnamese or English decks.
3. **Backward compatibility for `plan.json` and `LayoutIR`:** Existing `plan.json` files without `design_system.template` default to `"clean-minimal"`. Existing 7-role palettes remain valid; omitted extended roles are derived deterministically via `mixHex()` in `scripts/lib/colors.ts`.
4. **Two shipped templates:** Deliver `clean-minimal` (migrated default) and `neo-tactile` (from the 51-slide deck). Additional templates are enabled by dropping a new `templates/<id>/` folder without modifying TypeScript code.
5. **No AIIC brand asset bundled:** `neo-tactile` provides a generic `brand_label` / optional brand slot rather than copying third-party trademarked logos.

## 4. Scope

### In Scope
- `scripts/lib/colors.ts`: Add pure `mixHex(hexA, hexB, weightA)`.
- `scripts/lib/schemas.ts` & `schemas/{plan,layout-ir,template}.schema.json`:
  - Extend `DeckPlanSchema` with optional `design_system.template` (default `"clean-minimal"`), `palette_preset`, `palette` (optional partial override when `palette_preset` is set; full 7 core roles required when `palette_preset` is omitted), extended palette tokens (dependent preset tints cleared and re-derived when a core role is overridden), `chrome` overrides, and slide metadata (`section`, `eyebrow`, `reveal_group`, `citation`, `takeaway`), plus slide roles `"sub_divider"` and `"interstitial"`.
  - Extend `LayoutIRSchema` with optional `SlideIR.background_image`, `ShapeNode.border_style`, `TextNode.italic`, and `TextNode.runs`.
  - Add `TemplateManifestSchema` modeling palettes, default fonts, surface grammar, chrome config, density rules, components, and layouts.
- `scripts/lib/templates.ts` & `scripts/templates.ts`: Template discovery, validation, palette resolution, CSS generation (`:root` variables + `style.css`), `plan.json` validation (template existence, layout membership, consecutive-duplicate check respecting `reveal_group`, slide count parity), and CLI (`list`, `inspect`, `css`, `validate`).
- `scripts/extract-dom.ts`: Cached slide `background-image` pattern rasterization (with children hidden), zero-blur hard offset `box-shadow` materialization as native `shape` nodes, `dashed`/`dotted` border style extraction, `italic` and inline `runs` extraction, and overlap-safe `<svg>` / `[data-rasterize="true"]` isolation so overlaid HTML labels are never baked into raster PNGs.
- `scripts/compile-pptx.ts`: `slide.background` image support, exact `rectRadius` in inches (`min(r, min(w,h)/2) * PX_TO_IN`), `ellipse` detection for circles, `dashType` mapping, `italic` and multi-run `addText` rendering.
- `scripts/compile-gslides.ts`: `background_image` upload/cleanup and `stretchedPictureFill`, `ELLIPSE` shape detection, `outline.dashStyle`, `italic`, and `FIXED_RANGE` inline run styling.
- `templates/README.md`, `templates/clean-minimal/{template.json,style.css,GUIDE.md}`, `templates/neo-tactile/{template.json,style.css,GUIDE.md}` (3 palette presets: `indigo-orange`, `forest-amber`, `charcoal-coral`; 27 distinct layouts covering all 51 reference slides).
- `scripts/install-skill.ts` & `package.json`: Bundle `templates/` and `templates.ts` into installed skill target; add `"templates"` npm script.
- `SKILL.md`, `references/{design-system,html-css-rules,schemas}.md`, `README.md`: Document template-vs-palette workflow, updated CSS/IR capabilities, and CLI usage.
- `fixtures/neo_tactile_plan.json` & `fixtures/neo_tactile_showcase.html`: Reusable 14-slide showcase deck (generic engineering topic) exercising `neo-tactile` layouts, components, and all new compiler features.
- `scripts/__tests__/pipeline.test.ts`: Unit and end-to-end tests for template loading/validation, palette resolution/mixing, `box-shadow` extraction, cached background rasterization, overlap-safe SVG isolation, dashed borders, pill/ellipse PPTX geometry, `italic` + inline `runs` (PPTX & Google Slides), `neo_tactile_showcase.html` full pipeline, and recursive zero-Vietnamese audit including `templates/`.

### Out of Scope
- Extracting proprietary fonts or trademarked logos from external decks.
- Blurred CSS shadows (`blur > 0`), `backdrop-filter`, or animated transitions.
- Automatic HTML generation from `plan.json` (Stage 3 remains agent-authored HTML/CSS assisted by the generated template CSS and `GUIDE.md`).
- Live Google Slides API calls (covered by existing unit tests with injected fake `slidesApi`/`driveApi`).

## 5. Acceptance Criteria

1. `npm run typecheck` passes with exit code `0`.
2. `npm test` passes all existing and new tests, including zero-Vietnamese audit over `templates/**`, and verifies every layout/component contract and new compiler primitive (OOXML XML assertions for ellipse, exact pill `adj="50000"`, `prstDash`, `<a:r>` styled runs, `italic`, and `<p:bg><p:bgPr><a:blipFill>`).
3. `npx tsx scripts/templates.ts list`, `validate --plan fixtures/sample_plan.json`, `validate --plan fixtures/neo_tactile_plan.json`, and `css --template neo-tactile --palette forest-amber` all exit `0`.
4. Full pipeline (`qa-screenshot` -> `extract-dom` -> `compile-pptx`) succeeds on `fixtures/neo_tactile_showcase.html` with `overflow_slides: []`, a single deduplicated dot-grid background PNG, isolated SVG raster PNG without baked HTML text, and a valid `.pptx`.
5. LibreOffice-rendered PNGs of the compiled `.pptx` and Playwright 2x QA PNGs (including a palette-swapped `forest-amber` check) are visually inspected to confirm fidelity of both layout grammar and color-only swapping.
6. `npx tsx scripts/install-skill.ts --no-fonts` syncs `templates/` and `scripts/templates.ts` cleanly into `.agents/skills/slide-generator/`.
7. `sync-docs` and read-only `code-review` pass with zero Critical or Important issues.
