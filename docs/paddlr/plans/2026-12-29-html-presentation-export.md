# Implementation Plan: Standalone Interactive HTML Presentation Export

- **Date:** 2026-12-29
- **Spec:** [2026-12-29-html-presentation-export.md](../specs/2026-12-29-html-presentation-export.md)
- **Branch:** `feat/html-presentation-export`

## Verifiable Slices (Red -> Green -> Refactor)

### Slice 1: Failing TDD Tests (`scripts/__tests__/pipeline.test.ts`)
- Add unit tests for `extractSlidesFromDeckHtml`, `buildPresentationHtml`, and `compileHtml`:
  - Nested `<section>` inside `.slide-container`, `<div class="slide-container">`, quoted `>` in attributes, duplicate `data-slide-index` normalization, zero `.slide-container` error.
  - Title precedence (`--title` > `plan.meta.title` > deck `<title>` > `"Presentation"`), language fallback, `plan.json` speaker notes mapping, XSS-safe JSON embedding (`</script>` in notes/title).
  - Local `file://` and relative disk asset inlining (`<img src>`, CSS `url(...)`) to base64 `data:` URIs while preserving `https://`, `data:`, and `url(#markerId)`.
- Add Playwright E2E browser tests loading compiled `presentation.html` (from `sample_deck.html` + `sample_plan.json`, plus split-layout templates like `field_notes_showcase.html` and `neo_tactile_showcase.html`):
  - Zero `pageerror` and zero `console.error` messages.
  - Stage viewport scaling fits `1280x720` inside varied viewport dimensions without clipping or disturbing split `flex-direction: row` slide layouts.
  - Keyboard (`ArrowRight`, `ArrowLeft`, `End`, `Home`, digit jump + `Enter`), HUD click, and URL hash (`#slide-2`) navigation update active slide and counter accurately.
  - Overview Grid (`G`) displays all slides as scaled thumbnails without duplicating SVG IDs and clicking a thumbnail navigates back to Stage mode on that slide.
  - Speaker Notes drawer (`N`) shows the active slide's `speaker_notes` from `plan.json` and updates as slides change.
  - Blackout (`B`), Help overlay (`?`), and `Escape` dismissal work cleanly.
  - Emulated `print` media reveals all slides at `1280x720` and hides presenter HUD chrome.
- Update MCP-export and `installSkill` tests to assert `compileHtml`, `buildPresentationHtml`, and bundled `scripts/compile-html.ts`.
- Run `npm test` (confirm RED failure prior to implementation).

### Slice 2: Interactive HTML Presentation Compiler (`scripts/compile-html.ts`)
- Implement deterministic HTML tag-balancing parser (`extractSlidesFromDeckHtml`) preserving slide & SVG markup verbatim and capturing head assets/styles plus shared body extras.
- Implement offline local asset inliner (`file://` and relative paths -> memoized base64 `data:` URIs) for `<img>`, SVG `<image>`, and CSS `url(...)`.
- Author scoped presenter shell (`sg-pres-*`), responsive `1280x720` scaling stage, non-cloning Overview Grid, Speaker Notes drawer with elapsed talk timer, auto-hiding HUD, Blackout screen, Help modal, URL hash sync, touch swipe, and `@media print` 16:9 PDF layout.
- Expose CLI (`--html`, `--out`, `--plan`, `--title`, `--no-inline-assets`, `--help`) and pure exports (`compileHtml`, `buildPresentationHtml`, `extractSlidesFromDeckHtml`).

### Slice 3: Skill Workflow, Package Scripts & Installer Wiring
- Update `SKILL.md` frontmatter and Stage 6 to compile **both** `presentation.pptx` and `presentation.html` by default (100% offline), plus optional Google Slides.
- Add `"compile:html": "tsx scripts/compile-html.ts"` to `package.json`.
- Add `"compile-html.ts"` to `RUNTIME_SCRIPTS` in `scripts/install-skill.ts`.
- Update `references/html-css-rules.md` to note that `deck.html` remains static while Stage 6 `compile-html.ts` wraps it into interactive `presentation.html`.

### Slice 4: Verification, Real-Deck Smoke Test & Skill Sync
- Run `npm run typecheck` and `npm test` (confirm 100% GREEN including English-only audit).
- Run `npx tsx scripts/install-skill.ts --no-fonts` and verify `.agents/skills/slide-generator/scripts/compile-html.ts` and `.agents/skills/slide-generator/SKILL.md`.
- Smoke-compile `workspace/observability-microservices/deck.html` + `plan.json` into a temp `presentation.html` and verify in Playwright (0 errors, 18 slides navigable, speaker notes & overview grid working).
- Commit cleanly on `feat/html-presentation-export` (leaving untouched local edits in `README.md` unstaged/unmodified).
