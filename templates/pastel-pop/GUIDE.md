# Pastel Pop Studio (`pastel-pop`) Template Guide

Read this guide in **Stage 1** (when selecting `design_system.template: "pastel-pop"`) and **Stage 3** (before authoring `deck.html`).

## 1. Visual Identity & Surface Grammar

`pastel-pop` is a **warm-cream and multi-pastel color-blocked editorial playbook** template. It is structurally distinct from `clean-minimal`, `field-notes`, `mission-brief`, and `neo-tactile`:

- **Warm cream canvas + rotating pastel color-blocking:** Opens on warm vanilla cream (`--sg-ground`, `#FFFAF1` in `pastel-confetti`) with deep espresso ink (`--sg-ink`, `#3C201F`), then rotates full-bleed pastel washes (`.pp-wash--blush`, `.pp-wash--lime`, `.pp-wash--ice`, `.pp-wash--sky`, `.pp-wash--lavender`, `.pp-wash--peach`) across strategy, timeline, table, takeaway, and quote slides.
- **Dual container grammar (`card_style: "pastel_panel"`):**
  - On **pastel-wash slides**, content lives inside sharp `0px`-corner cream boxes (`.pp-frame-box`, `.pp-split-box`, `.pp-table`) bordered in crisp `1.5px` ink with zero drop shadows.
  - On **cream slides**, pillar cards invert into borderless `16px`-rounded solid pastel cards (`.pp-pastel-card--blush`, `--lime`, `--peach`).
  - For **agenda clouds and contact details**, oversized cream capsule pills (`.pp-pill`) wear thick `4px` rotating pastel borders.
- **Underlined-kicker header (`header_style: "underlined_kicker"`):** Section slides lead with an uppercase bold kicker underlined directly below its text (`.pp-kicker`), followed by a large regular-weight geometric display title (`.pp-title`, `56px`, `font-weight: 400`). Data and table slides replace the kicker with a split header (`.pp-header--split`) pairing a left title and right-aligned bold 2-line subtitle.
- **Zero hardcoded hex colors:** Every background, border, pill ring, bar fill, and inline SVG uses `--sg-*` / `--pp-wash-*` CSS custom properties. On `.pp-wash--sky` (`--sg-accent`), header text uses `--sg-on-accent` so dark-accent cross-template presets (`broadside`, `swiss-modern`) automatically invert to high-contrast light text.
- **Default typography:** `Be Vietnam Pro` (`400` for large display titles, `600`/`700` for bold cover titles, body copy, and kickers) paired with `JetBrains Mono` for tabular values and slide numbers. Full English and Vietnamese diacritic support.
- **Default slide numbers (`.pp-slide-num`):** Include `<div class="pp-slide-num"><span>2 / N</span></div>` at the bottom-right of every non-cover slide by default (auto-adapting contrast on cream, pastel washes, `.pp-wash--sky`, and `.pp-slide--dark`; omit on `cover` or when `design_system.chrome.show_slide_number` is `false`).

## 2. Storytelling & Color-Blocking Cadence

1. **Vary full-bleed pastel washes:** Never place two consecutive slides on the exact same pastel wash modifier. Rotate through cream -> blush -> lime -> ice -> sky -> lavender -> peach -> split lime/cream.
2. **Respect density limits:** Titles `<= 8` words, content slides `<= 55` words, and at least `35%` open negative space. Keep corner visual tiles strictly outside the central cover/quote copy band so text never touches a frame border.
3. **Zero consecutive duplicate layouts:** Never repeat the same `layout_type` on adjacent slides. When presenting multiple strategies, separate repeated `color_block_split_box` slides with `three_pastel_cards`, `section_divider`, or `dark_statement`.
4. **Media slots accept photos or token-colored SVGs:** `.pp-media-frame` works equally well with verified Unsplash photos (`<img class="pp-media-img">`) or offline `<svg data-rasterize="true" class="pp-media-svg">` artwork containing zero `<text>` elements and using `var(--sg-*)` / `var(--pp-wash-*)` fills.

## 3. Layout Catalog (13 Layouts)

| `layout_type` | Roles | Category | Signature Structure |
|---|---|---|---|
| `collage_cover` | `cover` | `opener` | Warm cream canvas, centered brand emblem + bold stacked title + subtitle + presenter, framed by 4 corner `1.5px`-ink-bordered visual tiles. |
| `pill_cloud_agenda` | `content` | `navigation` | Warm cream canvas, underlined `AGENDA` kicker, 4 staggered rows of oversized cream capsule pills with thick `4px` pastel borders. |
| `split_pastel_media` | `content` | `media` | Full-bleed 52/48 split: left cream copy with underlined kicker + title + 2 bold paragraphs; right solid lavender/pastel panel with framed visual. |
| `snapshot_meters_chart` | `content` | `data` | Warm cream canvas, split header, full-width `1.5px`-bordered box with 3 rounded capsule progress meters + 5-star SVG gauge, bottom narrative + Flexbox horizontal bar chart. |
| `three_pastel_cards` | `content` | `grid` | Warm cream canvas, large left title, 3 equal borderless `16px`-rounded solid pastel cards (blush, lime, peach) with `01`–`03` indices. |
| `color_block_split_box` | `content` | `comparison` | Full-bleed blush/lime/pastel wash, underlined kicker + large title, single full-width `1.5px`-bordered cream box split down the center into 2 bulleted columns. |
| `pastel_timeline` | `content` | `process` | Full-bleed ice-cyan wash, large left title, horizontal `1.5px` ink line with 3 solid `28px` ink nodes above 3 sharp framed cream phase cards. |
| `pastel_data_table` | `content` | `reference` | Full-bleed sky-blue accent wash (`--sg-on-accent` header), split header, full-width `1.5px`-bordered semantic `<table>` with dark ink header and cream rows. |
| `three_framed_boxes` | `content` | `grid` | Full-bleed lavender wash, large left title, 3 equal sharp `0px`-corner framed cream boxes for concise takeaways. |
| `pastel_quote_collage` | `interstitial`, `content` | `statement` | Full-bleed peach wash, centered giant regular-weight quotation + bold attribution framed by 4 corner visual tiles with clear margins. |
| `split_pastel_closing` | `closing` | `opener` | Full-bleed 48/52 split: left olive-lime panel with framed visual; right cream panel with closing title and 3 label + thick pastel-ringed contact pills. |
| `section_divider` | `divider` | `navigation` | Full-bleed pastel wash (or `.pp-slide--dark`), thick ringed section pill, large title, ink divider bar, and 1-line prompt. |
| `dark_statement` | `interstitial`, `divider` | `statement` | Solid espresso `dark_ground` slide, top-left accent-on-dark ringed pill, giant cream thesis statement, and muted follow-up line. |

## 4. Copy-Ready HTML Recipes

### Cover (`collage_cover`)
```html
<section class="slide-container pp-slide--cover" data-slide-index="1">
  <div class="pp-media-frame pp-cover-tile pp-cover-tile--tl"><!-- img or token SVG --></div>
  <div class="pp-media-frame pp-cover-tile pp-cover-tile--tr"><!-- img or token SVG --></div>
  <div class="pp-media-frame pp-cover-tile pp-cover-tile--bl"><!-- img or token SVG --></div>
  <div class="pp-media-frame pp-cover-tile pp-cover-tile--br"><!-- img or token SVG --></div>
  <div class="pp-cover-center">
    <div class="pp-cover-brand">
      <svg data-rasterize="true" width="28" height="28" viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="12" height="12" fill="var(--pp-wash-lime)" />
        <rect x="16" y="0" width="12" height="12" fill="var(--pp-wash-lime)" />
        <rect x="0" y="16" width="12" height="12" fill="var(--pp-wash-lime)" />
        <rect x="16" y="16" width="12" height="12" fill="var(--pp-wash-lime)" />
      </svg>
      <p class="pp-cover-brand-name">Brand Studio</p>
    </div>
    <h1 class="pp-title pp-title--cover">Growth Strategy Playbook</h1>
    <p class="pp-cover-subtitle">Designed around customers, built for repeatable growth</p>
    <p class="pp-cover-author">Strategy Team · 2027</p>
  </div>
</section>
```

### Agenda (`pill_cloud_agenda`)
```html
<section class="slide-container pp-slide--content" data-slide-index="2">
  <div class="pp-header">
    <p class="pp-kicker">Agenda</p>
  </div>
  <div class="pp-pill-cloud">
    <div class="pp-pill-row"><div class="pp-pill pp-pill--lime">Why growth matters now</div></div>
    <div class="pp-pill-row">
      <div class="pp-pill pp-pill--lavender">Business snapshot</div>
      <div class="pp-pill pp-pill--ice">Growth objectives</div>
    </div>
    <div class="pp-pill-row">
      <div class="pp-pill pp-pill--peach">Growth strategies</div>
      <div class="pp-pill pp-pill--blush">Timeline</div>
    </div>
    <div class="pp-pill-row"><div class="pp-pill pp-pill--sky">Risks and mitigation</div></div>
  </div>
  <div class="pp-slide-num"><span>2 / 13</span></div>
</section>
```

### Divided Strategy Box (`color_block_split_box`)
```html
<section class="slide-container pp-slide--content pp-wash pp-wash--blush" data-slide-index="6">
  <div class="pp-header">
    <p class="pp-kicker">Growth Strategy 1</p>
    <h2 class="pp-title">Attract high-intent buyers</h2>
  </div>
  <div class="pp-split-box">
    <div class="pp-split-box-col pp-split-box-col--left">
      <h3 class="pp-box-heading">Where we focus</h3>
      <div class="pp-bullet-list">
        <p class="pp-bullet-item">• Point one stated cleanly</p>
        <p class="pp-bullet-item">• Point two stated cleanly</p>
      </div>
    </div>
    <div class="pp-split-box-col">
      <h3 class="pp-box-heading">How we execute</h3>
      <div class="pp-bullet-list">
        <p class="pp-bullet-item">• Concrete tactic one</p>
        <p class="pp-bullet-item">• Concrete tactic two</p>
      </div>
    </div>
  </div>
  <p class="pp-footer-cue">Section 03 · Growth Strategy</p>
  <div class="pp-slide-num"><span>6 / 13</span></div>
</section>
```

### Framed Data Table (`pastel_data_table`)
```html
<section class="slide-container pp-slide--content pp-wash pp-wash--sky" data-slide-index="9">
  <div class="pp-header pp-header--split">
    <h2 class="pp-title">Risks and mitigation</h2>
    <p class="pp-header-sub">Key operational risks and concrete mitigations supporting growth.</p>
  </div>
  <div class="pp-table-wrap">
    <table class="pp-table">
      <colgroup>
        <col style="width: 24%;" />
        <col style="width: 12%;" />
        <col style="width: 34%;" />
        <col style="width: 15%;" />
        <col style="width: 15%;" />
      </colgroup>
      <thead>
        <tr><th>Risk</th><th>Level</th><th>Mitigation Strategy</th><th>Owner</th><th>Cadence</th></tr>
      </thead>
      <tbody>
        <tr><td class="pp-td-strong">Seasonal demand dip</td><td>Medium</td><td>Launch off-peak bundles and loyalty offers</td><td>Sales Lead</td><td>Monthly</td></tr>
      </tbody>
    </table>
  </div>
  <p class="pp-footer-cue">Section 05 · Risk Register</p>
  <div class="pp-slide-num"><span>9 / 13</span></div>
</section>
```

### Section Divider (`section_divider`)
```html
<section class="slide-container pp-slide--divider pp-wash pp-wash--ice" data-slide-index="5">
  <div class="pp-pill pp-pill--tag pp-pill--lime">Section 02</div>
  <h2 class="pp-title">Growth Strategies</h2>
  <div class="pp-divider-rule"></div>
  <p class="pp-lead pp-lead--regular">Two focused plays to expand recurring neighborhood demand.</p>
  <div class="pp-slide-num"><span>5 / 13</span></div>
</section>
```
> Add `.pp-slide--dark` instead of `.pp-wash.pp-wash--*` (with `.pp-pill--dark-tag`) for a dark espresso chapter divider.

### Dark Espresso Interstitial (`dark_statement`)
```html
<section class="slide-container pp-slide--dark" data-slide-index="7">
  <div class="pp-pill--dark-tag">Strategic Shift</div>
  <h2 class="pp-title pp-title--statement">Retention compounds twice as fast as paid acquisition.</h2>
  <p class="pp-lead pp-lead--dark">Every loyalty touchpoint feeds directly into next quarter's recurring base.</p>
  <div class="pp-slide-num"><span>7 / 13</span></div>
</section>
```

## 5. Generating CSS & Swapping Palettes

```bash
npx tsx scripts/templates.ts css --plan ./workspace/<slug>/plan.json --out ./workspace/<slug>/template.css
npx tsx scripts/templates.ts css --template pastel-pop --palette strategic-indigo
npx tsx scripts/templates.ts css --template pastel-pop --palette broadside
```

See [fixtures/pastel_pop_showcase.html](../../fixtures/pastel_pop_showcase.html) and [fixtures/pastel_pop_plan.json](../../fixtures/pastel_pop_plan.json) for a complete 13-slide offline reference deck exercising all layout families.
