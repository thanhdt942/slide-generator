# Specification: Standalone Interactive HTML Presentation Export (`presentation.html`)

- **Date:** 2026-12-29
- **Status:** Active
- **Classification:** Level 2 (Standard feature on reversible feature branch `feat/html-presentation-export`)

## 1. Problem & Goal

The `slide-generator` skill currently compiles verified 16:9 HTML/CSS decks (`deck.html`) into PowerPoint (`presentation.pptx`, default offline) or Google Slides (optional). While `deck.html` is authored in Stage 3, it is a static vertical stack of `1280x720px` `<section class="slide-container">` frames built strictly for Playwright QA and DOM extraction — it has no viewport scaling, slide-by-slide navigation, fullscreen mode, overview grid, speaker notes drawer, or print-to-PDF layout, and local `file://` image references break if the file is moved.

Users want the skill to generate **both** `presentation.pptx` and a standalone, presentation-ready `presentation.html` by default in Stage 6 so they can present directly in any browser or open the editable `.pptx` deck as needed.

Goals:
1. Introduce `scripts/compile-html.ts` (MCP-ready pure exports + CLI) that compiles a QA-verified `deck.html` (plus optional `plan.json` for deck title, language, and per-slide `speaker_notes`) into a single, self-contained, 100% offline `presentation.html` file.
2. Keep `deck.html` completely static and unmodified in Stages 3–5 so Playwright visual QA, DOM extraction, PPTX, and Google Slides pipelines remain 100% deterministic with zero regressions.
3. Deliver a stage-ready browser presentation experience in `presentation.html`:
   - Exact `1280x720px` 16:9 viewport scaling centered in any window or fullscreen display without altering slide CSS layout or reflowing text.
   - Keyboard (`Arrow` keys, `Space`, `PageUp`/`PageDown`, `Home`/`End`, direct digit jump + `Enter`), mouse/HUD button, touch swipe, and URL hash (`#slide-N` / `#N`) navigation.
   - Auto-hiding dark glass bottom presenter HUD + thin progress bar (stays silent during keyboard-only presenting; reveals on pointer move or focus).
   - Live Overview Grid (`G`) rendering all slides as scaled 16:9 thumbnails without cloning DOM nodes (preserving unique SVG `<defs>`/`<marker>` IDs).
   - Collapsible Speaker Notes drawer (`N`) backed by `plan.json` `speaker_notes` with current/next slide headers and an elapsed talk timer (Start/Pause/Reset).
   - Fullscreen toggle (`F`), Blackout/Pause screen (`B` or `.`), Keyboard Shortcuts modal (`?`), and exact 16:9 Print / Save as PDF (`@media print` + `@page { size: 1280px 720px; margin: 0; }`, shortcut `P`).
   - Automatic inlining of local `file://` and relative disk image/font assets (`<img src>`, SVG `<image href>`, CSS `url(...)`) as base64 `data:` URIs while leaving `http(s)://`, `data:`, and `#id` fragment URLs intact.
4. Update `SKILL.md` Stage 6, `package.json`, `scripts/install-skill.ts`, and `references/html-css-rules.md` so the skill generates **both** `presentation.pptx` and `presentation.html` by default and bundles `scripts/compile-html.ts` when installed.

## 2. Recorded Assumptions

Because `.paddlr.json` is absent (`pauseOnAmbiguity=false`):
1. **Default dual offline output:** Stage 6 generates both `presentation.pptx` and `presentation.html` by default unless the user explicitly asks for only one format.
2. **HTML-first fidelity:** `presentation.html` compiles directly from the QA-verified `deck.html` (rather than rebuilding HTML from `layout_ir.json`) so CSS tokens, web fonts, native vector SVGs, inline styles, and responsive browser rendering stay 100% faithful to Stage 4 screenshots.
3. **100% offline compilation:** Local `file://` and relative disk assets are inlined as base64 `data:` URIs for portability; remote `http(s)://` URLs (e.g., Unsplash photos, Google Fonts `<link>`) are preserved as-is without network calls during compilation.
4. **Zero extra runtime dependencies:** `scripts/compile-html.ts` uses only Node built-ins and existing `DeckPlanSchema` (Zod) with a deterministic HTML tag-balancing scanner that preserves slide and SVG markup verbatim.
5. **No interference with unrelated local changes:** `README.md` currently has uncommitted edits from another branch (`docs/concise-readme`); leave `README.md` untouched in this feature branch.
6. **English-only repository artifacts:** All code, docs, specs, plans, and tests remain strictly English to pass the repository's English-only audit test.

## 3. CLI & Module Contract (`scripts/compile-html.ts`)

- **CLI Usage:**
  ```bash
  npx tsx scripts/compile-html.ts --html <deck.html> --out <presentation.html> [--plan <plan.json>] [--title "<Presentation Title>"] [--no-inline-assets]
  ```
- **Stdout JSON:**
  ```json
  {"status":"ok","output":"./workspace/<slug>/presentation.html","slides":12}
  ```
- **Pure Programmatic Exports (MCP-ready):**
  - `compileHtml(options: CompileHtmlOptions): Promise<CompileHtmlResult>`
  - `buildPresentationHtml(input: BuildPresentationHtmlInput): BuildPresentationHtmlOutput`
  - `extractSlidesFromDeckHtml(deckHtml: string): ExtractedDeck`
- **Title Resolution Priority:** `--title` > `plan.meta.title` > `<title>` in `deck.html` > `"Presentation"`.
- **Error Handling:** Throws clear errors when `--html` file is missing, `--plan` JSON fails `DeckPlanSchema`, or input HTML contains zero `.slide-container` elements.

## 4. Acceptance Criteria

1. `npm run typecheck` exits `0`.
2. `npm test` exits `0` with all existing tests passing plus new unit & Playwright E2E tests covering:
   - `extractSlidesFromDeckHtml` (nested `<section>`, `<div class="slide-container">`, duplicate `data-slide-index`, comments, quoted `>` attributes, zero-slide rejection).
   - `buildPresentationHtml` & `compileHtml` (title/lang resolution, `--plan` speaker notes attachment, safe JSON escaping against `</script>` injection, local `file://` and relative image/CSS `url(...)` base64 inlining while preserving `https://` and `url(#id)` SVG markers).
   - Real Playwright browser verification of compiled `presentation.html` across templates (`sample_deck.html`, `field_notes_showcase.html`, `neo_tactile_showcase.html`, `pastel_pop_showcase.html`): zero pageerrors/console errors, exact `1280x720` active slide frame scaled cleanly to viewport, keyboard navigation (`ArrowRight`, `ArrowLeft`, `End`, `Home`, digit jump), URL hash `#slide-N` deep-linking, Overview Grid (`G`) showing all slides and jumping on click, Speaker Notes (`N`) displaying `plan.json` notes, Blackout (`B`), Help (`?`), and `@media print` rendering all slides cleanly.
   - CLI subprocess smoke test (`scripts/compile-html.ts` exit 0 and exit 1 on missing args) and `installSkill` bundling `scripts/compile-html.ts`.
3. `npx tsx scripts/install-skill.ts --no-fonts` syncs `SKILL.md` and `scripts/compile-html.ts` cleanly into `.agents/skills/slide-generator/`.
4. Smoke-compiling `workspace/observability-microservices/deck.html` + `plan.json` into a temporary `presentation.html` verifies zero console/page errors and smooth multi-slide navigation on an 18-slide Vietnamese deck.
