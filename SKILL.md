---
name: slide-generator
description: Generate professional 16:9 presentations by authoring HTML/CSS slides, verifying visual layout with Playwright, and compiling every element into natively editable PowerPoint (.pptx) or Google Slides. Use when the user asks to create slides, build a presentation deck, or turn a document into a deck. Do not use for editing existing .pptx files or creating standalone charts outside a presentation.
---

# Slide Generator Workflow

Execute the 6 stages below in order. Create a dedicated workspace directory for each presentation, for example `./workspace/<slug>/`.

> **Path convention:** All `references/`, `schemas/`, and `scripts/` paths below are relative to the directory containing this `SKILL.md` (for example `.agents/skills/slide-generator/scripts/...` when installed as a workspace skill, or `scripts/...` when running from the `slide-generator` repository root).

## Stage 1: Outline & Design System (`plan.json`)

1. Read `references/design-system.md` to choose a 7-role color palette, a curated Google Fonts pairing (matched to the presentation's language), and valid layout types.
2. If the topic requires current data or facts, research them before drafting slide copy.
3. Read `references/schemas.md` (and `schemas/plan.schema.json`), then write `./workspace/<slug>/plan.json`.
   - **Required rule:** Never repeat the same `layout_type` on two consecutive slides.
   - Keep each content slide to 40–50 words max, with an Action Title of 10 words max.

## Stage 2: Fetch & Verify Visual Assets (`assets.json`)

Run the CLI script to search and HTTP-verify images in parallel for every slide with `image_need`:

```bash
npx tsx scripts/fetch-assets.ts --plan ./workspace/<slug>/plan.json --out ./workspace/<slug>/assets.json
```

If an image slot returns `"status": "failed"`, switch that slide to a non-image layout in Stage 3.

## Stage 3: Author HTML/CSS Deck (`deck.html`)

1. Read `references/html-css-rules.md`.
2. Write a **single file** `./workspace/<slug>/deck.html` combining the content from `plan.json` and verified image URLs from `assets.json`.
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

Return the generated `.pptx` path or Google Slides URL with a concise summary of the slide count.

## Reference Documents

- `references/design-system.md` — Read in Stage 1 for color palettes, curated Google Fonts, and the 10 standard layouts.
- `references/schemas.md` — Read in Stages 1, 2, 4, and 5 for JSON contracts and schemas (`schemas/*.schema.json`).
- `references/html-css-rules.md` — Read in Stage 3 before authoring `deck.html`.
