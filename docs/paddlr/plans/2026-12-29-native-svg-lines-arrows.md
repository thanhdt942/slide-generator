# Implementation Plan: Native Editable SVG Lines, Polylines & Arrow Connectors

- **Date:** 2026-12-29
- **Spec:** [2026-12-29-native-svg-lines-arrows.md](../specs/2026-12-29-native-svg-lines-arrows.md)
- **Branch:** `feat/native-svg-lines-arrows`

## Verifiable Slices (Red -> Green -> Refactor)

### Slice 1: Failing TDD Tests (`scripts/__tests__/pipeline.test.ts`)
- Add unit tests for `LineNodeSchema` (valid straight/polyline/arrows, invalid stroke width).
- Add unit tests for `compilePptxFromIR` (4-quadrant `ShapeType.line` `flipH`/`flipV`, `beginArrowType`/`endArrowType`, `dashType`, non-collinear `custGeom` open polyline with arrowhead, collinear polyline collapse).
- Add unit tests for `compile-gslides` `buildPresentationRequests` (straight `createLine` + `updateLineProperties` with direction `scaleX`/`scaleY`, `FILL_ARROW`, `DASH`, and multi-point segmented `createLine`).
- Add E2E DOM extraction test (`extractDom` -> `compilePptx`) with pure connector SVGs (`<line>` + `<polygon>` arrows in multiple directions, `<marker>` arrow, dashed straight `<path>`, line-chart `<polyline>` + `<circle>` dots) vs complex SVGs (`<rect>`, curved `<path>`, `data-rasterize="force"`, translucent stroke) verifying zero PNGs for pure connectors and preserved PNGs for complex SVGs.
- Run `npm test` to confirm RED failure before implementation.

### Slice 2: Schema Contract (`scripts/lib/schemas.ts`, `schemas/layout-ir.schema.json`)
- Define `ArrowHeadTypeSchema`, `LinePointSchema`, `LineNodeSchema`, and include `LineNodeSchema` in `LayoutNodeSchema`.
- Mirror `LineNode` in `schemas/layout-ir.schema.json`.

### Slice 3: Compilers (`scripts/compile-pptx.ts`, `scripts/compile-gslides.ts`)
- Implement `case "line"` in `compile-pptx.ts` (`ShapeType.line` with `flipH`/`flipV` for straight/collinear lines; `ShapeType.custGeom` open path for 3+ non-collinear points).
- Implement `case "line"` in `compile-gslides.ts` (`createLine` + `updateLineProperties` with exact affine transform direction and arrow/dash mappings; segment iteration for multi-point polylines).

### Slice 4: Pure Vector SVG Extraction (`scripts/extract-dom.ts`)
- Extract pure-vector SVG eligibility and decomposition helper (runs in Chromium context using `getScreenCTM()` so `viewBox` and transforms map accurately to canvas pixels).
- Support `<line>`, `<polyline>`, straight-segment open `<path>` (`M/m/L/l/H/h/V/v`), endpoint-matched 3-vertex `<polygon>` arrowheads (tip-snapped), `marker-start`/`marker-end`, `stroke-dasharray`, and opaque `<circle>` chart markers (`r <= 20`) when paired with line primitives.
- Skip raster screenshot capture in Step 1 for eligible pure-vector SVGs; emit native `line` and marker `shape` elements in Step 2 in exact DOM paint order.
- Preserve raster PNG fallback for `data-rasterize="force"` and all non-connector SVGs.

### Slice 5: Docs, Skill Sync & Full Verification
- Update `references/schemas.md` and `references/html-css-rules.md` (English-only).
- Run `npm run typecheck`, `npm test`, and `npx tsx scripts/install-skill.ts --no-fonts`.
- Upgrade `workspace/ai-infra-moving-to-rust/deck.html` connector SVGs (Slide 17 L-bends as `<polyline>`, Slides 3 & 7 per-line arrowheads) and re-run QA -> Extract -> Compile -> OOXML inspection.
