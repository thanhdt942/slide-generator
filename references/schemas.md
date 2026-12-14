# Data Schemas Reference

Tài liệu này mô tả 4 định dạng JSON trung gian trong pipeline của `slide-generator`.
Runtime validation được định nghĩa bằng Zod tại `scripts/lib/schemas.ts`, và các JSON Schema chuẩn Draft 2020-12 tương ứng nằm trong thư mục `schemas/`.

| File trong workspace | Zod Schema (`scripts/lib/schemas.ts`) | JSON Schema (`schemas/`) | Sinh ra ở bước |
|---|---|---|---|
| `plan.json` | `DeckPlanSchema` | `schemas/plan.schema.json` | Bước 1 |
| `assets.json` | `AssetsManifestSchema` | `schemas/assets.schema.json` | Bước 2 |
| `qa/qa_report.json` | `QaReportSchema` | `schemas/qa-report.schema.json` | Bước 4 |
| `layout_ir.json` | `LayoutIRSchema` | `schemas/layout-ir.schema.json` | Bước 5 |

---

## 1. `plan.json` (`DeckPlanSchema`)

```json
{
  "meta": {
    "title": "Chiến lược AI 2026",
    "language": "vi",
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
      "heading": "Be Vietnam Pro",
      "body": "Inter",
      "mono": "JetBrains Mono"
    }
  },
  "slides": [
    {
      "index": 1,
      "role": "cover",
      "layout_type": "hero_cover",
      "title": "Chiến lược tăng trưởng bằng AI 2026",
      "subtitle": "Lộ trình triển khai cho khối vận hành",
      "key_points": [],
      "speaker_notes": "Giới thiệu bối cảnh và mục tiêu buổi họp."
    },
    {
      "index": 2,
      "role": "content",
      "layout_type": "split_image_text",
      "title": "Tự động hóa giúp giảm 42% thời gian xử lý",
      "key_points": [
        "Chuẩn hóa dữ liệu đầu vào trước khi huấn luyện",
        "Kiểm duyệt con người tại các điểm rủi ro cao"
      ],
      "image_need": {
        "slot_id": "slide_2_hero",
        "query": "modern analytics team office minimal",
        "aspect_ratio": "16:9",
        "style": "photo"
      },
      "speaker_notes": "Nhấn mạnh kết quả thử nghiệm Q3."
    }
  ]
}
```

---

## 2. `assets.json` (`AssetsManifestSchema`)

Mỗi phần tử trong `assets` là một discriminated union theo `status`:
- `"status": "ok"` bắt buộc có `url` (đã xác minh HTTP 200).
- `"status": "failed"` bắt buộc có `reason` để Agent chuyển slide đó sang layout không ảnh ở Bước 3.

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

Khung chuẩn cố định `canvas: { width_px: 1280, height_px: 720 }`. Mỗi slide chứa `background_color` (dạng `#RRGGBB`) và danh sách `elements` theo paint order (`z_index` tăng dần), gồm 4 loại node:

1. **`shape`**: `{ id, type: "shape", z_index, x, y, w, h, fill_color, border_color, border_width_px, border_radius_px }`
2. **`text`**: `{ id, type: "text", z_index, x, y, w, h, text, font_family, font_size_px, font_weight, color, align, line_height_px }`
3. **`image`**: `{ id, type: "image", z_index, x, y, w, h, src, object_fit }`
4. **`table`**: `{ id, type: "table", z_index, x, y, w, h, rows, cols, cells: [{ row, col, text, fill_color, text_color, font_size_px, bold }] }`
