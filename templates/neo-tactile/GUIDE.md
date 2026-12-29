# Template Guide: `neo-tactile` (Neo-Tactile Blueprint)

A soft neo-brutalist seminar and technical deck template distilled from a 51-slide engineering seminar deck. It differs structurally from `clean-minimal` across canvas texture, card elevation, chrome, dark-slide cadence, and layout library, while letting you swap palettes independently (`indigo-orange`, any sibling template preset, or any 7-role palette).

## 1. Visual Grammar & Chrome Rules

- **Canvas polarity:**
  - Light slides use `.slide-container.nt-slide--dots` (solid `ground` with `24px` dot grid, cached once into `slide.background_image` during DOM extraction).
  - Dark anchor slides use `.slide-container.nt-slide--dark` (solid `dark_ground`, no dots) for `cover`, `divider`, `interstitial`, `dark_takeaways_grid`, and `closing`.
- **Borders & offset shadows:**
  - Cards use `2.5px` `ink` borders and crisp `6px 6px 0 0` hard offset shadows (`extract-dom.ts` materializes zero-blur shadows as editable native shapes behind each card).
  - Alternate shadows (`nt-card--shadow-ink` vs. `nt-card--shadow-accent`) and optionally fills (`nt-card--tint` / `nt-card--tint-a` / white) across sibling cards.
- **Persistent chrome:**
  - **Top-left:** Pill eyebrow (`nt-eyebrow`, uppercase section tag like `2.1 · CONTEXT PROTECTION`).
  - **Top-right:** Optional `nt-brand` slot (use `nt-brand--dark` on dark slides).
  - **Bottom-right:** Segmented progress strip (`nt-progress`) paired **by default** with a compact monospace slide counter (`nt-slide-num`, e.g. `2 / 25`) on every non-cover slide (omit on `cover`, disable counter only when `design_system.chrome.show_slide_number` is `false`). Highlight the current section with `nt-progress-pill--active`; use `nt-progress-pill--dark` and `nt-slide-num--dark` on dark slides (or `nt-slide-num--standalone` when progress pills are omitted).
  - **Bottom-left:** Optional `nt-citation` italic source line aligned horizontally with `nt-progress`.
- **Inline emphasis:** Wrap 1–3 key words inside headings, statement cards, or takeaway banners with `<span class="nt-accent">...</span>` — the extractor preserves inline colored and italic runs in both PowerPoint and Google Slides.
- **SVG overlap safety:** Keep `<svg>` elements free of `<text>`. `extract-dom.ts` isolates each `<svg>` before rasterizing, so positioned HTML labels over curves, Venn diagrams, chevrons, or arrows stay natively editable without double-rendering.

## 2. Presentation & Storytelling Cadence

1. **Optional cold-open hook:** Open with 1–2 light slides (`progression_curve` + `quote_callout`) *before* `hero_cover` to frame the core question, then mirror that question on `thesis_pillars_closing` near the end.
2. **Crisp titles (5–10 words):** Phrase dividers and content titles as short, scannable questions or claims that fit cleanly on one line and are answered immediately by the slide visual.
3. **Selective takeaway banners (not every slide):** Use `.nt-banner` (warm tint) or `.nt-banner--dark` (high-contrast anchor) sparingly (~20%–30% of slides, such as chapter summaries or pivots) *only* when it adds a sharp 6–10 word punchline not already stated in the title. Omit the banner on clean diagrams, benchmark charts, and visual-metaphor slides so 40%–55% of the dot-grid canvas remains open.
4. **One focal point & selective elevation:** Avoid "wall-of-boxes" crowding. Keep thick `2.5px` ink borders and `6px` hard offset shadows on the 1–2 hero elements per slide, let supporting questions, lane headings, or muted contrast lines sit directly on the open dot-grid canvas, and never stack a multi-node diagram + multi-card prose sidebar + bottom banner on the same slide.
5. **Two-tier navigation & breather cadence:** Use dark `section_divider` slides (`01`..`05`), `dark_pivot` pauses, or sparse big-stat/metaphor slides every 3–4 dense technical slides to reset audience attention; use light `sub_section_divider` slides (`2.1`..`2.4`) with `nt-stepper` tabs inside long sections.
6. **Phrase-level brevity (2–4 word nodes):** Keep bullets and diagram node labels to 2–4 word phrases (no 1–2 line prose descriptions embedded inside flowchart boxes — keep explanations in `speaker_notes`).
7. **Static progressive reveal:** For complex annotated diagrams, split builds across consecutive slides sharing the same `reveal_group` string (e.g. `"attack-surfaces"`) using `annotated_diagram_split`.

## 3. Complete Layout Catalog (27 Layouts)

| Category | `layout_type` | Roles | Structural Composition |
|---|---|---|---|
| Opener | `hero_cover` | `cover`, `closing` | Dark ground, left stack (accent pill, uppercase title, `nt-cover-bar`, subtitle, `nt-cover-meta`), right 4-circle `nt-cover-motif`, no progress strip. |
| Statement | `quote_callout` | `content` | Headerless dot-grid, giant centered card (`nt-card--shadow-accent`), setup line + bold 2-line question with inline `.nt-accent`. |
| Navigation | `section_divider` | `divider` | Dark ground, `nt-divider-tile` (`01`, cream shadow) left, `nt-eyebrow--dark` + white title right, `nt-dot-motif` bottom-left. |
| Navigation | `sub_section_divider` | `sub_divider` | Dot-grid, eyebrow, `nt-stepper` 4 pill tabs, `nt-divider-tile--ink-shadow` (`2.1`) left, `.nt-kicker` + bold question right. |
| Statement | `dark_pivot` | `interstitial` | Dark ground, centered `nt-eyebrow--dark` or `nt-eyebrow--accent` (`LIVE DEMO`), large white headline, optional muted subtitles. |
| Grid | `multi_col_cards` | `content` | 3–5 equal cards (`nt-grid-3/4/5`) with alternating shadows/fills. Variants: 5-col agenda (`nt-badge-square` + `nt-prompt`), 5-col numbered principles (`nt-badge-circle` + `.nt-kicker`), 3-col headered + pill strip, 4-col question cards + pill strip. |
| Comparison | `two_col_comparison` | `content` | Two equal headered or badged offset cards + bottom banner. Variants: circular dot bullets, muted-vs-bold list, chip row + `nt-terminal`, incident/case cards (semantic tag + arrow + outcome), or side-by-side mini diagrams. |
| Comparison | `structured_table` | `content` | Wide headered card with hairline-separated rows (optional centered circular `+` connector badge between columns) + bottom banner. |
| Process | `comparison_flow_combo` | `content` | Two compact headered cards above a 4-step color-escalating arrow flow + bottom banner. |
| Data | `progression_curve` | `content` | SVG 2-axis arrow chart + rising curve + 3 colored circular nodes, positioned HTML node callouts, 3 semantic pill tags under X-axis. |
| Data | `data_bar_chart` | `content` | Left 62% card holding grouped vertical Flexbox bars (`.nt-chart`) + legend + direct labels; right 35% two stacked alternating KPI cards; citation. |
| Data | `progress_bars_highlight` | `content` | Subtitle, 2–4 horizontal `nt-track` pill bars with large right percentages, wide tinted hero KPI card below; citation. |
| Data | `big_stat_highlight` | `content` | Two wide alternating cards (white vs. `nt-card--tint-a`) with `nt-stat-xl` metrics + dark banner + citation. |
| Data | `status_matrix_bars` | `content` | Left 58% headered card with `nt-status--ok/warn/danger` score pills; right 38% `nt-card--dark` with `nt-track--dark` progress bars; banner + citation. |
| Diagram | `architecture_diagram` | `content` | Hub-and-spoke or left-to-right `nt-node` cards, optional `nt-dashed-zone`, SVG arrow connectors, optional bottom 3-tier cards or dark bar. |
| Diagram | `annotated_diagram_split` | `content` | Left 62% diagram with dashed boxes & numbered circular pins; right 35% `nt-card--dark` accumulating `nt-pill--dark` rows (`reveal_group` friendly). |
| Diagram | `funnel_checklist_split` | `content` | Left 56% stacked input pills converging via SVG lines into 1 dark node; right 40% checklist card with `?` badges; banner. |
| Diagram | `decision_gate_flow` | `content` | Left proposer card -> center tall `nt-card--dark` with stacked inner pills -> right 3 stacked traffic-light outcome cards; banner. |
| Diagram | `strategy_venn_split` | `content` | Left 52% stacked lettered cards (`A`/`B`) with 2-col pill grids; right 44% 3-circle SVG Venn diagram with HTML labels & `!` badge; banner. |
| Grid | `numbered_grid_sidebar` | `content` | Left 64% 2×3 grid of compact numbered horizontal cards; right 32% `nt-card--dark` with 3 stacked bordered sub-cards; banner. |
| Process | `stepped_layers_sidebar` | `content` | Left 65% 4 stacked or progressively indented `nt-layer-bar` strips (lavender -> white -> peach -> strong/accent); right 30% `nt-card--dark` statement or monospace key pills. |
| Grid | `boundary_matrix_strip` | `content` | Left 78% borderless 3-col matrix (alternating pills, mono arrows, bold middot controls); right 18% tall vertical `nt-card--dark` strip; dark banner. |
| Process | `chevron_escalation` | `content` | Top 5–7 interlocking SVG chevrons with overlaid HTML labels; bottom-left indented escalating pills; bottom-right `nt-card--dark` rule card; banner. |
| Media | `annotated_screenshot` | `content` | Left 68% `nt-shot-frame` image with `nt-shot-box` highlights & circular pins; right 28% 4 stacked numbered callout cards; citation. |
| Grid | `dark_takeaways_grid` | `content` | Dark ground, dark eyebrow, white title, 2×2 `nt-card--dark-elevated` grid with accent offset shadows and numbered circle badges. |
| Statement | `thesis_pillars_closing` | `content` | Dot-grid, `nt-callback` strip, split-color centered headline, 4 compact alternating pillar cards, `nt-banner--dark` quote. |
| Reference | `two_col_references` | `content` | Dot-grid, eyebrow, title, single wide offset card with 2-column list (bold accent publisher tag + regular title). |

## 4. Generating CSS & Swapping Palettes

```bash
# Default palette or plan-specified palette override
npx tsx scripts/templates.ts css --plan ./workspace/<slug>/plan.json

# Same neo-tactile layout with a different palette preset (even from another template)
npx tsx scripts/templates.ts css --template neo-tactile --palette strategic-indigo
npx tsx scripts/templates.ts css --template neo-tactile --palette broadside
```

## 5. Key Markup Snippets

### Content Slide Shell (Header + Progress Strip)

```html
<section class="slide-container nt-slide--dots nt-slide--content" data-slide-index="2">
  <div class="nt-header">
    <div class="nt-top-row">
      <div class="nt-eyebrow"><span>1.1 · CORE CONCEPT</span></div>
      <div class="nt-brand"><div class="nt-brand-dot"></div><span>ACME</span></div>
    </div>
    <h2 class="nt-title">How does the system enforce boundaries?</h2>
  </div>
  <div class="nt-body">
    <!-- layout body -->
    <div class="nt-banner">Simple rule. <span class="nt-accent">Enforced outside the model.</span></div>
  </div>
  <div class="nt-progress">
    <div class="nt-progress-pill"><span>OPEN</span></div>
    <div class="nt-progress-pill nt-progress-pill--active"><span>I</span></div>
    <div class="nt-progress-pill"><span>II</span></div>
    <div class="nt-slide-num"><span>2 / 14</span></div>
  </div>
</section>
```

> **Tip:** Bare text inside flex-centered badges, pills, and divider tiles is measured via `Range.getBoundingClientRect()` and stays vertically centered on export; wrap labels in a single `<span>` whenever you combine flex centering with `<br>` or inline styled spans so they stay grouped as one text node.

### Headered Comparison Card

```html
<div class="nt-card nt-card--headered nt-card--shadow-accent" style="flex: 1;">
  <div class="nt-card-head nt-card-head--accent"><span>Option B</span></div>
  <div class="nt-card-body">
    <div class="nt-list-item"><div class="nt-dot-bullet nt-dot-bullet--accent"></div><span>Short phrase</span></div>
  </div>
</div>
```

See `fixtures/neo_tactile_showcase.html` in the repository for a full working 14-slide reference deck.
