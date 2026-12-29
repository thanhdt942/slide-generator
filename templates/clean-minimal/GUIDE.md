# Template Guide: `clean-minimal`

The default flat, high-clarity corporate presentation template. Pair it with any of its 5 built-in curated palette presets (listed in `references/design-system.md`), a sibling template's preset, or any custom 7-role palette.

## 1. Visual & Structural Grammar

- **Canvas:** Solid `ground` (`#F8FAFC` / `#FFFFFF`) on all `content` and `divider` slides.
- **Dark polarity:** Reserved exclusively for `cover` and `closing` slides (`cm-slide--dark`).
- **Cards & elevation:** Flat `surface` cards with `1px` `border_subtle` hairline borders, `12px` radius, and zero drop shadows.
- **Header:** Inline uppercase `cm-eyebrow` above a `38px` **Action Title** (states the takeaway, 10 words max).
- **Footer & slide numbers:** Compact bottom-right monospace counter (`.cm-slide-num`, e.g. `2 / 12`) rendered **by default on all non-cover slides** (omit on `cover`, use `.cm-slide-num--dark` on dark closing slides; disable only when `design_system.chrome.show_slide_number` is `false`).
- **Density:** Keep each content slide to 40–50 words max and at least 30% open whitespace. Never repeat the same `layout_type` on two consecutive slides.

## 2. Layouts (`layout_type`)

| `layout_type` | Roles | Structure & Purpose |
|---|---|---|
| `hero_cover` | `cover`, `closing` | `dark_ground` canvas, `cm-cover-badge`, `cm-accent-bar`, `48px` title, subtitle, and `cm-cover-footer`. |
| `section_divider` | `divider` | Light ground, oversized section number, `cm-accent-bar`, section title, and one short lead-in line. |
| `split_image_text` | `content` | 50/50 or 55/45 split: verified photo or rasterized SVG on one side, 2–4 concise cards/points on the other. |
| `three_card_grid` | `content` | Three equal `cm-card` panels in a row with optional `cm-kpi` stats. |
| `two_col_comparison` | `content` | Two side-by-side `cm-card` columns with `cm-card--top-primary` vs. `cm-card--top-accent`. |
| `big_stat_highlight` | `content` | 1–3 oversized `cm-kpi` numbers paired with crisp labels and impact copy. |
| `horizontal_timeline` | `content` | 3–5 chronological `cm-timeline-step` blocks connected by a horizontal `div` track. |
| `data_bar_chart` | `content` | Horizontal or vertical bars built with native Flexbox `div.cm-bar` elements. |
| `structured_table` | `content` | Semantic `table.cm-table` (max 5 cols × 6 rows) with optional bottom `cm-callout` row. |
| `quote_callout` | `content` | Highlighted `cm-callout` quote block with thick left border and clear attribution. |

## 3. Minimal HTML Skeleton

Generate the base CSS with:

```bash
npx tsx scripts/templates.ts css --plan ./workspace/<slug>/plan.json
```

Use `.slide-container.cm-slide--dark` for cover/closing and `.slide-container.cm-slide--content` for content slides:

```html
<section class="slide-container cm-slide--content" data-slide-index="2">
  <div class="cm-header">
    <div class="cm-eyebrow">PIPELINE ARCHITECTURE</div>
    <h2 class="cm-title">Automation cuts processing time by 42%</h2>
  </div>
  <div class="cm-body">
    <div class="cm-row">
      <div class="cm-card">...</div>
      <div class="cm-card">...</div>
    </div>
  </div>
  <div class="cm-slide-num"><span>2 / 12</span></div>
</section>
```
