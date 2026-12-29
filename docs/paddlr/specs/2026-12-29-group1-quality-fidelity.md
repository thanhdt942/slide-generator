# Specification: Group 1 Output Quality, QA Gate, Fidelity & Font Reliability

- **Date:** 2026-12-29
- **Status:** Active
- **Classification:** Level 2 (Backward-compatible pipeline, schema, compiler, QA, and installer improvements on reversible feature branch `feat/group1-quality-fidelity`)

## 1. Problem & Goal

Four high-impact gaps currently separate `slide-generator`'s design promises from real PowerPoint (`.pptx`), Google Slides, and offline Windows output:

1. **Speaker notes and deck metadata are dropped in `.pptx` and Google Slides:** Stage 1 instructs agents to move prose explanations into `plan.json`'s `slides[].speaker_notes`, and `compile-html.ts` renders them, but `extract-dom.ts`, `compile-pptx.ts`, and `compile-gslides.ts` neither persist nor emit speaker notes or presentation title metadata.
2. **Stage 4 Visual QA and Stage 1 Plan Validation miss common layout/quality failures:**
   - `scripts/qa-screenshot.ts` only checks direct `.slide-container` children (`el.children`), missing clipped overflow inside nested cards/grids/tables; it does not detect chrome overlap (e.g. content colliding with absolute-positioned slide numbers/progress pills), broken images (`naturalWidth === 0`), forbidden `<svg><text>`, failed font loads, forbidden export CSS on `deck.html`, or overcrowded low-whitespace slides.
   - `validatePlanAgainstTemplate()` never enforces `manifest.density` (`title_max_words`, `content_max_words`) and does not warn when a Vietnamese deck (`meta.language` starting with `"vi"`) chooses a Latin-only font such as `Poppins`.
3. **HTML-to-PPTX / Google Slides fidelity gaps:**
   - `TextNode.line_height_px` is extracted into `LayoutIR` but ignored by both `compile-pptx.ts` and `compile-gslides.ts`.
   - `cssColorToHex()` strips alpha channels (`0 < a < 1`) and `extract-dom.ts` ignores fractional CSS `opacity`, turning translucent fills/borders/text into solid 100% opaque shapes in PPTX and Google Slides.
   - HTML `<table>` extraction ignores `rowSpan` grid occupancy, drops `colSpan`/`rowSpan` merges, and omits cell horizontal `textAlign`.
   - Inline `<a href>` hyperlinks are collapsed as plain text, losing clickable URLs on references, citations, and closing slides.
4. **Offline font bundling & Windows font registration gaps:**
   - `assets/fonts/` omits `Montserrat` (`neo-tactile` default) and `JetBrains Mono` (default monospace across all 5 built-in templates).
   - `scripts/install-skill.ts` copies fonts to `%LOCALAPPDATA%\Microsoft\Windows\Fonts` on Windows without registering them in `HKCU\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts`, so Windows DirectWrite/PowerPoint cannot see the installed fonts.

## 2. Recorded Assumptions

Because `.paddlr.json` is absent (`pauseOnAmbiguity=false`):
1. **100% backward-compatible schema extensions:** All new fields on `LayoutIR` (`meta`, `SlideIR.speaker_notes`, `fill_alpha`, `border_alpha`, `alpha`, `stroke_alpha`, `href`, `col_span`, `row_span`, `align`) and `QaReport` (`issues`, `warnings`, `failed_fonts`, per-slide `overflow_details`, `broken_images`, `svg_text_count`, `chrome_overlaps`, `estimated_whitespace_pct`, `css_warnings`) are strictly optional so existing artifacts and callers continue parsing unchanged.
2. **Non-breaking warning vs. error boundaries:**
   - `validatePlanAgainstTemplate()` emits `severity: "warning"` (never failing `valid: true`) for `TITLE_TOO_LONG`, `CONTENT_TOO_DENSE`, and `UNSUPPORTED_VIETNAMESE_FONT` so existing fixtures and creative overrides remain valid while alerting the agent.
   - `qa-screenshot.ts` keeps `overflow_slides` strictly for overflow (including newly caught deep descendant overflow), adds structured `issues` (hard problems: `OVERFLOW`, `BROKEN_IMAGE`, `FORBIDDEN_SVG_TEXT`, `CHROME_OVERLAP`) and `warnings` (`FORBIDDEN_CSS_*`, `PSEUDO_ELEMENT_TEXT`, `FONT_LOAD_FAILED`, `LOW_WHITESPACE`), with zero false positives across all 5 built-in showcase fixtures.
3. **Speaker notes delivery:** `extract-dom.ts` accepts optional `--plan <plan.json>` (attaching `meta` and `speaker_notes` to `LayoutIR`), and both `compile-pptx.ts` and `compile-gslides.ts` also accept optional `--plan <plan.json>` as fallback/override. Google Slides writes notes via `presentations.get` -> `speakerNotesObjectId` -> `insertText` when `presentations.get` is available on the API client (keeping mock clients without `get` backward-compatible).
4. **Safe hyperlinks only:** Only `https://`, `http://`, and `mailto:` links are extracted into `href`; fragment (`#`), relative, and `javascript:` links are ignored.
5. **Windows font registry safety:** Registry writes run only on `process.platform === "win32"` when installing to the default user fonts directory (skipped when `--fonts-target` / `fontsTargetDir` is overridden in tests unless an injectable `registerWindowsFont` callback is supplied).
6. **English-only repository artifacts:** All code, schemas, docs, specs, plans, and tests adhere to the repository's English-only audit test.

## 3. Data Contract Changes

### `LayoutIR` (`scripts/lib/schemas.ts`, `schemas/layout-ir.schema.json`)
- `LayoutIR.meta?`: `{ title?: string; author?: string; language?: string }`
- `SlideIR.speaker_notes?`: `string`
- `ShapeNode`: `fill_alpha?: number` (`(0, 1)`), `border_alpha?: number` (`(0, 1)`)
- `TextNode`: `alpha?: number` (`(0, 1)`), `href?: string`
- `TextRun`: `alpha?: number` (`(0, 1)`), `href?: string`
- `LineNode`: `stroke_alpha?: number` (`(0, 1)`)
- `TableCell`: `fill_alpha?: number` (`(0, 1)`), `col_span?: number` (`>= 2`), `row_span?: number` (`>= 2`), `align?: "LEFT" | "CENTER" | "RIGHT" | "JUSTIFY"`

### `QaReport` (`scripts/lib/schemas.ts`, `schemas/qa-report.schema.json`)
- `QaIssue`: `{ severity: "error" | "warning"; slide_index?: number; code: string; message: string }`
- `QaSlideDetail` optional additions: `overflow_details?: string[]`, `broken_images?: string[]`, `svg_text_count?: number`, `chrome_overlaps?: string[]`, `estimated_whitespace_pct?: number`, `css_warnings?: string[]`
- `QaReport` optional additions: `issues?: QaIssue[]`, `warnings?: QaIssue[]`, `failed_fonts?: string[]`

## 4. Acceptance Criteria

1. `npm run typecheck` exits `0`.
2. `npm test` exits `0` with all existing tests passing (including all 5 built-in template showcases and the English-only skill audit) plus new unit & E2E tests verifying:
   - Speaker notes and presentation title metadata in `LayoutIR`, PPTX OOXML (`ppt/notesSlides/notesSlideN.xml`, `docProps/core.xml`), and Google Slides (`presentations.get` + `insertText` on `speakerNotesObjectId`).
   - Deep descendant overflow, chrome overlap, broken image, `<svg><text>`, forbidden deck CSS, font load failure, and whitespace estimation in `runQaScreenshot`, plus `TITLE_TOO_LONG`, `CONTENT_TOO_DENSE`, and `UNSUPPORTED_VIETNAMESE_FONT` warnings in `validatePlanAgainstTemplate`.
   - `line_height_px` (`<a:lnSpc><a:spcPts .../>` in PPTX, `lineSpacing` in GSlides), translucent `rgba`/`opacity` (`<a:alpha .../>` in PPTX, `solidFill.alpha` in GSlides), merged table `colSpan`/`rowSpan` + `align` (`gridSpan`/`rowSpan`/`algn` in PPTX, `mergeTableCells`/`updateParagraphStyle` in GSlides), and clickable `<a href>` hyperlinks (`<a:hlinkClick>` + slide rels in PPTX, `TextStyle.link` in GSlides).
   - Bundled `Montserrat` and `JetBrains Mono` variable `.ttf` files in `assets/fonts/` and pure OpenType `name`-table parsing + Windows HKCU registry registration in `scripts/install-skill.ts`.
3. `npx tsx scripts/install-skill.ts --no-fonts` cleanly updates `.agents/skills/slide-generator/`.
