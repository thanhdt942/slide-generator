# HTML & CSS Rules for Editable Slides

Read this document in **Stage 3** before authoring `deck.html`. Every slide must follow these rules so Playwright extracts exact geometry into `LayoutIR` and compiles cleanly to PowerPoint and Google Slides.

## 1. Mandatory Slide Frame (`1280x720px`) & Template CSS

Generate the active template's resolved `:root` tokens and component classes first, then embed them inside `<style>` in `deck.html`:

```bash
npx tsx scripts/templates.ts css --plan ./workspace/<slug>/plan.json --out ./workspace/<slug>/template.css
```

Stack slides vertically inside `<body>`, each wrapped in `<section class="slide-container" data-slide-index="N">`:

```css
.slide-container {
  width: 1280px;
  height: 720px;
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}
```

- Never alter the `1280px x 720px` dimensions of `.slide-container`.
- Always set `data-slide-index="1"`, `data-slide-index="2"`, ... matching the order in `plan.json`.
- Declare an explicit `background-color` directly on each `.slide-container` (or role-specific template class).

## 2. Supported Tactile Primitives

The DOM extractor (`scripts/extract-dom.ts`) and both compilers natively preserve:

| CSS Feature | How It Compiles |
|---|---|
| **Zero-blur offset `box-shadow`** (e.g. `6px 6px 0 0 #EE7621`) | Emitted as a crisp, flat, editable `shape` node immediately behind the host element in paint order. |
| **Slide `background-image` patterns** (e.g. dot grid `radial-gradient`, ruled grid) | Rasterized once per unique style signature with descendants hidden and written to `SlideIR.background_image` (locked slide background in PPTX and Google Slides). |
| **Exact `border-radius` (circles & pills)** | Equal-sided fully rounded boxes emit `ellipse` / `ELLIPSE`; rectangles with `border-radius >= 2px` emit exact clamped `rectRadius` in PowerPoint (including full capsules). |
| **`dashed` and `dotted` 4-sided borders** | Preserved via `ShapeNode.border_style` (`dashType` in PPTX, `outline.dashStyle` in Google Slides). |
| **Inline styled `<span>`, `<a href>`, & `font-style: italic`** | Inline spans differing in `color`, `font-weight`, `font-style`, `font-family`, or external `<a href="https://...">` / `mailto:` links emit `TextNode.runs` (multi-run PPTX `addText` with clickable hyperlinks and Google Slides `FIXED_RANGE` `updateTextStyle` with `link`). |
| **Translucent `rgba(...)` fills/borders & CSS `opacity`** | Effective alpha (`(0, 1)`) is preserved as `fill_alpha` / `border_alpha` / `alpha` / `stroke_alpha`, compiling to native PowerPoint `transparency` and Google Slides `solidFill.alpha`. |
| **CSS `line-height`** | Extracted as `line_height_px` and compiled to exact point line spacing (`<a:lnSpc><a:spcPts>`) in PowerPoint and proportional `ParagraphStyle.lineSpacing` in Google Slides. |
| **Inline `<mark>` highlighter** (borderless, shadowless, `border-radius < 2px`) | Collapses into the parent `TextNode.runs[]` with `background_color`, keeping the heading as one editable text box (`<a:highlight>` in PPTX, `TextStyle.backgroundColor` in Google Slides). Inline `<span>` badges with backgrounds stay split as shape + text. |
| **Pure `transform: rotate(...)` on shapes & text** (block / `inline-block`) | Extracts unrotated `(x, y, w, h)` anchored at the visual center plus normalized `rotation_deg` (`(-180, 180]`), compiling to native `rotate` in PPTX and a centered 2D affine matrix in Google Slides. |
| **CSS `filter` on `<img>`** (e.g. `grayscale(100%) contrast(1.06)`) | Automatically rasterizes visible, loaded, non-empty filtered `<img>` elements in isolation so toning and `object-fit: cover` framing export cleanly while overlapping HTML text remains editable. |
| **Borderless, merged, & custom-width `<table>`** (`table-layout: fixed`, `<colgroup>`, `colspan`/`rowspan`, `text-align`, `border: none`, `padding`) | Extracts rendered `col_widths_px`, `row_heights_px`, merged `col_span`/`row_span`, per-cell `align`, border visibility (`border_color: null` / `border_width_px: 0`), averaged cell padding, and `font_family`, compiling to proportional native tables (PowerPoint preserves merged cells, cell alignment, exact cell padding, and row heights; Google Slides emits `mergeTableCells` and per-cell `updateParagraphStyle`, enforces a 32 pt minimum column width, treats row heights as `minRowHeight` floors, and has no cell-padding API). |
| **Pure connector & line-chart `<svg>`** (`<line>`, `<polyline>`, straight `<path>`, endpoint triangle `<polygon>` / `<marker>`, small `<circle>` dots) | Automatically decomposed into individually editable native `line` (and circular `shape`) nodes — straight lines/arrows compile to native PowerPoint `ShapeType.line` and Google Slides `createLine`, and multi-point elbow/chart polylines compile to open `custGeom` freeform paths in PPTX (chained segments in Google Slides) with native arrowheads and dash styles. Use `data-rasterize="force"` to opt out and keep a PNG snapshot. |

## 3. Forbidden CSS Properties & Valid Alternatives

The properties below **cannot map** to natively editable PowerPoint or Google Slides primitives and are prohibited:

| Forbidden | Reason | Valid Alternative |
|---|---|---|
| Blurred or `inset` `box-shadow` (`blur > 0`) | Soft blur shadows are skipped during extraction | Zero-blur offset `box-shadow: 6px 6px 0 0 var(--sg-ink)` or hairline border |
| `backdrop-filter` | No native slide background blur | Solid `surface` or tinted fill + border |
| `clip-path` | Shape compiler supports rectangles, rounded rectangles, and ellipses | Use `border-radius` or rasterize via `<svg data-rasterize="true">` |
| `transform: skew(...)`, `perspective(...)`, or rotated `<img>` / `<table>` | Non-orthogonal skew and rotated images/tables are not preserved natively | Keep shapes/text to pure `transform: rotate(...)` (block/`inline-block`), or rasterize complex graphics via `<svg data-rasterize="true">` |
| `linear-gradient` on text (`background-clip: text`) | Native text runs only support solid fill colors | Use solid `primary` or `accent` text color |
| `position: fixed`, `position: sticky` | Breaks slide-relative coordinates | Use Flexbox, CSS Grid, or `position: absolute` scoped inside `.slide-container` |
| `animation`, `transition`, `@keyframes` | Produces non-deterministic DOM snapshots | Keep layouts static (use `reveal_group` across consecutive slides for step builds) |
| `<script>` / JavaScript | Dynamic layout scripts do not belong in `deck.html` (Stage 6 `compile-html.ts` injects the interactive player into `presentation.html` automatically) | Author pure static HTML/CSS in `deck.html` |

## 4. SVG & Chart Rules

1. **Column and bar charts (`data_bar_chart`):**
   - Build bars using Flexbox `<div>` elements with explicit `background-color` so each bar compiles into an editable native **Shape**.
2. **Connectors, arrows, charts, and complex graphics using `<svg>`:**
   - **Arrows, straight/elbow connectors, and line charts:** Author with `<line>`, `<polyline>`, or straight-segment `<path>` (`M`/`L`/`H`/`V`) plus matching endpoint triangle `<polygon>`s or `<marker>` arrowheads (and small `<circle>` dots for chart points). `extract-dom.ts` automatically decomposes these pure connector SVGs into individually editable native PowerPoint/Google Slides `line` arrows and circular shapes instead of rasterizing them as one flat PNG.
   - **Complex graphics (curves, arcs, Venn diagrams, radial gauges, custom icons):** Add `data-rasterize="true"` (or `data-rasterize="force"` for pure-line artwork that should remain a single image) to rasterize in isolation.
   - **NEVER place `<text>` inside `<svg>`** because text baked into a rasterized PNG is uneditable. Always render text labels with HTML elements (`<span>`, `<p>`, `<div>`) outside the `<svg>`.
   - `extract-dom.ts` isolates each rasterized `<svg>` before taking its transparent screenshot, so HTML labels positioned over an SVG stay editable without being baked into the PNG.
   - Declare explicit `width` and `height` attributes on `<svg>` to lock bounding-box dimensions.

## 5. Typography, Whitespace & DOM Hygiene

- **Font sizes:** Keep main body copy legible (`16px–21px` typical, `18px+` for `clean-minimal`), slide titles `32px–44px` (prefer crisp single-line titles of 5–10 words), and small chrome elements (citations, slide numbers `12px–15px`, compact progress pills in `neo-tactile`) within their template stylesheet definitions.
- **Default slide numbers:** Render the active template's slide-number element (`.cm-slide-num`, `.fn-slide-num`, `.mb-footer-num`/`.mb-slide-num--dark`, `.nt-slide-num`, or `.pp-slide-num`) in `N / Total` format on every non-cover slide by default unless `design_system.chrome.show_slide_number` is `false`. Always omit slide numbers on `cover` slides, and wrap the text cleanly in a single `<span>` or `<p>` so it extracts as one editable text box.
- **Whitespace & selective framing:** Target **40%–55% open canvas whitespace** on content slides (using generous outer padding such as `44px 72px 58px 72px` and open gaps between regions); leave breathing room (`6px–8px` right/bottom padding inside card rows) for hard offset shadows so shadows stay inside `.slide-container`. Avoid wrapping every minor label, question, or lane in a bordered box — keep borders/shadows on the 1–2 focal hero elements per slide, keep diagram nodes to 2–4 word labels without embedded mini-paragraphs, and omit bottom takeaway banners when the headline already delivers the takeaway.
- **DOM hygiene for `extract-dom.ts`:**
  - Only apply `background-color`, `border`, or `box-shadow` to elements that should render as shapes. Avoid redundant backgrounds on invisible layout wrappers.
  - Use semantic `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, and `<td>` markup for standard grid tables (in `neo-tactile`, card-based bridge tables or pill matrices may also use flex rows when custom circular badges sit between cells).
  - Give every `<img>` explicit `width` and `height` plus `object-fit: cover` or `object-fit: contain`.
  - Never inject visible text or meaningful bullets via CSS pseudo-elements (`::before`, `::after`) because the DOM walker reads real DOM nodes; use real text characters or `<div>` elements instead.
