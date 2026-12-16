---
task_id: "pdl-2026-12-17-01"
title: "Add field-notes editorial template and native rotation/highlight/filter primitives"
classification: 2
status: "completed"
playbook: "feature"
active_phase: "completed"
done_predicate: "npm run typecheck, npm test (including WCAG contrast tokens, rotation/highlight/grayscale extraction and PPTX/GSlides compilation, field-notes manifest validation, showcase pipeline + CSS parity, and zero-Vietnamese audit), templates CLI checks, Playwright 2x QA + LibreOffice PPTX visual inspection, broadside palette-swap visual check, install-skill mirror sync, sync-docs, and read-only code-review all pass with zero Critical/Important findings"
created_at: "2026-12-17T00:29:00+07:00"
updated_at: "2026-12-17T01:06:00+07:00"
---

# Implementation Plan: `field-notes` Editorial Template & Native Pipeline Primitives

- **Date:** 2026-12-17
- **Specification:** [2026-12-17-template-field-notes.md](../specs/2026-12-17-template-field-notes.md)
- **ADR:** [ADR-0001](../decisions/0001-separate-templates-from-palettes.md) (extended backward-compatibly; no superseding ADR required)
- **Status:** completed

---

## 1. Objective & Scope

Analyze the 9-slide *User Research* reference deck and ship `templates/field-notes/` (*Editorial Field Notes*), a third structural template distinct in layout grammar from `clean-minimal` and `neo-tactile` (warm paper, zero cards, open-bottom hairline rules, sharp `0px` inline highlighter, `-3deg` tilted tape labels, single dark interstitial slide, and full-bleed monochrome photography) while staying orthogonal to color palettes. Add four minimal, backward-compatible pipeline upgrades (`rotation_deg`, inline `<mark>` `TextRun.background_color`, isolated rasterization of CSS-filtered `<img>`, and WCAG contrast tokens `--sg-on-accent` / `--sg-accent-on-dark`) so exported PowerPoint and Google Slides stay faithful and natively editable.

---

## 2. Throughput Checkpoint

- **Blocking first steps:** Pure helpers (`colors.ts` WCAG contrast, `geometry.ts` rotation/text-buffer) and backward-compatible schema additions (`scripts/lib/schemas.ts`, `schemas/{layout-ir,template}.schema.json`) must land before extractor, compiler, and template work.
- **Independent workstreams:**
  1. Pipeline primitives (`colors.ts`, `geometry.ts`, `schemas.ts`, `templates.ts`, `extract-dom.ts`, `compile-pptx.ts`, `compile-gslides.ts`) driven by TDD.
  2. Template package (`templates/field-notes/{template.json,style.css,GUIDE.md}`).
  3. Showcase fixture, preview gallery, docs, and skill mirror (`fixtures/field_notes_*`, `assets/templates/field-notes-*.png`, `templates/README.md`, `references/`, `SKILL.md`, `README.md`, `.agents/skills/slide-generator/`).
- **Shared mutable state:** `scripts/__tests__/pipeline.test.ts` and `scripts/lib/schemas.ts` are edited sequentially per slice on the single branch `feat/template-field-notes`.
- **Smallest safe decomposition:** 6 sequential slices, each verified before advancing and committed with Conventional Commits.

---

## 3. Tasks

### Task 1: Branch, Spec & Plan
- **Consumes:** 9-slide reference deck analysis, repository baseline (`npm run typecheck` PASS, `npm test` 13/13 PASS on `a736e2b`), PptxGenJS/LibreOffice rotation + `<a:highlight>` prototype
- **Produces:** Branch `feat/template-field-notes`, spec, and canonical task plan
- [x] Step 1.1: Inspect repository, run baseline checks (`13/13 PASS`), and verify PptxGenJS `rotate` and `<a:highlight>` rendering in LibreOffice Impress.
- [x] Step 1.2: Create branch `feat/template-field-notes`, write Spec and Plan, and commit.

### Task 2: Pipeline Primitives (TDD)
- **Consumes:** Task 1, `scripts/lib/{colors,schemas,templates}.ts`, `schemas/{layout-ir,template}.schema.json`, `scripts/{extract-dom,compile-pptx,compile-gslides}.ts`
- **Produces:** WCAG contrast helpers, `scripts/lib/geometry.ts`, schema extensions, `--sg-on-accent` / `--sg-accent-on-dark`, `<mark>` inline highlight + `rotation_deg` + filtered `<img>` extraction, PPTX & Google Slides compilation support, refreshed `fixtures/neo_tactile_showcase.html` generated CSS block
- [x] Step 2.1 (RED): Write failing behavioral tests in `scripts/__tests__/pipeline.test.ts` for WCAG contrast, geometry helpers, rotated shape/text extraction & PPTX/GSlides compilation, `<mark>` inline highlight extraction & PPTX/GSlides compilation, and filtered `<img>` monochrome rasterization. Verify failure for the expected reason.
- [x] Step 2.2 (GREEN): Implement `colors.ts`, `geometry.ts`, `schemas.ts` + JSON schemas, `templates.ts` (`on_accent`, `accent_on_dark`), `extract-dom.ts`, `compile-pptx.ts`, and `compile-gslides.ts`; refresh embedded generated CSS block in `fixtures/neo_tactile_showcase.html`.
- [x] Step 2.3: Run `npm run typecheck && npm test` and verify all tests pass; commit Slice 2.

### Task 3: Author `field-notes` Template Package
- **Consumes:** Task 2
- **Produces:** `templates/field-notes/{template.json,style.css,GUIDE.md}` (1 palette `acid-lime`, 15 components, 13 layouts)
- [x] Step 3.1: Write `templates/field-notes/template.json`, token-driven `style.css` (`fn-*` classes, `--sg-*` tokens only inside `.slide-container`), and `GUIDE.md` (grammar, cadence, 13-layout catalog, copy-ready HTML recipes).
- [x] Step 3.2: Add `field-notes` registry/cross-palette assertions in `pipeline.test.ts`, run `npm run typecheck && npm test` and `scripts/templates.ts` CLI checks, and commit Slice 3.

### Task 4: Showcase Fixture, Previews & Documentation
- **Consumes:** Task 3
- **Produces:** `fixtures/field_notes_plan.json`, `fixtures/field_notes_showcase.html`, `templates/README.md`, `references/{design-system,html-css-rules,schemas}.md`, `SKILL.md`, `README.md`
- [x] Step 4.1: Author `fixtures/field_notes_plan.json` (11 slides, generic product discovery topic) and `fixtures/field_notes_showcase.html` with generated CSS markers and embedded resized original color JPEG-in-`<img>` scenes.
- [x] Step 4.2: Extend `pipeline.test.ts` with `field_notes_showcase.html` validation, CSS parity, QA overflow, extraction (monochrome PNG check, rotated tags, `<mark>` runs), and PPTX OOXML assertions.
- [x] Step 4.3: Update `templates/README.md`, `references/{design-system,html-css-rules,schemas}.md`, `SKILL.md`, and `README.md`.

### Task 5: Real-Surface Verification, Preview Assets & Skill Mirror
- **Consumes:** Task 4
- **Produces:** Verified QA PNGs, LibreOffice PPTX PNGs, `broadside` palette-swap QA PNGs, `assets/templates/field-notes-{1..6}.png`, synced `.agents/skills/slide-generator/`
- [x] Step 5.1: Run `qa-screenshot` -> `extract-dom` -> `compile-pptx` -> `libreoffice --headless --convert-to pdf` -> `pdftoppm` on `fixtures/field_notes_showcase.html` in a temporary directory; visually inspect HTML QA PNGs and LibreOffice PPTX PNGs; fix any visual issues and re-verify.
- [x] Step 5.2: Generate and visually inspect a `broadside` palette-swapped QA render (plus `strategic-indigo` CLI CSS check) to verify contrast tokens and palette-vs-layout decoupling.
- [x] Step 5.3: Save 6 representative showcase PNGs to `assets/templates/field-notes-{1..6}.png`, update `README.md` gallery references and test badge count, run `npx tsx scripts/install-skill.ts --no-fonts`, verify `diff -rq` parity, run `npm run typecheck && npm test`, clean up temp dir, and commit Slice 4+5.

### Task 6: Doc Sync, Independent Code Review & PR
- **Consumes:** Task 5
- **Produces:** Doc-sync check, read-only code review report (zero Critical/Important), completed plan, pushed branch, ready-for-review PR
- [x] Step 6.1: Run `sync-docs` comparing `main..HEAD` against the spec and ADR-0001.
- [x] Step 6.2: Dispatch independent read-only reviewer subagent using `code-review/code-reviewer.md`; fix any Critical/Important findings and re-verify.
- [x] Step 6.3: Update this plan to `completed` with verbatim verification evidence, commit, push `feat/template-field-notes`, and open a ready-for-review PR with `gh pr create`.

---

## 4. Verification & Evidence

| Check | Command | Status | Evidence |
|---|---|---|---|
| Baseline typecheck | `npm run typecheck` | **PASS** | Exit 0 (`tsc --noEmit`) |
| Baseline tests | `npm test` | **PASS** | Exit 0 (`tests 13, pass 13, fail 0`, 5501.96ms) |
| Rotation + highlight prototype | PptxGenJS `rotate: -3` / `357` + `highlight: "D8FF3E"` -> LibreOffice PDF -> PNG | **PASS** | Exit 0; OOXML emitted `rot="-180000"`, `rot="21420000"`, `<a:highlight><a:srgbClr val="D8FF3E"/></a:highlight>`; PNG visually verified crisp rotation and single-box inline highlight |
| TDD RED (Cycle A & B) | `npm test` before `geometry.ts` and before extractor/compiler updates | **PASS** | Cycle A failed with `ERR_MODULE_NOT_FOUND` for `scripts/lib/geometry.js`; Cycle B failed `14/15` on `AssertionError: Expected single TextNode with runs for 'Is it confirmed?'` |
| Typecheck & full test suite | `npm run typecheck && npm test` | **PASS** | Exit 0 (`tsc --noEmit`; `tests 16, pass 16, fail 0`, 9777.65ms) |
| Templates CLI | `list`, `inspect --template field-notes`, `validate --plan fixtures/field_notes_plan.json`, `css --template field-notes --palette broadside`, `css --template field-notes --palette strategic-indigo` | **PASS** | Exit 0; `validate` returned `valid: true, errors: [], warnings: []` |
| Showcase QA & LibreOffice PPTX | `qa-screenshot` -> `extract-dom` -> `compile-pptx` -> `libreoffice` -> `pdftoppm` on `fixtures/field_notes_showcase.html` | **PASS** | Exit 0 (`total_slides: 11`, `overflow_slides: []`, `elements: 117`, 4 monochrome raster PNGs). Round-1 visual QA caught `scrollHeight > clientHeight` on tight `fn-title` / rotated `fn-header` and LibreOffice wrapping on shrink-wrapped `align-items: flex-start` headings; fixed in `templates/field-notes/style.css` and re-verified cleanly across all 11 slides |
| Palette-swap visual check | `scripts/templates.ts css --template field-notes --palette broadside` injected into showcase + `qa-screenshot` | **PASS** | Exit 0 (`total_slides: 11`, `overflow_slides: []`); visually inspected Slides 1, 2, 5, 6, 8 confirming black reverse-tape labels with white `--sg-on-accent` text and fire-orange `#E85D26` `--sg-accent-on-dark` kicker on `#111111` |
| Skill mirror sync | `npx tsx scripts/install-skill.ts --no-fonts` + `diff -rq` | **PASS** | Exit 0 (`files_copied: 34`, `MIRROR_OK`) |
| Doc sync | `git diff --stat a736e2b..HEAD` + stale-count `grep` vs. spec and ADR-0001 | **PASS** | Aligned (updated 14 -> 15 components, `1.5px` -> `2px` strong rule, `22` -> `24` palette tokens, pure 2D `DOMMatrix` & `el.complete` spec wording, `semantic_warn`, resized JPEG showcase note, `README.md` `scripts/lib/` summary) |
| Independent code review | Read-only reviewer subagent (Round 1 `a736e2b..d1cc659`, Round 2 `d1cc659..edc5bac`) | **PASS** | Round 1: `Request Changes` (0 Critical, 3 Important, 5 Nits) — all fixed in `edc5bac`. Round 2: `Approve with Nits` (0 Critical, 0 Important, 5 Nits) — all 5 remaining nits fixed and re-verified |

---

## 5. Decisions & Trade-offs

- **Native `rotation_deg` vs. rasterizing tilted labels:** Native `rotation_deg` preserves editability of tilted tape tags and stamps in both PowerPoint (`rotate`) and Google Slides (centered 2D affine transform).
- **Native `<mark>` inline `background_color` vs. split nodes:** Collapsing borderless, shadowless, square `<mark>` into `TextNode.runs[]` keeps headlines as a single editable text box with reflowing highlight, while preserving existing `<span class="highlight">` split-badge behavior verified by `pipeline.test.ts`.
- **Isolated rasterization of CSS-filtered `<img>` vs. OOXML `<a:grayscl/>`:** PptxGenJS lacks a public grayscale option and Google Slides API lacks a saturation/grayscale filter; isolated Chromium rasterization preserves `grayscale`, `contrast`, and `object-fit: cover` identically across both targets without altering `ImageNodeSchema`.
- **Derived `--sg-on-accent` / `--sg-accent-on-dark` vs. hardcoded colors:** Computing WCAG 2.1 contrast tokens in `resolvePalette()` guarantees readable text on both high-luminance `#D8FF3E` and dark accents like `broadside` (`#1A1A18`) with zero changes to `PaletteSchema` or sibling templates.
