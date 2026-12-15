# HTML & CSS Rules for Editable Slides

Read this document in **Stage 3** before authoring `deck.html`. Every slide must strictly follow these rules so Playwright extracts exact geometry into `LayoutIR` and compiles cleanly to PowerPoint and Google Slides.

## 1. Mandatory Slide Frame (`1280x720px`)

Stack slides vertically inside `<body>`, each wrapped in `<section class="slide-container" data-slide-index="N">`:

```css
body {
  margin: 0;
  padding: 0;
  background: #1e293b;
}

.slide-container {
  width: 1280px;
  height: 720px;
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  padding: 48px 64px;
}
```

- Never alter the `1280px x 720px` dimensions of `.slide-container`.
- Always set `data-slide-index="1"`, `data-slide-index="2"`, ... matching the order in `plan.json`.
- Declare an explicit `background-color` directly on each `.slide-container` (or role-specific slide class).

## 2. Forbidden CSS Properties & Valid Alternatives

The properties below **cannot map** to natively editable PowerPoint or Google Slides primitives and are prohibited:

| Forbidden | Reason | Valid Alternative |
|---|---|---|
| `backdrop-filter` | No native slide background blur | Solid `surface` fill + `1px solid #E2E8F0` border |
| `clip-path` | Shape compiler supports rectangles and rounded rectangles | Use `border-radius` or rasterize via `<svg data-rasterize="true">` |
| `transform: rotate(...)`, `skew(...)` | `getBoundingClientRect()` returns the rotated bounding box, breaking coordinates | Keep elements axis-aligned or group into `<svg data-rasterize="true">` |
| `linear-gradient` on text (`background-clip: text`) | Native text runs only support solid fill colors | Use solid `primary` or `accent` text color |
| `position: fixed`, `position: sticky` | Breaks slide-relative coordinates | Use Flexbox, CSS Grid, or `position: absolute` scoped inside `.slide-container` |
| `animation`, `transition`, `@keyframes` | Produces non-deterministic DOM snapshots | Keep layouts completely static |
| `<script>` / JavaScript | Dynamic layout scripts do not belong in slide HTML | Author pure static HTML/CSS |

## 3. SVG & Chart Rules

1. **Column and bar charts (`data_bar_chart`):**
   - Build bars using Flexbox `<div>` elements with explicit `background-color` so each bar compiles into an editable native **Shape**.
2. **Icons, diagrams, and illustrations using `<svg>`:**
   - Add `data-rasterize="true"` to the `<svg>` element (or wrapper to rasterize).
   - **NEVER place `<text>` inside `<svg>`** because text baked into a rasterized PNG is uneditable. Always render text labels with HTML elements (`<span>`, `<p>`, `<div>`) outside the `<svg>`.
   - Declare explicit `width` and `height` attributes on `<svg>` to lock bounding-box dimensions.

## 4. Typography, Whitespace & DOM Hygiene

- **Minimum font sizes:** `body` >= `18px`, smallest caption/footnote >= `14px`, slide titles `36px–48px`.
- **Whitespace:** Keep at least **30% open space** per slide; use `gap: 20px–28px` between layout blocks.
- **DOM hygiene for `extract-dom.ts`:**
  - Only apply `background-color` or `border` to elements that should render as shapes (cards, badges, bars, dividers). Avoid redundant backgrounds on invisible layout wrappers.
  - Use semantic `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, and `<td>` markup for `structured_table` slides rather than simulating tables with `<div>` grids.
  - Give every `<img>` explicit `width` and `height` plus `object-fit: cover` or `object-fit: contain`.
  - Never inject visible text or meaningful bullets via CSS pseudo-elements (`::before`, `::after`) because the DOM walker reads real DOM nodes; use real text characters or `<div>` elements instead.
