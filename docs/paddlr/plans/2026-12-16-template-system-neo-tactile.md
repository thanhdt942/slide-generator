---
task_id: "pdl-2026-12-16-01"
title: "Add pluggable slide template architecture and neo-tactile template"
classification: 3
status: "completed"
playbook: "feature"
active_phase: "completed"
done_predicate: "npm run typecheck, npm test (including template registry, palette resolution, box-shadow, cached background, SVG isolation, pill/ellipse/dash/runs OOXML & GSlides, neo-tactile showcase pipeline, and zero-Vietnamese audit), templates CLI commands, LibreOffice-rendered PPTX visual inspection, palette-swap visual check, install-skill sync, sync-docs, and read-only code-review all pass with zero Critical/Important findings"
created_at: "2026-12-16T21:40:00+07:00"
updated_at: "2026-12-16T22:28:00+07:00"
---

# Implementation Plan: Pluggable Slide Template Architecture & `neo-tactile` Template

- **Date:** 2026-12-16
- **Specification:** [2026-12-16-template-system-neo-tactile.md](../specs/2026-12-16-template-system-neo-tactile.md)
- **ADR:** [ADR-0001](../decisions/0001-separate-templates-from-palettes.md)
- **Status:** completed

---

## 1. Objective & Scope

Analyze the 51-slide reference deck and implement a decoupled, extensible slide template system (`templates/<id>/`) in `slide-generator` where visual grammar, chrome, component stylesheets, and layout catalogs vary independently of color palettes. Ship `clean-minimal` (default) and `neo-tactile` (27 layouts, 3 palettes), a `scripts/templates.ts` CLI/library, and minimal backward-compatible extraction and compiler upgrades so tactile HTML/CSS renders cleanly to editable PowerPoint and Google Slides.

---

## 2. Throughput Checkpoint

- **Blocking first steps:** `mixHex` in `scripts/lib/colors.ts` plus Zod/JSON schema extensions in `scripts/lib/schemas.ts` and `schemas/*.schema.json` must land before template loading, extraction, and compilation code.
- **Independent workstreams:**
  1. Pipeline rendering upgrades (`extract-dom.ts`, `compile-pptx.ts`, `compile-gslides.ts`).
  2. Template loader/validator/CSS generator (`scripts/lib/templates.ts`, `scripts/templates.ts`).
  3. Template content packages (`templates/clean-minimal/`, `templates/neo-tactile/`, `templates/README.md`).
  4. Skill docs, installer, and showcase fixtures (`SKILL.md`, `references/`, `README.md`, `scripts/install-skill.ts`, `fixtures/neo_tactile_*`).
- **Shared mutable state:** `scripts/lib/schemas.ts` and `scripts/__tests__/pipeline.test.ts` are touched once per slice sequentially on the single branch `feat/template-system-neo-tactile`.
- **Smallest safe decomposition:** 6 sequential slices, each ending with `npm run typecheck` and targeted or full tests before moving on.

---

## 3. Tasks

### Task 1: Branch, Spec, ADR & Plan
- **Consumes:** Reference 51-slide deck analysis, existing repo baseline (`npm run typecheck` PASS, `npm test` 10/10 PASS on `f36f8c7`)
- **Produces:** Branch `feat/template-system-neo-tactile`, Spec, ADR-0001 + `DECISIONS.md`, canonical task plan
- [x] Step 1.1: Inspect repository pipeline, schemas, compilers, fonts, and baseline verification (`10/10 PASS`).
- [x] Step 1.2: Create branch `feat/template-system-neo-tactile` and commit Spec, ADR-0001, `DECISIONS.md`, and this plan.

### Task 2: Extend Schemas, Color Math, Extractor & Compilers
- **Consumes:** Task 1, `scripts/lib/{colors,schemas}.ts`, `schemas/*.schema.json`, `scripts/{extract-dom,compile-pptx,compile-gslides}.ts`
- **Produces:** `mixHex`, backward-compatible `DeckPlanSchema` / `LayoutIRSchema` + `TemplateManifestSchema`, mirrored Draft 2020-12 JSON Schemas, hard `box-shadow` & cached background rasterization & overlap-safe SVG isolation & `border_style` / `italic` / `runs` extraction, and PPTX/GSlides compiler support (exact pill `rectRadius`, ellipse, dash, italic, inline runs, background image)
- [x] Step 2.1: Add `mixHex` in `scripts/lib/colors.ts` and extend `scripts/lib/schemas.ts` + `schemas/{plan,layout-ir,template}.schema.json`.
- [x] Step 2.2: Update `scripts/extract-dom.ts` with cached background-pattern capture, zero-blur `box-shadow` extraction, dashed/dotted borders, `italic` + inline `runs`, and overlap-safe SVG raster isolation.
- [x] Step 2.3: Update `scripts/compile-pptx.ts` and `scripts/compile-gslides.ts` for background images, exact pill/ellipse geometry, dash styles, `italic`, and inline `runs`.
- [x] Step 2.4: Add unit and end-to-end tests in `scripts/__tests__/pipeline.test.ts`, run `npm run typecheck && npm test`, and commit Slice 2.

### Task 3: Template Registry, Palette Resolution & CLI
- **Consumes:** Task 2
- **Produces:** `scripts/lib/templates.ts` (pure reusable functions), `scripts/templates.ts` (`list`, `inspect`, `css`, `validate`), `package.json` `"templates"` script
- [x] Step 3.1: Implement `resolvePalette`, `listTemplates`, `loadTemplate`, `renderTemplateCss`, and `validatePlanAgainstTemplate` in `scripts/lib/templates.ts`.
- [x] Step 3.2: Implement CLI wrapper `scripts/templates.ts` and register `"templates"` in `package.json`.

### Task 4: Author `clean-minimal` & `neo-tactile` Template Packages
- **Consumes:** Task 2, Task 3
- **Produces:** `templates/README.md`, `templates/clean-minimal/{template.json,style.css,GUIDE.md}`, `templates/neo-tactile/{template.json,style.css,GUIDE.md}`
- [x] Step 4.1: Author `templates/clean-minimal/` preserving all 3 palettes, 10 layouts, and flat hairline styling.
- [x] Step 4.2: Author `templates/neo-tactile/` with 3 palettes (`indigo-orange`, `forest-amber`, `charcoal-coral`), token-driven `style.css` covering the full component kit, and `GUIDE.md` covering all 27 layouts and presentation pacing rules.
- [x] Step 4.3: Author `templates/README.md`, add template registry/CSS/validation tests + recursive `templates/**` English audit, run `npm run typecheck && npm test`, and commit Slice 3+4.

### Task 5: Update Skill Docs, Installer & Showcase Fixtures
- **Consumes:** Task 4
- **Produces:** Updated `scripts/install-skill.ts`, `SKILL.md`, `references/{design-system,html-css-rules,schemas}.md`, `README.md`, `fixtures/neo_tactile_plan.json`, `fixtures/neo_tactile_showcase.html`
- [x] Step 5.1: Update `scripts/install-skill.ts` to include `templates` dir and `templates.ts` script.
- [x] Step 5.2: Update `SKILL.md`, `references/design-system.md`, `references/html-css-rules.md`, `references/schemas.md`, and `README.md`.
- [x] Step 5.3: Author `fixtures/neo_tactile_plan.json` and 14-slide `fixtures/neo_tactile_showcase.html` (generated using `scripts/templates.ts css`), extend `pipeline.test.ts` to verify full showcase pipeline, and commit Slice 5.

### Task 6: Real-Surface Verification & Visual Inspection
- **Consumes:** Task 5
- **Produces:** Verified Playwright QA PNGs, LayoutIR, PPTX, LibreOffice-rendered PPTX PNGs, palette-swap visual check (`forest-amber`), synced `.agents/skills/slide-generator/`
- [x] Step 6.1: Run `npm run typecheck`, `npm test`, and `scripts/templates.ts` CLI checks (`list`, `validate`, `css`).
- [x] Step 6.2: Run `qa-screenshot` -> `extract-dom` -> `compile-pptx` on `fixtures/neo_tactile_showcase.html` in a temporary workspace dir; convert `.pptx` via LibreOffice + `pdftoppm`; visually inspect key HTML QA PNGs and LibreOffice PPTX PNGs; fix any visual defects found.
- [x] Step 6.3: Generate and visually verify a `forest-amber` palette-swapped render of the same showcase markup (proving palette vs. layout decoupling).
- [x] Step 6.4: Run `npx tsx scripts/install-skill.ts --no-fonts`, confirm mirror parity with `diff -rq`, and clean up temporary workspace output.

### Task 7: Doc Sync, Independent Code Review & Finalize
- **Consumes:** Task 6
- **Produces:** Doc-sync check, read-only code review report (zero Critical/Important), completed plan, and reviewable PR stacked on `refactor/english-skill`
- [x] Step 7.1: Check spec/ADR/README alignment against `git diff refactor/english-skill..HEAD`.
- [x] Step 7.2: Run read-only reviewer subagent; resolve any Critical/Important findings and re-verify.
- [x] Step 7.3: Update this plan to `completed` with verbatim verification evidence, commit, push branch, and open ready-for-review PR (or report if blocked).

---

## 4. Verification & Evidence

| Check | Command | Status | Evidence |
|---|---|---|---|
| Baseline typecheck | `npm run typecheck` | **PASS** | Exit 0 (`tsc --noEmit`) |
| Baseline tests | `npm test` | **PASS** | Exit 0 (`tests 10, pass 10, fail 0`) |
| Final typecheck | `npm run typecheck` | **PASS** | Exit 0 (`tsc --noEmit`, `strict: true`, `NodeNext`) |
| Final automated suite | `npm test` | **PASS** | Exit 0 (`tests 13, pass 13, fail 0`, 5504.96ms; covers `mixHex` NaN guard, cached bg pattern, hard `box-shadow`, dashed/dotted borders, `IMG` shadow + empty-`src` skip, bare-text flex centering, `currentColor` SVG isolation, scoped `<a:r>` italic/color & multi-run newline OOXML, structured Google Slides `stretchedPictureFill`/`FIXED_RANGE`, `DeckPlanSchema` preset-only/partial override, `renderCssForPlan` dependent-tint clearing, `validatePlanAgainstTemplate`, `CliUsageError`, 9 `loadTemplate` failure paths, `installSkill`, recursive `templates/**` zero-Vietnamese audit, embedded showcase CSS parity) |
| Templates CLI | `npx tsx scripts/templates.ts list`, `validate --plan fixtures/sample_plan.json`, `validate --plan fixtures/neo_tactile_plan.json`, conflicting `--plan` + `--palette` | **PASS** | Exit 0 for `list` (`clean-minimal` 10 layouts, `neo-tactile` 27 layouts) and both `validate` runs (`errors: [], warnings: []`); exit 1 (`CliUsageError`) for `--plan` + `--palette` |
| Showcase pipeline & LibreOffice visual check | `qa-screenshot` -> `extract-dom` -> `compile-pptx` -> `libreoffice --headless --convert-to pdf` -> `pdftoppm` on `fixtures/neo_tactile_showcase.html` | **PASS** | Exit 0 (`total_slides: 14`, `overflow_slides: []`, `elements: 535`, 2 raster PNGs: `bg_pattern_01.png` + `slide_09_raster_01.png`); HTML & LibreOffice PPTX PNGs visually inspected (caught and fixed PptxGenJS multi-run `\n` paragraph-split bug, `.nt-prompt` min-height alignment, `.nt-accent` specificity, Slide 9 spacing, and Slide 7 proportional `13px`/`24px` bars) |
| Palette-swap visual check | `scripts/templates.ts css --template neo-tactile --palette forest-amber` injected into showcase + `qa-screenshot` | **PASS** | Exit 0 (`total_slides: 14`, `overflow_slides: []`); visually inspected Slides 1 & 6 showing full forest-green/amber restyle with zero markup edits |
| Workspace skill mirror | `npx tsx scripts/install-skill.ts --no-fonts` + `diff -rq` across `SKILL.md`, `references`, `schemas`, `templates`, `scripts/lib` | **PASS** | Exit 0 (`files_copied: 30`, `MIRROR_OK`) |
| Doc sync | Spec, ADR-0001, `DECISIONS.md`, `SKILL.md`, `references/`, `README.md`, `templates/` compared against `f36f8c7..HEAD` | **PASS** | Aligned (updated layout count 26 -> 27, showcase 12 -> 14, `palette` optionality when `palette_preset` is set, `README.md` bundle list & schema count 4 -> 5) |
| Independent code review | Read-only reviewer subagent (Round 1 `f36f8c7..4a85d1b`, Round 2 `4a85d1b..15acda8`) | **PASS** | Round 1: `Request Changes` (1 Critical, 5 Important, 7 Nits) — all fixed in `15acda8`. Round 2: `Approve with Nits` (0 Critical, 0 Important, 3 minor optional nits) — all 3 nits also fixed and re-verified |

---

## 5. Decisions & Trade-offs

- Recorded in [ADR-0001](../decisions/0001-separate-templates-from-palettes.md).
