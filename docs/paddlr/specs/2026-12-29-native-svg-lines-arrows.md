# Specification: Native Editable SVG Lines, Polylines & Arrow Connectors (`LineNode`)

- **Date:** 2026-12-29
- **Status:** Active
- **Classification:** Level 2 (Standard feature, backward-compatible `LayoutIR` extension on reversible feature branch `feat/native-svg-lines-arrows`)

## 1. Problem & Goal

Diagram slides authored in `slide-generator` (such as `neo-tactile` architecture diagrams, decision gates, flowcharts, and line charts) currently place all connecting arrows inside a single `<svg data-rasterize="true">` overlay spanning the diagram stage. During Stage 5 (`scripts/extract-dom.ts`), every `<svg>` is screenshotted into one flat transparent PNG `image` node. In PowerPoint and Google Slides, users cannot select, recolor, resize, or reposition individual arrows — clicking any arrow drags the entire rasterized layer as one locked picture.

This feature introduces a first-class native `line` node (`LineNode`) across `LayoutIR`, DOM extraction, PowerPoint compilation, and Google Slides compilation:
1. Pure connector and line-chart `<svg>` layers (composed of straight `<line>`, `<polyline>`, straight-segment open `<path>`, endpoint triangle `<polygon>` / `<marker>` arrowheads, and optional opaque `<circle>` data markers) are decomposed directly into individual native editable `line` (and circular `shape`) nodes with zero raster PNG fallback.
2. Complex illustration, gauge, curved, translucent, or explicitly forced raster `<svg>` elements (`data-rasterize="force"`, `<rect>`, curved paths, semi-transparent strokes/fills, standalone polygons) continue to rasterize into isolated transparent PNGs with zero regression.
3. PowerPoint compiles straight 2-point lines/arrows to native `ShapeType.line` (`<a:prstGeom prst="line">` with exact `flipH`/`flipV`, `dashType`, `beginArrowType`, `endArrowType`) and non-collinear multi-point polylines/elbow connectors to native `ShapeType.custGeom` freeform open paths with native arrowheads.
4. Google Slides compiles `line` nodes to native `createLine` (`category: "STRAIGHT"`) + `updateLineProperties` (`lineFill`, `weight`, `dashStyle`, `startArrow`, `endArrow`), emitting chained segments for multi-point polylines.

## 2. Recorded Assumptions

Because `.paddlr.json` is absent (`pauseOnAmbiguity=false`):
1. **Backward-compatible `LayoutIR` extension:** Adding `"line"` to `LayoutNodeSchema` preserves 100% compatibility with existing `layout_ir.json` artifacts containing only `shape`, `text`, `image`, and `table`.
2. **Automatic upgrade for existing diagram SVGs:** Connector-only SVGs carrying `data-rasterize="true"` (the existing convention in `fixtures/neo_tactile_showcase.html` and user decks) automatically upgrade to native `line` extraction when every visible primitive satisfies the pure-vector eligibility predicate. Authors who explicitly want a PNG snapshot of a pure-line SVG can set `data-rasterize="force"`.
3. **Zero regression on illustrations & gauges:** Any `<svg>` containing `<rect>`, `<ellipse>`, `<text>`, `<image>`, `<use>`, `<filter>`, `<clipPath>`, `<mask>`, `<linearGradient>`, `<radialGradient>`, curved/closed `<path>` (`C/S/Q/T/A/Z`), semi-transparent strokes/fills (`opacity < 0.99`), unmatched `<polygon>`s, or zero line primitives remains rasterized as PNG.
4. **English-only repository artifacts:** All code, schemas, docs, specs, plans, and tests adhere to the repository's English-only audit test.

## 3. Data Contract (`LineNode`)

Added to `scripts/lib/schemas.ts` and `schemas/layout-ir.schema.json`:
- `type`: `"line"`
- `id`, `z_index`, `x`, `y`, `w`, `h` (bounding box in 1280×720 canvas px; `w` or `h` may be `0` for vertical/horizontal lines)
- `x1`, `y1`, `x2`, `y2`: finite directed start and end coordinates in canvas px
- `points?`: optional array of `{ x, y }` (`min(2)`) for multi-segment polylines / elbow paths
- `stroke_color`: `#RRGGBB` hex string
- `stroke_width_px`: positive finite number
- `dash_style?`: `"solid" | "dashed" | "dotted"` (omitted when solid)
- `begin_arrow?`, `end_arrow?`: `"none" | "triangle" | "arrow" | "stealth" | "diamond" | "oval"` (omitted when none)

## 4. Acceptance Criteria

1. `npm run typecheck` exits `0`.
2. `npm test` exits `0` with all existing tests passing (including `mission-brief`, `pastel-pop`, `field-notes`, `neo-tactile`, SVG isolation, and English-only skill audit) plus new unit & E2E tests covering `LineNode` schema validation, pure SVG vector extraction (straight arrows, all directions, dashed elbow paths, `<marker>` arrows, line-chart circles, complex-SVG raster fallback), PPTX OOXML line/arrow/`custGeom` compilation, and Google Slides `createLine`/`updateLineProperties` generation.
3. `npx tsx scripts/install-skill.ts --no-fonts` syncs updated runtime files cleanly into `.agents/skills/slide-generator/`.
4. Re-extracting and recompiling `workspace/ai-infra-moving-to-rust/presentation.pptx` replaces all 9 diagram arrow/chart SVG PNGs with individually selectable native PowerPoint `line` / `custGeom` arrows (`<a:tailEnd type="triangle"/>`) and circular marker shapes, verified directly in OOXML and Playwright QA (`overflow_slides: []`).
