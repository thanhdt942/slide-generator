# Template Guide: `field-notes` (Editorial Field Notes)

A card-free, high-whitespace editorial handbook template built for user research readouts, interview guides, product discovery playbooks, workshops, and qualitative briefs. It differs structurally from both `clean-minimal` (hairline cards, dark cover/closing) and `neo-tactile` (dot-grid canvas, thick ink borders, hard offset shadows, pill chrome), while keeping color palettes independently swappable (`acid-lime`, any sibling preset, or any custom 7-role palette).

## 1. Visual Grammar & Chrome Rules

- **Zero-card, sharp-corner grammar (`borderless_rule`, `0px` radius):** Never wrap content in rounded boxes, 4-sided card borders, drop shadows, or capsule pills. Organize content strictly with typography scale, open whitespace (`40%+`), and horizontal hairline rules.
- **Open-bottom ruled lists:** Separate rows with a `1px` top border (`border-top: 1px solid var(--sg-border-subtle)`) and leave the bottom edge of the final row open. Use `.fn-rule-strong` (`2px` solid `--sg-ink`) inside unboxed comparison or metric columns with a wide gap between columns.
- **Bare headers & quiet slide numbers:** Omit eyebrow bars, progress strips, and repeating logos. Include the quiet monospace slide number (`.fn-slide-num`, e.g. `2 / 11`) **by default on all non-cover slides** (bottom-right on paper, split-left, closing, and dark slides using `.fn-slide-num--dark`; bottom-left via `.fn-slide-num--left` on `split_photo_right` so it stays on warm paper; omit on `cover` or when `design_system.chrome.show_slide_number` is `false`). Reserve `.fn-credit` for an optional quiet bottom-left attribution or brand line on the closing slide only.
- **Single-breath dark polarity (`dark_roles: ["interstitial"]`):** Light slides use solid warm paper (`--sg-ground`, zero dot grid). The cover is a full-bleed monochrome photo (or warm paper fallback), the closing is warm paper with a top monochrome photo strip, and `dark_ground` is reserved for a single dramatic `dark_statement` pause near the middle of the deck.
- **Two-voice typography:** `Inter` carries bare headlines, body copy, and quiet two-digit indices (`01`–`05`). `Be Vietnam Pro` Black (`900`, bundled offline) drives tilted `-3deg` tape tags, plain tilted labels, and the `-4deg` closing stamp CTA (`--fn-font-stamp`). Both fonts support Latin and Vietnamese diacritics.
- **Selective inline highlighter (`<mark class="fn-mark">`):** Highlight at most 1–2 key words inside a headline using `<mark class="fn-mark">...</mark>`. `extract-dom.ts` collapses borderless, shadowless, square `<mark>` into `TextNode.runs[].background_color`, keeping the entire heading as **one** editable text box in PowerPoint (`<a:highlight>`) and Google Slides (`TextStyle.backgroundColor`).
- **Native tilted tape labels (`.fn-tag`):** Always keep `.fn-tag` and `.fn-stamp` as `display: inline-block` (never `inline` or `flex`). `extract-dom.ts` preserves their unrotated box dimensions and `-3deg` / `-4deg` rotation natively in both PowerPoint and Google Slides.
- **Contrast-safe cross-palette colors:** `.fn-mark` and `.fn-tag` read `--sg-on-accent` (automatically derived via WCAG contrast), so acid-lime `#D8FF3E` pairs with dark ink `#141714` while dark accents such as `broadside` (`#1A1A18`) flip cleanly to light text. Dark-slide kickers (`.fn-tag--dark`) read `--sg-accent-on-dark` (`>= 4.5:1` against `dark_ground`).
- **Full-bleed monochrome photography (`.fn-photo`):** Always place photos edge-to-edge with `object-fit: cover` and `filter: grayscale(100%) contrast(1.06)`. `extract-dom.ts` automatically rasterizes filtered `<img>` elements in isolation so grayscale toning and cropping survive into PowerPoint and Google Slides while keeping overlaid cover titles editable.
- **Avoid shrink-wrapped headings:** Keep `.fn-title`, `.fn-lead`, `.fn-body-text`, and `.fn-stat-value` at `width: 100%` inside `align-items: stretch` flex columns (as shipped in `style.css`, while `.fn-tag` and `.fn-stamp` stay `align-self: flex-start`) so tight display headings never wrap unexpectedly in PowerPoint or LibreOffice.

## 2. Presentation & Storytelling Cadence

1. **Direct field-manual voice:** Write crisp, practical imperatives and open questions (*Ask before taking notes.*, *Try this instead.*, *Read it aloud.*). Avoid corporate filler.
2. **Brevity over bullets:** Keep titles to 2–7 words and content slides to 20–42 words. Avoid bullet dots altogether; let whitespace and top-ruled rows carry structure.
3. **Disciplined highlighter restraint:**
   - Use `.fn-mark` on at most one headline phrase per slide.
   - In `two_col_contrast`, leave the baseline/avoid column `.fn-tag--plain` and highlight only the recommended column with `.fn-tag`.
   - In `ruled_key_value`, use **straight** bold labels (`.fn-kv-label`) without tilt or highlight so the accent never loses emphasis.
4. **Alternating photo edges:** Never repeat the same full-bleed photo position back-to-back. Cycle across cover full-bleed -> left 45% -> right 45% -> top 42% strip, separated by photo-free typographic slides.
5. **One dark pause:** Insert one `dark_statement` slide near the midpoint to hold the room on a single core question; avoid consecutive dark slides.
6. **Clean fallback without photos:** If Stage 2 image fetching fails for a slot, switch `photo_hero_cover` to `.fn-slide--cover-paper`, `split_photo_left` to `ruled_key_value`, `split_photo_right` to `tagged_ruled_list`, and replace `banner_photo_closing`'s `.fn-slide--bleed` + `.fn-banner-media` + `.fn-banner-body` wrapper with `.fn-slide--cover-paper` containing `.fn-title--closing`, `.fn-closing-row`, and `.fn-credit` (avoiding double padding).

## 3. Complete Layout Catalog (13 Layouts)

| Category | `layout_type` | Roles | Structural Composition |
|---|---|---|---|
| Opener | `photo_hero_cover` | `cover` | Full-bleed B&W photo (or `.fn-slide--cover-paper`), giant 2-line `.fn-title--xl` with `<mark class="fn-mark">`, tilted plain subtitle below. Use `.fn-cover-content--left` or `--center` to match photo negative space. |
| Navigation | `asymmetric_agenda` | `content` | Bare top-left title; left 35% `.fn-tag` + plain intro note; right 65% `.fn-row--index` (`01`–`05`) open-bottom ruled rows. |
| Media | `split_photo_left` | `content` | Edge-to-edge 45/55 split: left `.fn-split-media` B&W photo, right `.fn-split-body` with highlighted title, `.fn-lead`, tilted plain sub-heading, and `.fn-body-text`. |
| Media | `split_photo_right` | `content` | Edge-to-edge 55/45 split: left `.fn-split-body--top` with bare title + 2–4 `.fn-note-group` blocks (`.fn-tag` + copy), right `.fn-split-media` B&W photo. |
| Process | `tagged_ruled_list` | `content` | Bare title; 3–4 `.fn-row--tagged` open-bottom rows: left `.fn-tag`, right bold `.fn-subhead` + regular `.fn-body-text`. |
| Comparison | `two_col_contrast` | `content` | Bare title; two unboxed `.fn-contrast-col` columns: plain vs. highlighted tilted label, `.fn-quote`, `.fn-rule-strong`, `.fn-subhead--sm`, `.fn-body-text`. |
| Statement | `dark_statement` | `interstitial`, `divider`, `content` | `.fn-slide--dark`: top-left `.fn-tag--dark`, giant 2-line `.fn-title--lg.fn-title--dark`, quiet bottom-left `.fn-body-text--dark`. |
| Comparison | `ruled_key_value` | `content` | Highlighted title + tilted plain subtitle; 3–5 `.fn-row--kv` open-bottom rows: left straight bold `.fn-kv-label`, right `.fn-body-text`. |
| Opener | `banner_photo_closing` | `closing` | Top `304px` `.fn-banner-media` B&W photo strip; bottom `.fn-banner-body` with highlighted `.fn-title--closing`, left prompt + right `.fn-stamp`, optional `.fn-credit`. |
| Navigation | `section_divider` | `divider` | `.fn-slide--divider` (light paper, or add `.fn-slide--dark` which stays vertically centered and adapts text/rule polarity), `.fn-tag` (or `.fn-tag--dark`), `.fn-title--lg` (`.fn-title--dark`), `.fn-rule-strong--short` (`.fn-rule-strong--dark`), one-line `.fn-lead` (`.fn-lead--dark`). |
| Grid | `three_col_ruled` | `content` | Bare or highlighted title; `.fn-cols-3` row container holding 3 open `.fn-col-ruled` columns topped by `1px` rules with tilted tags (highlight only the featured column), `.fn-subhead--sm`, `.fn-body-text`. |
| Data | `big_stat_editorial` | `content` | Highlighted title + optional tilted plain subtitle; 2–3 `.fn-stat-col` columns with `.fn-stat-value`, `.fn-rule-strong`, `.fn-subhead--sm`, `.fn-body-text`. |
| Data | `ruled_bar_chart` | `content` | Bare title + tilted plain subtitle; 3–6 `.fn-row--bar` rows pairing `.fn-bar-label`, sharp `0px` `.fn-bar-fill` (or `--accent` for the focal bar), and `.fn-bar-value`. |

## 4. Generating CSS & Swapping Palettes

```bash
# Default Paper & Acid Lime palette or plan-specified override
npx tsx scripts/templates.ts css --plan ./workspace/<slug>/plan.json

# Keep the exact field-notes layout grammar with a different palette preset
npx tsx scripts/templates.ts css --template field-notes --palette broadside
npx tsx scripts/templates.ts css --template field-notes --palette strategic-indigo
npx tsx scripts/templates.ts css --template field-notes --palette cartesian
```

## 5. Key Markup Snippets

### Full-Bleed Photo Cover (`photo_hero_cover`)

```html
<section class="slide-container fn-slide--bleed" data-slide-index="1">
  <img class="fn-photo fn-cover-photo" src="..." alt="Minimalist bright workspace" />
  <div class="fn-cover-content">
    <h1 class="fn-title fn-title--xl">Field<br><mark class="fn-mark">Discovery</mark></h1>
    <div class="fn-tag fn-tag--plain">First-run usability sessions</div>
  </div>
</section>
```

### Asymmetric Agenda (`asymmetric_agenda`)

```html
<section class="slide-container fn-slide--content" data-slide-index="2">
  <h2 class="fn-title">Session plan</h2>
  <div class="fn-agenda-grid">
    <div class="fn-agenda-aside">
      <div class="fn-tag">Before you begin</div>
      <p class="fn-body-text">Ask permission before recording. Remind guests they may skip any prompt.</p>
    </div>
    <div class="fn-agenda-list">
      <div class="fn-row fn-row--index"><span class="fn-index-num">01</span><h3 class="fn-index-label">Core question</h3></div>
      <div class="fn-row fn-row--index"><span class="fn-index-num">02</span><h3 class="fn-index-label">Task guide</h3></div>
    </div>
  </div>
  <div class="fn-slide-num"><span>2 / 11</span></div>
</section>
```

### Dark Interstitial Statement (`dark_statement`)

```html
<section class="slide-container fn-slide--dark" data-slide-index="6">
  <div class="fn-tag fn-tag--dark fn-tag--lg">Pause for five seconds.</div>
  <h2 class="fn-title fn-title--lg fn-title--dark">What did you expect<br>to see right after clicking?</h2>
  <p class="fn-body-text fn-body-text--dark">Ask which label or cue gave them that expectation.</p>
  <div class="fn-slide-num fn-slide-num--dark"><span>6 / 11</span></div>
</section>
```

See `fixtures/field_notes_showcase.html` for a complete offline 11-slide showcase deck.
