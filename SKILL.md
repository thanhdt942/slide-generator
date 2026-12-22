---
name: slide-generator
description: Generate professional 16:9 presentations by choosing a structural template and color palette, authoring HTML/CSS slides, verifying visual layout with Playwright, and compiling every element into natively editable PowerPoint (.pptx) or Google Slides. Use when the user asks to create slides, build a presentation deck, or turn a document into a deck. Do not use for editing existing .pptx files or creating standalone charts outside a presentation.
---

# Slide Generator Workflow

Execute the 6 stages below in order. Create a dedicated workspace directory for each presentation, for example `./workspace/<slug>/`.

> **Path convention:** All `references/`, `schemas/`, `templates/`, and `scripts/` paths below are relative to the directory containing this `SKILL.md` (for example `.agents/skills/slide-generator/scripts/...` when installed as a workspace skill, or `scripts/...` when running from the `slide-generator` repository root).

## Stage 1: Outline, Template & Design System (`plan.json`)

1. Read `references/design-system.md` (and `templates/README.md` or run `npx tsx scripts/templates.ts list`) to select:
   - a **template** (`design_system.template`, e.g. `clean-minimal`, `field-notes`, `mission-brief`, `neo-tactile`, or `pastel-pop` — controls surface grammar, chrome, dark-slide cadence, and layout catalog),
   - a **palette** (`palette_preset` and/or `palette` — swappable independently of the template), and
   - a curated **Google Fonts** pairing matched to the presentation's language.
2. Read the selected template's `templates/<id>/GUIDE.md` for its valid `layout_type` values, chrome rules, and storytelling cadence.
3. If the topic requires current data or facts, research them before drafting slide copy.
4. Read `references/schemas.md` (and `schemas/plan.schema.json`), then write `./workspace/<slug>/plan.json`.
   - **Required rule:** Never repeat the same `layout_type` on two consecutive slides (except consecutive progressive-reveal slides sharing a `reveal_group` when the template enables `allow_consecutive_layout_for_reveal`).
   - Follow the template's density caps (concise titles and short, scannable phrases).
5. Validate `plan.json` against the selected template:
   ```bash
   npx tsx scripts/templates.ts validate --plan ./workspace/<slug>/plan.json
   ```

## Stage 2: Fetch & Verify Visual Assets (`assets.json`)

Run the CLI script to search and HTTP-verify images in parallel for every slide with `image_need`:

```bash
npx tsx scripts/fetch-assets.ts --plan ./workspace/<slug>/plan.json --out ./workspace/<slug>/assets.json
```

If an image slot returns `"status": "failed"`, switch that slide to a non-image layout in Stage 3.

## Stage 3: Author HTML/CSS Deck (`deck.html`)

1. Read `references/html-css-rules.md` and emit the resolved token + component CSS for the plan:
   ```bash
   npx tsx scripts/templates.ts css --plan ./workspace/<slug>/plan.json --out ./workspace/<slug>/template.css
   ```
2. Write a **single file** `./workspace/<slug>/deck.html` embedding the generated `template.css` inside `<style>` (plus any slide-specific layout rules), combining `plan.json` copy, `templates/<id>/GUIDE.md` markup patterns, and verified image URLs from `assets.json`.
3. Enforce the fixed `1280x720px` frame (`overflow: hidden`), set `data-slide-index="<1..N>"` on every `.slide-container`, and never place `<text>` inside `<svg>`.

## Stage 4: Visual QA Loop

Run the overflow check and capture 2x Retina screenshots for every slide:

```bash
npx tsx scripts/qa-screenshot.ts --html ./workspace/<slug>/deck.html --out ./workspace/<slug>/qa
```

1. Read `./workspace/<slug>/qa/qa_report.json`.
2. If any slide reports `overflow: true` (listed in `overflow_slides`) or inspecting `slide_XX.png` reveals clipped, overlapping, or overcrowded text:
   - Edit the affected `<section class="slide-container" data-slide-index="X">` directly in `deck.html`.
   - Re-run `qa-screenshot.ts` (maximum 2 repair rounds).

## Stage 5: Extract DOM to Layout IR (`layout_ir.json`)

```bash
npx tsx scripts/extract-dom.ts --html ./workspace/<slug>/deck.html --out ./workspace/<slug>/layout_ir.json --raster-dir ./workspace/<slug>/raster
```

## Stage 6: Compile Target Presentation

- **PowerPoint (`.pptx` — default, 100% offline):**
  ```bash
  npx tsx scripts/compile-pptx.ts --ir ./workspace/<slug>/layout_ir.json --out ./workspace/<slug>/presentation.pptx
  ```
- **Google Slides (when requested and `GOOGLE_CREDENTIALS_PATH` is configured with OAuth2 or Service Account credentials):**
  ```bash
  npx tsx scripts/compile-gslides.ts --ir ./workspace/<slug>/layout_ir.json --title "<Presentation Title>"
  ```

Return the generated `.pptx` path or Google Slides URL with a concise summary of the slide count and selected template.

## Reference Documents

- `references/design-system.md` — Read in Stage 1 for template selection, palette roles, and curated Google Fonts.
- `templates/README.md` — Overview and comparison matrix of installed templates (`templates/<id>/GUIDE.md` holds each template's layout catalog).
- `references/schemas.md` — Read in Stages 1, 2, 4, and 5 for JSON contracts and schemas (`schemas/*.schema.json`).
- `references/html-css-rules.md` — Read in Stage 3 before authoring `deck.html`.
