# Specification: `slide-generator` Agent Skill

- **Date:** 2026-12-14
- **Status:** Active
- **Source Spec:** [agent_skill_spec_slide_generator.md](../../../agent_skill_spec_slide_generator.md)

## 1. Problem & Goal

Implement the complete `slide-generator` Agent Skill using the Progressive Disclosure architecture (`SKILL.md` + `references/` + `schemas/` + `scripts/`). The skill enables an AI agent to turn a topic into a 16:9 (`1280x720px`) HTML/CSS presentation deck, visually inspect it for DOM overflow using Playwright, extract DOM coordinates into a validated `LayoutIR`, and compile editable PowerPoint (`.pptx`) or Google Slides presentations.

## 2. Recorded Assumptions

Because `pauseOnAmbiguity` is `false` (default), the following conventions were adopted without blocking:

1. **Source spec filename:** The user referenced `html_to_slides_skill_spec.md`, while the workspace contains `agent_skill_spec_slide_generator.md`. Implementation follows `agent_skill_spec_slide_generator.md` as the authoritative spec.
2. **`schemas/` directory alongside `scripts/lib/schemas.ts`:** The user requested a `schemas/` directory while the spec places Zod validators in `scripts/lib/schemas.ts` and schema docs in `references/schemas.md`. Both are provided: authoritative Zod runtime schemas live in `scripts/lib/schemas.ts`, and matching Draft 2020-12 JSON Schemas live in `schemas/` (`plan.schema.json`, `assets.schema.json`, `qa-report.schema.json`, `layout-ir.schema.json`).
3. **Google Slides live API execution:** No `GOOGLE_CREDENTIALS_PATH` is configured in this local workspace. `compile-gslides.ts` is implemented in full and verified via TypeScript compilation plus unit tests of its pure request-builder, EMU conversion, and 300-request batch chunking logic.

## 3. Scope

### In Scope
- Skill entrypoint (`SKILL.md`) with YAML frontmatter and 6-stage workflow instructions.
- Reference guides (`references/design-system.md`, `references/html-css-rules.md`, `references/schemas.md`).
- Machine-readable JSON Schemas (`schemas/plan.schema.json`, `schemas/assets.schema.json`, `schemas/qa-report.schema.json`, `schemas/layout-ir.schema.json`).
- Project setup (`package.json`, `tsconfig.json`, `.env.example`), dependencies installation, and Playwright Chromium installation.
- Shared libraries:
  - `scripts/lib/schemas.ts`: Zod schemas and inferred types for `DeckPlan`, `AssetsManifest`, `QaReport`, and `LayoutIR`.
  - `scripts/lib/colors.ts`: CSS color parsing, `#RRGGBB` normalization, clean hex for PptxGenJS, and RGB float conversion for Google Slides.
- Five TypeScript CLI scripts exporting pure/reusable async core functions (MCP-ready):
  - `scripts/fetch-assets.ts`
  - `scripts/qa-screenshot.ts`
  - `scripts/extract-dom.ts`
  - `scripts/compile-pptx.ts`
  - `scripts/compile-gslides.ts`
- Verification fixtures (`fixtures/sample_deck.html`, `fixtures/overflow_deck.html`) and automated verification script/tests.

### Out of Scope
- Deploying an MCP server wrapper (core functions are exported cleanly to make wrapping trivial later).
- Live Unsplash or Google Slides network calls requiring user API keys/OAuth tokens.

## 4. Architecture & Data Contracts

Pipeline data flow:

`plan.json` (`DeckPlanSchema`) -> `fetch-assets.ts` -> `assets.json` (`AssetsManifestSchema`) -> HTML generation -> `deck.html` -> `qa-screenshot.ts` -> `qa/slide_XX.png` + `qa_report.json` (`QaReportSchema`) -> `extract-dom.ts` -> `raster/*.png` + `layout_ir.json` (`LayoutIRSchema`) -> `compile-pptx.ts` (`.pptx`) | `compile-gslides.ts` (Google Slides).

Key invariants:
- Fixed slide canvas: `1280x720px`.
- PPTX scaling: `LAYOUT_WIDE` (`13.3333... x 7.5 in` = `960 x 540 pt`), `PX_TO_IN = (40 / 3) / 1280` (`1 / 96`), `PX_TO_PT = 0.75` (`72 / 96` so typography and borders scale proportionally with `LAYOUT_WIDE` box geometry, correcting the draft spec snippet's `0.5625` which matched Google Slides' `10 x 5.625 in` canvas).
- Google Slides scaling: `EMU = Math.round(px * 0.5625 * 12700)` (`10 x 5.625 in`), `PT = px * 0.5625`, batch size `<= 300` requests.
- Boundary discipline: CLI flags, `.env` loading, and external JSON inputs are parsed and validated at entry boundaries via Zod; core async functions are exported independently of `process.argv` with zero import-time side effects.

## 5. Acceptance Criteria

1. `npm install && npx playwright install chromium` succeeds with exit code `0`.
2. `npx tsc --noEmit` passes with zero errors under `strict: true` and `NodeNext`.
3. `fixtures/sample_deck.html` (3 slides: dark cover, 2-column slide with cards + `<svg data-rasterize="true">`, table slide) executes cleanly through `qa-screenshot.ts` -> `extract-dom.ts` -> `compile-pptx.ts`, producing 3 PNGs, zero overflow slides, a `LayoutIRSchema`-valid `layout_ir.json`, rasterized SVG PNG(s), and a structurally valid `.pptx` ZIP archive containing 3 slide XMLs.
4. `fixtures/overflow_deck.html` (slide packed with 200+ words in `720px` height) produces `overflow_slides: [1]` in `qa_report.json` with exit code `0`.
5. `fetch-assets.ts` degrades gracefully (`status: "failed"`, exit code `0`) without `UNSPLASH_ACCESS_KEY`, and succeeds when provided a mocked HTTP 200 response.
6. `compile-gslides.ts` pure builder produces valid EMU coordinates, chunks >300 requests into <=300 chunks, and converts colors accurately.
7. Every core function in `scripts/*.ts` is exported cleanly without side-effect execution on import.
