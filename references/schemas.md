# Data Schemas Reference

This document summarizes the 4 intermediate JSON contracts in the `slide-generator` pipeline.
Authoritative runtime Zod validators live in `scripts/lib/schemas.ts`, paired with Draft 2020-12 JSON Schemas in `schemas/`.

| Workspace File | Zod Schema (`scripts/lib/schemas.ts`) | JSON Schema (`schemas/`) | Produced At |
|---|---|---|---|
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
- `"status": "ok"` requires an HTTP 200-verified `url`.
- `"status": "failed"` requires a `reason` so the agent falls back to a non-image layout in Stage 3.

```json
{
  "generated_at": "2026-12-14T09:00:00.000Z",
  "provider": "unsplash",
  "assets": [
    {
      "slot_id": "slide_2_hero",
      "slide_index": 2,
      "query": "modern analytics team office minimal",
      "status": "ok",
      "url": "https://images.unsplash.com/photo-example",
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
      "overflowing_children": 0
    }
  ]
}
```

---

## 4. `layout_ir.json` (`LayoutIRSchema`)

Uses a fixed `canvas: { width_px: 1280, height_px: 720 }`. Each slide carries `background_color` (`#RRGGBB`) and paint-order `elements` (ascending `z_index`) across 4 node types:

1. **`shape`**: `{ id, type: "shape", z_index, x, y, w, h, fill_color, border_color, border_width_px, border_radius_px }`
2. **`text`**: `{ id, type: "text", z_index, x, y, w, h, text, font_family, font_size_px, font_weight, color, align, line_height_px }`
3. **`image`**: `{ id, type: "image", z_index, x, y, w, h, src, object_fit }`
4. **`table`**: `{ id, type: "table", z_index, x, y, w, h, rows, cols, cells: [{ row, col, text, fill_color, text_color, font_size_px, bold }] }`
