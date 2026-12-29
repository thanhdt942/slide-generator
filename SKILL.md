---
name: slide-generator
description: Generate professional 16:9 presentations by choosing a structural template and color palette, authoring HTML/CSS slides, verifying visual layout with Playwright, and compiling every deck into natively editable PowerPoint (.pptx), a standalone interactive HTML presentation (presentation.html), optional vector PDF (presentation.pdf), or Google Slides. Use when the user asks to create slides, build a presentation deck, turn a document into a deck, or iterate on/re-theme a deck generated in ./workspace/<slug>/. Do not use for editing arbitrary third-party .pptx files or creating standalone charts outside a presentation.
---

# Slide Generator Workflow

Execute the 6 stages below in order. Create a dedicated workspace directory for each presentation, for example `./workspace/<slug>/`.

> **Path convention:** All `references/`, `schemas/`, `templates/`, and `scripts/` paths below are relative to the directory containing this `SKILL.md` (for example `.agents/skills/slide-generator/scripts/...` when installed as a workspace skill, or `scripts/...` when running from the `slide-generator` repository root).

## Stage 1: Outline, Template & Design System (`plan.json`)

1. Read `references/design-system.md` and run `npx tsx scripts/templates.ts list` (covering both shipped built-in templates and any local custom templates in `~/.slide-generator/templates/` or `<cwd>/.slide-generator/templates/`) to select:
   - a **template** (`design_system.template`, e.g. built-in `clean-minimal`, `field-notes`, `mission-brief`, `neo-tactile`, `pastel-pop`, or any local custom template — controls surface grammar, chrome, dark-slide cadence, and layout catalog),
   - a **palette** (`palette_preset` and/or `palette` — swappable independently of the template; preserve the template's default palette when `meta.locked_palette` is `true` unless the user asks to recolor), and
   - a curated **Google Fonts** pairing matched to the presentation's language.
2. Run `npx tsx scripts/templates.ts inspect --template <id>` and read the resolved `guide_path` (do not assume `templates/<id>/GUIDE.md`, since local templates live outside the skill folder) for its valid `layout_type` values, chrome rules, local `assets[]` URIs, and storytelling cadence.
3. If the topic requires current data or facts, research them before drafting slide copy.
4. Read `references/schemas.md` (and `schemas/plan.schema.json`), then write `./workspace/<slug>/plan.json`.
   - **Required rule:** Never repeat the same `layout_type` on two consecutive slides (except consecutive progressive-reveal slides sharing a `reveal_group` when the template enables `allow_consecutive_layout_for_reveal`).
   - **Default slide numbers:** Slide numbering (`design_system.chrome.show_slide_number`, default `true`) is enabled by default on all non-cover slides across every template; set `show_slide_number: false` only when the user asks for unnumbered slides.
   - **Stage-ready restraint (anti-slideument):** Treat each slide as a 3–5 second visual anchor for a live speaker, not a read-ahead document. Keep titles to 5–10 words, keep body copy to short scannable phrases, move full prose explanations into `speaker_notes`, and never repeat the title's conclusion in both body cards and a bottom banner.
5. Validate `plan.json` against the selected template:
   ```bash
   npx tsx scripts/templates.ts validate --plan ./workspace/<slug>/plan.json
   ```

## Stage 2: Fetch & Verify Visual Assets (`assets.json`)

Run the CLI script to resolve user-supplied local images (`image_need.local_path`) or search and HTTP-verify stock images in parallel for every slide with `image_need`. Pass `--download` to cache verified images locally under `./workspace/<slug>/assets/` (keeping `.pptx`, `presentation.html`, and `.pdf` 100% offline), and pass `--provider auto` to cascade `Unsplash -> Pexels -> Wikimedia Commons` (keyless fallback when `UNSPLASH_ACCESS_KEY` / `PEXELS_API_KEY` are unset):

```bash
npx tsx scripts/fetch-assets.ts --plan ./workspace/<slug>/plan.json --out ./workspace/<slug>/assets.json --provider auto --download
```

Prefer each ok entry's `local_path` (when present) over remote URLs in Stage 3. If an image slot returns `"status": "failed"`, switch that slide to a non-image layout in Stage 3.

## Stage 3: Author HTML/CSS Deck (`deck.html`)

1. Read `references/html-css-rules.md` and emit the resolved token + component CSS for the plan:
   ```bash
   npx tsx scripts/templates.ts css --plan ./workspace/<slug>/plan.json --out ./workspace/<slug>/template.css
   ```
2. Write a **single file** `./workspace/<slug>/deck.html` embedding the generated `template.css` inside `<style>` (plus any slide-specific layout rules), combining `plan.json` copy, markup patterns from the resolved `guide_path` (and any local `assets[]` `file_uri`s returned by Stage 1's `inspect`), and verified image URLs from `assets.json`.
3. Enforce the fixed `1280x720px` frame (`overflow: hidden`), set `data-slide-index="<1..N>"` on every `.slide-container`, render the template's slide-number element (e.g. `2 / N` via `.cm-slide-num`, `.fn-slide-num`, `.mb-footer-num`/`.mb-slide-num--dark`, `.nt-slide-num`, or `.pp-slide-num`) by default on every non-cover slide unless `design_system.chrome.show_slide_number` is `false` (always omit on `cover`), and never place `<text>` inside `<svg>`.
4. **Preserve breathing room (40%–55% whitespace):** Design around **one focal visual per slide** (one diagram, one chart + single summary block, or one metaphor image + short contrast). Keep diagram nodes to 2–4 word labels (no mini-paragraphs inside boxes), place borders/shadows selectively on hero elements rather than wrapping every label in a card, and omit bottom takeaway banners whenever the title already states the point.

## Stage 4: Visual QA Loop

Run the automated quality gate (deep overflow, chrome overlap, broken images, `<svg><text>`, export CSS, font load, and whitespace check) and capture 2x Retina screenshots for every slide:

```bash
npx tsx scripts/qa-screenshot.ts --html ./workspace/<slug>/deck.html --plan ./workspace/<slug>/plan.json --out ./workspace/<slug>/qa
```

1. Read `./workspace/<slug>/qa/qa_report.json`.
2. If any slide reports `overflow: true` (listed in `overflow_slides`), any error in `issues[]` (`BROKEN_IMAGE`, `FORBIDDEN_SVG_TEXT`, `CHROME_OVERLAP`, `OVERFLOW`), or inspecting `slide_XX.png` reveals clipped, overlapping, overcrowded ("wall-of-boxes"), or overly text-heavy layouts:
   - Edit the affected `<section class="slide-container" data-slide-index="X">` directly in `deck.html` (trim redundant prose, remove unnecessary wrapper cards/banners, and restore whitespace).
   - Re-run `qa-screenshot.ts` targeting only the edited slides via `--slides X,Y` (maximum 2 repair rounds).

## Stages 4–6 Fast Path: Unified Single-Browser Build (`scripts/build.ts`)

After authoring or editing `deck.html`, you can run QA, DOM extraction, and compilation in **one shared Chromium session** with fail-fast QA gating:

```bash
npx tsx scripts/build.ts --workspace ./workspace/<slug> --formats pptx,html
```

Add `pdf` (e.g. `--formats pptx,html,pdf`) to also export a vector `presentation.pdf`, or run Stages 5 and 6 individually below when fine-grained control is needed.

## Stage 5: Extract DOM to Layout IR (`layout_ir.json`)

Pass `--plan` so presentation metadata and per-slide `speaker_notes` carry cleanly into both `.pptx` and Google Slides:

```bash
npx tsx scripts/extract-dom.ts --html ./workspace/<slug>/deck.html --plan ./workspace/<slug>/plan.json --out ./workspace/<slug>/layout_ir.json --raster-dir ./workspace/<slug>/raster
```

## Stage 6: Compile Target Presentations

By default (100% offline), generate **both** `presentation.pptx` and `presentation.html` so the user can choose either format to present or edit (skip one only if the user explicitly asks for a single format):

- **PowerPoint (`.pptx` — natively editable, 100% offline):**
  ```bash
  npx tsx scripts/compile-pptx.ts --ir ./workspace/<slug>/layout_ir.json --out ./workspace/<slug>/presentation.pptx
  ```
- **Standalone Interactive HTML (`presentation.html` — browser presenter with 16:9 scaling, keyboard/touch nav, overview grid `G`, speaker notes `N`, fullscreen `F`, blackout `B`, and print-to-PDF `P`, 100% offline):**
  ```bash
  npx tsx scripts/compile-html.ts --html ./workspace/<slug>/deck.html --plan ./workspace/<slug>/plan.json --out ./workspace/<slug>/presentation.html
  ```
- **Vector PDF (`presentation.pdf` — optional, exact 16:9 960×540pt selectable vector pages via Playwright Chromium, 100% offline):**
  ```bash
  npx tsx scripts/compile-pdf.ts --html ./workspace/<slug>/deck.html --out ./workspace/<slug>/presentation.pdf
  ```
- **Google Slides (optional, when requested and `GOOGLE_CREDENTIALS_PATH` is configured with OAuth2 or Service Account credentials):**
  ```bash
  npx tsx scripts/compile-gslides.ts --ir ./workspace/<slug>/layout_ir.json --title "<Presentation Title>"
  ```

Return all generated file paths (`presentation.pptx` and `presentation.html`, plus `presentation.pdf` or the Google Slides URL if requested) with a concise summary of the slide count and selected template.

## Iterative Editing & Re-theming an Existing Deck

When the user asks to revise specific slides or restyle a deck already generated in `./workspace/<slug>/`:

1. **Targeted slide edits:** Update `plan.json` (keep `speaker_notes` and `total_slides` in sync) and edit only the affected `<section class="slide-container" data-slide-index="X">` blocks in `deck.html`. Run partial QA with `npx tsx scripts/qa-screenshot.ts --html ./workspace/<slug>/deck.html --plan ./workspace/<slug>/plan.json --out ./workspace/<slug>/qa --slides X,Y`, inspect the updated screenshots, then rebuild cleanly with `npx tsx scripts/build.ts --workspace ./workspace/<slug> --formats pptx,html`.
2. **Palette swap (same template):** Update `design_system.palette_preset` / `palette` in `plan.json`, re-run `scripts/templates.ts css --plan ./workspace/<slug>/plan.json --out ./workspace/<slug>/template.css`, replace the template CSS inside `<style>` in `deck.html`, and run `scripts/build.ts --workspace ./workspace/<slug>`.
3. **Template switch:** Update `design_system.template` (and slide `layout_type`s) in `plan.json`, validate with `scripts/templates.ts validate`, regenerate `template.css`, adapt slide markup to the new template's `GUIDE.md`, and run `scripts/build.ts`.

## Creating or Managing Local Custom Templates

When the user wants to turn their own `.pptx`, PDF/screenshots, HTML deck, or brand guidelines into a private reusable template stored locally on their machine (outside the skill directory so upgrades never wipe it), read `references/local-templates.md` and use `scripts/templates.ts` (`paths`, `init`, `extract-pptx`, `check`).

## Reference Documents

- `references/design-system.md` — Read in Stage 1 for template selection, palette roles, and curated Google Fonts.
- `references/local-templates.md` — Read when onboarding, customizing, or validating a user's own local template under `~/.slide-generator/templates/` or `<cwd>/.slide-generator/templates/`.
- `templates/README.md` — Overview and comparison matrix of built-in and local templates.
- `references/schemas.md` — Read in Stages 1, 2, 4, and 5 for JSON contracts and schemas (`schemas/*.schema.json`).
- `references/html-css-rules.md` — Read in Stage 3 before authoring `deck.html`.
