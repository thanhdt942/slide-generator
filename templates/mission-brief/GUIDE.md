# Template Guide: `mission-brief` (Mission Brief)

A photo-free, Swiss-technical operational brief template built for go-to-market plans, product launches, quarterly rollouts, executive readouts, and readiness reviews. It differs structurally from `clean-minimal` (rounded hairline cards), `field-notes` (card-free warm paper, tilted tape tags, monochrome photos), and `neo-tactile` (dot-grid canvas, thick borders, hard offset shadows, pill chrome), while keeping color palettes independently swappable (`midnight-signal`, any sibling preset, or any custom 7-role palette).

## 1. Visual Grammar & Chrome Rules

- **Flat tonal-block grammar (`tonal_block`, `0px` radius, `0px` border, `0px` shadow):** Never wrap content in rounded cards, 4-sided card borders, drop shadows, or pill badges. Group content using flat solid `dark_ground` anchor blocks (`.mb-anchor`), flat pale `tint_primary` panels (`.mb-panel`), crisp gutters, and razor-sharp rectangular signal bars (`.mb-signal-h`, `.mb-signal-v`).
- **Top-rail + minimal-counter chrome (`editorial_bar` + `minimal_counter`):**
  - Every light content slide opens with a full-width `14px` `.mb-top-rail` element flush with the top edge of `.slide-container`, followed by `.mb-inner` containing a bare bold `.mb-title` (no eyebrow pill above it).
  - Every light content slide closes with `.mb-footer` (`1px` top hairline rule, one single editable `.mb-footer-meta` line with uppercase slash-separated tokens such as `BRAND   /   TOPIC   /   2027`, and a bare bold `.mb-footer-num` slide counter on the right, e.g. `2 / 12` or `2`). On dark non-cover slides (dark `section_divider` or `decision_gate_closing`), render `<p class="mb-slide-num--dark">12 / 12</p>` at the bottom-right by default (omit on `cover` or when `design_system.chrome.show_slide_number` is `false`).
- **Dark bookend polarity (`dark_roles: ["cover", "closing"]`):**
  - Cover (`orbital_cover`) and closing (`decision_gate_closing`) slides sit on solid `dark_ground` with no top rail or light footer bar.
  - Content slides sit on solid `ground` (zero dot grid). Optional `section_divider` slides support both light (`.mb-top-rail` + `.mb-inner`) and dark (`.mb-slide--dark.mb-slide--divider-dark`) polarity.
- **Single-family geometric-humanist typography:** `Be Vietnam Pro` (bundled static TTFs in `assets/fonts/bevietnampro/`, full Latin + Vietnamese support) carries ExtraBold (`800`) / Bold (`700`) tight-tracked headings and Regular (`400`) body copy. `JetBrains Mono` is reserved for optional tabular indices or codes.
- **Borderless native tables (`.mb-table`):** Use semantic `<table>` with `table-layout: fixed`, explicit `<colgroup><col style="width: ...%">` column widths, `border: none`, dark `<thead>`, bold first column, and alternating `ground` / `tint_primary` rows. `extract-dom.ts` and `compile-pptx.ts` preserve borderless rendering, proportional column widths, row heights, font family, and cell padding natively; `compile-gslides.ts` preserves transparent borders, font family, vertical centering, proportional column widths (rebalanced to the Google Slides API 32 pt minimum), and `minRowHeight` floors (the Google Slides API has no cell-padding property).
- **Flush-paired native grouped bars (`.mb-chart`):** Build vertical column pairs with Flexbox `<div>` elements (`.mb-bar` and `.mb-bar--accent`, `0px` gap inside each pair) inside a fixed `300px` `.mb-chart-plot` height so every bar compiles to an editable native rectangle (`height = (value / max) * 300px`). Keep `.mb-gridline` rules at `z-index: 0` behind `.mb-chart-bars` (`z-index: 1`), and position `.mb-ytick` labels directly on each horizontal gridline (`top = lineY - 9px`).
- **Token-colored radial SVG instruments (`radial_gauge`):** Author the cover orbital arc, radar target dial, quarter-pie milestone dials, and closing bracketed checkmark seal as inline `<svg data-rasterize="true">` strictly bounded within `1280x720` (use `viewBox` clipping for edge bleed rather than negative offsets so QA reports zero overflow). Reference `var(--sg-*)` custom properties inside SVG `fill` / `stroke` attributes (use `var(--mb-signal)` for signal wedges, arcs, and checkmarks so light and dark slides resolve to `--sg-accent-on-light` and `--sg-accent-on-dark` respectively), include a full-bleed `<rect fill="var(--sg-ground)"/>` behind light-ground dials to prevent subpixel alpha fringing in LibreOffice, and never put `<text>` inside `<svg>`.
- **Cross-palette note:** Any curated preset or custom 7-role palette can drive `mission-brief` (all tonal blocks, signal bars, and inline SVGs recolor automatically). `.slide-container` sets `--mb-signal: var(--sg-accent-on-light)` (keeping dark custom accents legible on light `ground`, promoting bright `primary` on dark-accent presets such as `broadside` and `swiss-modern`, and falling back to dark `primary`/`ink` on neon presets such as `acid-lime`), while `.mb-slide--dark` and `.mb-anchor` override `--mb-signal: var(--sg-accent-on-dark)`.

## 2. Presentation & Storytelling Cadence

1. **Direct operational voice:** Lead with concrete time horizons, counts, targets, and decision questions (*The first 90 days*, *Which regions qualify for pilot?*, *Ready to launch?*).
2. **Zero bullet dots, zero status pills:** Replace bullets with stacked unboxed `.mb-criteria` blocks, borderless `.mb-table` rows, flat tonal columns, or horizontal `.mb-timeline` gauges. Write table statuses as plain words (`Ready`, `Pending`).
3. **Surgical accent restraint:** Spend the signal accent on one focal cue per slide — the bottom-line KPI, the radar sweep quadrant, the winning 2×2 cell's top stripe, milestone completion wedges, the secondary conversion bar series, or the HOLD/GO vertical bars.
4. **Canonical 9-slide arc:** Dark orbital cover → Thesis + 3 stacked KPIs → Qualification criteria + radar dial → Audience zebra table → 2×2 positioning matrix → 4-dial countdown timeline → Grouped bar chart + KPI spotlight → Readiness checklist zebra table → Dark HOLD/GO closing gate.
5. **No consecutive duplicate layouts:** Separate repeated `zebra_table` slides with matrix, timeline, or chart slides. Use companion layouts (`section_divider`, `agenda_rail`, `three_col_tonal`, `two_col_signal`, `kpi_band_summary`) for longer 10–20 slide decks.

## 3. Complete Layout Catalog (13 Layouts)

| Category | `layout_type` | Roles | Structural Composition |
|---|---|---|---|
| Opener | `orbital_cover` | `cover` | `.mb-slide--dark.mb-slide--cover`: left `.mb-brand-row` (`.mb-signal-h` + `.mb-brand-name`), giant 2–4 line `.mb-title--cover`, `.mb-cover-subtitle`; right `700x720` edge-bleed `.mb-cover-art` orbital dial SVG. |
| Data | `anchor_kpi_stack` | `content` | `.mb-split--anchor`: left `504px` `.mb-anchor.mb-anchor--hero` (bold thesis + supporting copy); right `.mb-kpi-stack` with 3 unboxed `.mb-kpi` blocks (bottom KPI uses `.mb-kpi-value--accent`). |
| Diagram | `criteria_dial_split` | `content` | `.mb-split--criteria`: left `.mb-criteria-list` (3 stacked `.mb-criteria` blocks); right `.mb-dial-stage` holding a centered `420x420` radial radar-sweep target dial SVG. |
| Reference | `zebra_table` | `content` | `.mb-table-wrap`: full-width `.mb-table` with `<colgroup>` widths, dark `<thead>`, bold first column, alternating `ground` / `tint_primary` rows (add `.mb-table--compact` for 5+ rows). |
| Comparison | `positioning_matrix_2x2` | `content` | `.mb-matrix`: uppercase `.mb-matrix-col-hdr` labels (featured column adds `.mb-signal-h.mb-signal-h--full`), bold `.mb-matrix-row-label` axes, 3 pale `.mb-matrix-cell` quadrants + 1 `.mb-matrix-cell--featured`. |
| Process | `dial_timeline` | `content` | `.mb-header` with `.mb-lead`; `.mb-timeline` with `.mb-timeline-track` (`.mb-timeline-line` behind 4 progressive `116x116` quarter-pie SVG dials) and 4 left-aligned `.mb-timeline-col` columns. |
| Data | `grouped_bar_spotlight` | `content` | `.mb-split--chart`: left `.mb-chart-pane` (`.mb-kicker`, `.mb-chart-legend`, `300px` `.mb-chart-plot` with `.mb-gridline` and flush-paired `.mb-bar` / `.mb-bar--accent`); right `396px` `.mb-panel.mb-panel--spotlight`. |
| Opener | `decision_gate_closing` | `closing` | `.mb-slide--dark.mb-slide--closing`: left `.mb-kicker`, `.mb-title--closing`, 2 `.mb-gate` rows (`.mb-signal-v` + `.mb-gate-label` + `.mb-gate-desc`), optional `.mb-credit`; right `420x420` bracketed checkmark seal SVG. |
| Navigation | `section_divider` | `divider` | Light (`.mb-top-rail` + `.mb-inner` + `.mb-slide--divider-body` + `.mb-footer`) or dark (`.mb-slide--dark.mb-slide--divider-dark`) with `.mb-brand-row`, `.mb-title--divider`, and `.mb-cover-subtitle`. |
| Navigation | `agenda_rail` | `content` | `.mb-split--anchor`: left `420px` `.mb-anchor.mb-anchor--compact` (signal bar + objective); right `.mb-agenda-list` with 4–5 alternating `.mb-agenda-row` / `.mb-agenda-row--tint` rows. |
| Grid | `three_col_tonal` | `content` | `.mb-cols-3`: three `.mb-col-slot` columns pairing `.mb-col-slot.mb-col-slot--plain` + `.mb-panel.mb-panel--col` with one focal `.mb-col-slot` featuring `.mb-signal-h.mb-signal-h--full` + `.mb-anchor.mb-anchor--col`. |
| Comparison | `two_col_signal` | `content` | `.mb-cols-2`: two `.mb-signal-col` columns, each with `.mb-signal-col-hdr` (`.mb-signal-v.mb-signal-v--sm` or `.mb-signal-v.mb-signal-v--sm.mb-signal-v--ink` + `.mb-signal-col-title`) and stacked `.mb-criteria` blocks. |
| Data | `kpi_band_summary` | `content` | `.mb-kpi-band-wrap`: `.mb-kpi-grid` of 3–4 `.mb-col-slot.mb-col-slot--plain` + `.mb-panel.mb-panel--kpi` tiles (optional focal `.mb-col-slot` with `.mb-signal-h.mb-signal-h--full` + `.mb-anchor.mb-anchor--kpi`) above a full-width `.mb-anchor.mb-anchor--band` strip. |

## 4. Generating CSS & Swapping Palettes

```bash
# Default Midnight & Signal Orange palette or plan-specified override
npx tsx scripts/templates.ts css --plan ./workspace/<slug>/plan.json

# Keep the exact mission-brief layout grammar with a different palette preset
npx tsx scripts/templates.ts css --template mission-brief --palette strategic-indigo
npx tsx scripts/templates.ts css --template mission-brief --palette broadside
npx tsx scripts/templates.ts css --template mission-brief --palette modern-tech-blue
```

## 5. Key Markup Snippets

### Light Content Slide Shell (`anchor_kpi_stack`)

```html
<section class="slide-container" data-slide-index="2">
  <div class="mb-top-rail"></div>
  <div class="mb-inner">
    <div class="mb-header">
      <h2 class="mb-title">The first 90 days</h2>
    </div>
    <div class="mb-body">
      <div class="mb-split--anchor">
        <div class="mb-anchor mb-anchor--hero">
          <p class="mb-anchor-statement">Teams dispatch late jobs without manual phone loops.</p>
          <p class="mb-anchor-body">Run a 14-day pilot at one site before signing an annual plan.</p>
        </div>
        <div class="mb-kpi-stack">
          <div class="mb-kpi"><p class="mb-kpi-value">240</p><p class="mb-kpi-label">Qualified accounts</p></div>
          <div class="mb-kpi"><p class="mb-kpi-value">$720K</p><p class="mb-kpi-label">Pipeline at $15K per site</p></div>
          <div class="mb-kpi"><p class="mb-kpi-value mb-kpi-value--accent">$180K</p><p class="mb-kpi-label">New annual recurring revenue</p></div>
        </div>
      </div>
    </div>
    <div class="mb-footer">
      <p class="mb-footer-meta">NORTHSTAR   /   FIELD LAUNCH   /   2027</p>
      <p class="mb-footer-num">2</p>
    </div>
  </div>
</section>
```

### Borderless Zebra Table (`zebra_table`)

```html
<table class="mb-table">
  <colgroup>
    <col style="width: 18%;">
    <col style="width: 24%;">
    <col style="width: 42%;">
    <col style="width: 16%;">
  </colgroup>
  <thead>
    <tr><th>Owner</th><th>Material</th><th>Acceptance check</th><th>Status</th></tr>
  </thead>
  <tbody>
    <tr><td>Sales lead</td><td>Discovery guide</td><td>Qualify a site in one call</td><td>Ready</td></tr>
    <tr><td>Product</td><td>Pilot sandbox</td><td>Resolve a schedule clash</td><td>Pending</td></tr>
  </tbody>
</table>
```

### Dark Decision Gate Closing (`decision_gate_closing`)

```html
<section class="slide-container mb-slide--dark mb-slide--closing" data-slide-index="12">
  <div class="mb-closing-main">
    <div class="mb-closing-head">
      <p class="mb-kicker">MARCH 31, 2027   /   LAUNCH REVIEW</p>
      <h2 class="mb-title mb-title--closing">Ready to<br>launch?</h2>
    </div>
    <div class="mb-gate-list">
      <div class="mb-gate">
        <div class="mb-signal-v"></div>
        <p class="mb-gate-label">HOLD</p>
        <p class="mb-gate-desc">Keep sign-ups paused until two teams finish the walkthrough unassisted.</p>
      </div>
      <div class="mb-gate">
        <div class="mb-signal-v"></div>
        <p class="mb-gate-label">GO</p>
        <p class="mb-gate-desc">If both pass, the launch lead opens regional onboarding on April 1.</p>
      </div>
    </div>
    <p class="mb-credit">Northstar Operations Group — Internal Readiness Brief</p>
  </div>
  <div class="mb-closing-visual">
    <!-- Insert 420x420 inline <svg class="mb-dial" data-rasterize="true"> from fixtures/mission_brief_showcase.html -->
  </div>
</section>
```

See `fixtures/mission_brief_showcase.html` for a complete offline 12-slide showcase deck containing all copy-ready, token-colored inline SVG dial instruments (orbital cover, radar sweep, 25/50/75/100% quarter-pie milestone dials, and bracketed checkmark seal).
