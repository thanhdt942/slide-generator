# Implementation Plan: Group 1 Output Quality, QA Gate, Fidelity & Font Reliability

- **Date:** 2026-12-29
- **Spec:** [2026-12-29-group1-quality-fidelity.md](../specs/2026-12-29-group1-quality-fidelity.md)
- **Branch:** `feat/group1-quality-fidelity`

## Verifiable Slices (Red -> Green -> Refactor)

### Slice 1: Schema Contracts (`scripts/lib/schemas.ts`, `schemas/layout-ir.schema.json`, `schemas/qa-report.schema.json`)
- Extend `LayoutIRSchema`, `SlideIRSchema`, `ShapeNodeSchema`, `TextNodeSchema`, `TextRunSchema`, `LineNodeSchema`, and `TableCellSchema` with optional backward-compatible fields for speaker notes, metadata, alpha transparency, hyperlinks, and table spans/alignment.
- Extend `QaSlideDetailSchema` and `QaReportSchema` with optional diagnostic fields (`issues`, `warnings`, `failed_fonts`, `overflow_details`, `broken_images`, `svg_text_count`, `chrome_overlaps`, `estimated_whitespace_pct`, `css_warnings`).
- Mirror all additions in `schemas/layout-ir.schema.json` and `schemas/qa-report.schema.json`.

### Slice 2: Speaker Notes & Metadata (`extract-dom.ts`, `compile-pptx.ts`, `compile-gslides.ts`)
- Add optional `--plan <plan.json>` support to `extract-dom.ts`, `compile-pptx.ts`, and `compile-gslides.ts`.
- Attach `meta.title` / `meta.language` and per-slide `speaker_notes` in `extract-dom.ts` when a plan is supplied.
- Emit `pptx.title` and `slide.addNotes(...)` in `compile-pptx.ts`.
- Add optional `presentations.get` + `buildSpeakerNotesRequests` + second-pass `batchUpdate` in `compile-gslides.ts` to populate `speakerNotesObjectId` for slides with notes.

### Slice 3: Stage 4 Visual QA & Stage 1 Plan Validation (`qa-screenshot.ts`, `scripts/lib/templates.ts`)
- Upgrade `validatePlanAgainstTemplate()` to warn on `TITLE_TOO_LONG` (`manifest.density.title_max_words`), `CONTENT_TOO_DENSE` (`manifest.density.content_max_words`), and `UNSUPPORTED_VIETNAMESE_FONT` (e.g. `Poppins` on `meta.language: "vi"`).
- Upgrade `runQaScreenshot()` to detect deep descendant overflow (with descriptive `overflow_details`), chrome-vs-content overlaps, broken images (`naturalWidth === 0`), `<svg><text>`, forbidden deck CSS (`backdrop-filter`, `clip-path`, blurred/inset `box-shadow`, pseudo-element visible text), failed web fonts, and 64×36 grid whitespace estimation (supporting optional `--plan <plan.json>` for template-specific `min_whitespace_pct`).
- Verify zero false-positive errors across all 5 built-in showcase fixtures.

### Slice 4: HTML-to-Slide Fidelity (`scripts/lib/colors.ts`, `extract-dom.ts`, `compile-pptx.ts`, `compile-gslides.ts`)
- Add `cssColorToHexWithAlpha()` (and `hsl`/`hsla` parsing) to `scripts/lib/colors.ts`.
- Upgrade `extract-dom.ts` to propagate inherited CSS `opacity` and RGBA alpha (`fill_alpha`, `border_alpha`, `alpha`, `stroke_alpha`), extract safe `<a href>` hyperlinks on runs and standalone links, and track 2D `rowSpan`/`colSpan` occupancy plus cell `textAlign` on HTML tables.
- Upgrade `compile-pptx.ts` to emit `lineSpacing` (exact points from `line_height_px`), `transparency` for translucent fills/borders/text/lines/table cells, lopsided-row `colspan`/`rowspan` + cell `align`, and `hyperlink: { url }` on text boxes and runs.
- Upgrade `compile-gslides.ts` to emit `ParagraphStyle.lineSpacing`, `solidFill.alpha` for translucent shapes/borders/lines/table cells, `mergeTableCells` + cell `updateParagraphStyle` alignment, and `TextStyle.link` for hyperlinks.

### Slice 5: Offline Font Bundle & Windows Font Registration (`assets/fonts/`, `scripts/install-skill.ts`)
- Download official Google Fonts SIL OFL variable `.ttf` files for `Montserrat` and `JetBrains Mono` into `assets/fonts/montserrat/` and `assets/fonts/jetbrainsmono/`.
- Add zero-dependency SFNT `name`-table parser (`readFontFullName`) and `buildWindowsFontRegistryEntry` to `scripts/install-skill.ts`, and register copied fonts in `HKCU\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts` on Windows (with injectable hook for unit tests and `fonts_registered` count in result JSON).

### Slice 6: Tests, Skill Docs, Sync & Full Verification
- Add comprehensive unit and Playwright E2E tests in `scripts/__tests__/pipeline.test.ts` covering all 4 pillars.
- Update `SKILL.md`, `references/schemas.md`, `references/html-css-rules.md`, and `README.md` (keeping English-only compliance).
- Run `npm run typecheck`, `npm test`, and `npx tsx scripts/install-skill.ts --no-fonts`, then commit cleanly on `feat/group1-quality-fidelity`.
