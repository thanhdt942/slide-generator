# Data Schemas Reference

This document summarizes the 5 JSON contracts in the `slide-generator` pipeline.
Authoritative runtime Zod validators live in `scripts/lib/schemas.ts`, paired with Draft 2020-12 JSON Schemas in `schemas/`.

| File | Zod Schema (`scripts/lib/schemas.ts`) | JSON Schema (`schemas/`) | Produced / Used At |
|---|---|---|---|
| `templates/<id>/template.json` | `TemplateManifestSchema` | `schemas/template.schema.json` | Stages 1 & 3 |
| `plan.json` | `DeckPlanSchema` | `schemas/plan.schema.json` | Stage 1 |
| `assets.json` | `AssetsManifestSchema` | `schemas/assets.schema.json` | Stage 2 |
| `qa/qa_report.json` | `QaReportSchema` | `schemas/qa-report.schema.json` | Stage 4 |
| `layout_ir.json` | `LayoutIRSchema` | `schemas/layout-ir.schema.json` | Stage 5 |

---

## 1. `plan.json` (`DeckPlanSchema`)

```json
{
  "meta": {
    "title": "AI Growth Strategy 2026",
    "language": "en",
    "total_slides": 2
  },
  "design_system": {
    "template": "clean-minimal",
    "palette_preset": "modern-tech-blue",
    "palette": {
      "ground": "#F8FAFC",
      "surface": "#FFFFFF",
      "dark_ground": "#0F172A",
      "primary": "#2563EB",
      "accent": "#0EA5E9",
      "text_primary": "#0F172A",
      "text_muted": "#475569"
    },
    "fonts": {
      "heading": "Inter",
      "body": "Inter",
      "mono": "JetBrains Mono"
    },
    "chrome": {
      "brand_label": "ACME",
      "sections": ["OPEN", "I", "II"],
      "show_progress": true,
      "show_slide_number": true
    }
  },
  "slides": [
    {
      "index": 1,
      "role": "cover",
      "layout_type": "hero_cover",
      "title": "AI Growth Strategy 2026",
      "subtitle": "Operational rollout roadmap across core teams",
      "key_points": [],
      "speaker_notes": "Introduce business context and meeting objectives."
    },
    {
      "index": 2,
      "role": "content",
      "layout_type": "split_image_text",
      "title": "Automation cuts processing time by 42%",
      "key_points": [
        "Standardize input records before model training",
        "Keep human review gates on high-risk decisions"
      ],
      "image_need": {
        "slot_id": "slide_2_hero",
        "query": "modern analytics team office minimal",
        "local_path": "./screenshots/dashboard.png",
        "aspect_ratio": "16:9",
        "style": "photo"
      },
      "speaker_notes": "Highlight Q3 pilot throughput gains."
    }
  ]
}
```

---

## 2. `assets.json` (`AssetsManifestSchema`)

Each item in `assets` is a discriminated union keyed on `status`:
- `"status": "ok"` requires a verified `url` (or `file://` URI for local files), plus optional `local_path` (populated when `--download` / `--assets-dir` caches the image locally or when resolved from `image_need.local_path`) and `provider` (`"local"`, `"unsplash"`, `"pexels"`, or `"wikimedia"`).
- `"status": "failed"` requires a `reason` so the agent falls back to a non-image layout in Stage 3.

```json
{
  "generated_at": "2026-12-14T09:00:00.000Z",
  "provider": "mixed",
  "assets": [
    {
      "slot_id": "slide_2_hero",
      "slide_index": 2,
      "query": "modern analytics team office minimal",
      "status": "ok",
      "url": "https://images.unsplash.com/photo-example",
      "local_path": "workspace/demo/assets/slide_2_hero.jpg",
      "provider": "unsplash",
      "alt": "Analytics team working",
      "credit": "Photo by Jane Doe on Unsplash"
    },
    {
      "slot_id": "slide_5_visual",
      "slide_index": 5,
      "query": "quantum factory floor",
      "status": "failed",
      "reason": "UNSPLASH_ACCESS_KEY is not configured"
    }
  ]
}
```

---

## 3. `qa_report.json` (`QaReportSchema`)

```json
{
  "total_slides": 3,
  "overflow_slides": [],
  "screenshots": [
    "qa/slide_01.png",
    "qa/slide_02.png",
    "qa/slide_03.png"
  ],
  "details": [
    {
      "slide_index": 1,
      "overflow": false,
      "scroll_width": 1280,
      "client_width": 1280,
      "scroll_height": 720,
      "client_height": 720,
      "overflowing_children": 0,
      "estimated_whitespace_pct": 52
    }
  ],
  "issues": [],
  "warnings": []
}
```

Optional per-slide diagnostic fields (`overflow_details`, `broken_images`, `svg_text_count`, `chrome_overlaps`, `css_warnings`) and top-level `checked_slides` (when `--slides` partial QA is used) and `failed_fonts` appear whenever applicable.

---

## 4. `layout_ir.json` (`LayoutIRSchema`)

Uses a fixed `canvas: { width_px: 1280, height_px: 720 }` plus optional `meta: { title?, author?, language? }`. Each slide carries `background_color` (`#RRGGBB`), optional `background_image` (cached raster PNG path for patterned canvases), optional `speaker_notes` (compiled to PowerPoint notes slides and Google Slides speaker notes), and paint-order `elements` (ascending `z_index`) across 5 node types:

1. **`shape`**: `{ id, type: "shape", z_index, x, y, w, h, fill_color, fill_alpha?, border_color, border_alpha?, border_width_px, border_radius_px, border_style?, rotation_deg? }`
2. **`text`**: `{ id, type: "text", z_index, x, y, w, h, text, font_family, font_size_px, font_weight, color, alpha?, align, line_height_px, italic?, rotation_deg?, href?, runs? }` (each run supports `{ text, color?, alpha?, background_color?, font_weight?, italic?, font_family?, href? }`)
3. **`image`**: `{ id, type: "image", z_index, x, y, w, h, src, object_fit }`
4. **`table`**: `{ id, type: "table", z_index, x, y, w, h, rows, cols, cells: [{ row, col, text, fill_color, fill_alpha?, text_color, font_size_px, bold, font_family?, col_span?, row_span?, align? }], col_widths_px?, row_heights_px?, border_color?, border_width_px?, cell_padding_x_px?, cell_padding_y_px? }` (when present, `col_widths_px` and `row_heights_px` must match `cols` and `rows` lengths; `col_span` / `row_span` emit native merged cells in PPTX and Google Slides; `border_color: null` or `border_width_px: 0` emits a borderless native table; providing only `border_color` or only `border_width_px` defaults the omitted half to `0.5pt` / `#CBD5E1` in PPTX or updates only that field in Google Slides; `cell_padding_*_px` applies to PPTX only)
5. **`line`**: `{ id, type: "line", z_index, x, y, w, h, x1, y1, x2, y2, points?: [{ x, y }], stroke_color, stroke_alpha?, stroke_width_px, dash_style?, begin_arrow?, end_arrow? }` (straight 2-point lines compile to native PowerPoint `ShapeType.line` with `flipH`/`flipV` and Google Slides `createLine`; 3+ non-collinear `points` compile to open `custGeom` freeform polylines in PPTX and chained `createLine` segments in Google Slides)

## 5. `template.json` (`TemplateManifestSchema`)

Declares a directory-based template under built-in `templates/<id>/` or any local store (`~/.slide-generator/templates/<id>/`, `<cwd>/.slide-generator/templates/<id>/`, or `SLIDE_GENERATOR_TEMPLATES_DIR`): `id` (kebab-case matching folder), `name`, `description`, `default_palette_id`, `palettes[]`, `default_fonts`, `grammar` (`canvas_pattern` enum + extensible `snake_case` `card_style` and `alternating_rhythm`, border/shadow/radius numbers), `chrome` (extensible `snake_case` style tags + `dark_roles` array allowing `[]` for all-light templates), `density`, `components[]`, `layouts[]` (each referencing declared `components[].id` entries and an extensible `snake_case` `category`), and optional `meta` (`author`, `version`, `source_origin`, `locked_palette`).
