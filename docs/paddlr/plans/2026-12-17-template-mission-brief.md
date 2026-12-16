---
task_id: "pdl-2026-12-17-02"
title: "Add mission-brief technical-ops template and native table fidelity primitives"
classification: 2
status: "completed"
playbook: "feature"
active_phase: "completed"
done_predicate: "npm run typecheck, npm test (including TableNode schema/extraction/PPTX/GSlides fidelity, mission-brief manifest validation, 8-preset WCAG contrast, 12-slide showcase pipeline + CSS parity, and zero-Vietnamese audit), templates CLI checks, Playwright 2x QA + LibreOffice PPTX visual inspection, cross-palette SVG/block swap visual check, install-skill mirror sync, sync-docs, and read-only code-review all pass with zero Critical/Important findings"
created_at: "2026-12-17T01:14:00+07:00"
updated_at: "2026-12-17T01:49:00+07:00"
---

# Implementation Plan: `mission-brief` Technical-Ops Template & Native Table Fidelity

- **Date:** 2026-12-17
- **Specification:** [2026-12-17-template-mission-brief.md](../specs/2026-12-17-template-mission-brief.md)
- **ADR:** [ADR-0001](../decisions/0001-separate-templates-from-palettes.md) (extended backward-compatibly; no superseding ADR required)
- **Status:** completed

---

## 1. Objective & Scope

Analyze the 9-slide *Go-to-Market Plan* reference deck and ship `templates/mission-brief/` (*Mission Brief*), a fourth structural template distinct in layout grammar from `clean-minimal`, `field-notes`, and `neo-tactile` (flat borderless `0px` tonal blocks, full-width dark top rail, hairline metadata footer, surgical signal bars, dark bookends, zero photography, and token-colored radial-gauge SVG instrumentation) while keeping color palettes independently swappable. Add minimal, backward-compatible native table fidelity fields (`col_widths_px`, `row_heights_px`, `border_color`, `border_width_px`, `cell_padding_x_px`, `cell_padding_y_px`, and `cell.font_family`) across schemas, `extract-dom.ts`, `compile-pptx.ts`, and `compile-gslides.ts` so semantic zebra tables export cleanly with faithful borders and column widths.

---

## 2. Throughput Checkpoint

- **Blocking first steps:** Backward-compatible schema additions (`scripts/lib/schemas.ts`, `schemas/{layout-ir,template}.schema.json`) must land before extractor, compiler, and template manifest validation.
- **Independent workstreams:**
  1. Native table fidelity primitives (`schemas.ts`, JSON schemas, `extract-dom.ts`, `compile-pptx.ts`, `compile-gslides.ts`) driven by TDD.
  2. Template package (`templates/mission-brief/{template.json,style.css,GUIDE.md}`).
  3. Showcase fixture, preview gallery, docs, and skill mirror (`fixtures/mission_brief_*`, `assets/templates/mission-brief-*.png`, `templates/README.md`, `references/`, `SKILL.md`, `README.md`, `.agents/skills/slide-generator/`).
- **Shared mutable state:** `scripts/__tests__/pipeline.test.ts` and `scripts/lib/schemas.ts` are edited sequentially per slice on the single branch `feat/template-mission-brief`.
- **Smallest safe decomposition:** 6 sequential slices, each verified before advancing and committed with Conventional Commits.

---

## 3. Tasks

### Task 1: Branch, Spec & Plan
- **Consumes:** 9-slide reference deck analysis, repository baseline (`npm run typecheck` PASS, `npm test` 16/16 PASS on `c69ac98`), PptxGenJS borderless table & WCAG contrast prototypes
- **Produces:** Branch `feat/template-mission-brief`, spec, and canonical task plan
- [x] Step 1.1: Inspect repository, run baseline checks (`16/16 PASS`), check `midnight-signal` WCAG contrast ratios, and prototype PptxGenJS `border: { type: "none" }`, `colW`, `rowH`, `fontFace`, and `margin` OOXML output.
- [x] Step 1.2: Create branch `feat/template-mission-brief`, write Spec and Plan, and commit.

### Task 2: Schema Extensions & Native Table Fidelity (TDD)
- **Consumes:** Task 1, `scripts/lib/schemas.ts`, `schemas/{layout-ir,template}.schema.json`, `scripts/{extract-dom,compile-pptx,compile-gslides}.ts`
- **Produces:** `"tonal_block"` / `"radial_gauge"` manifest enums, optional `TableNode`/`TableCell` fields with Zod length validation, DOM table extraction, and PPTX/Google Slides compilation
- [x] Step 2.1 (RED): Write failing behavioral tests in `scripts/__tests__/pipeline.test.ts` for `TableNodeSchema` length parity, borderless vs. bordered uneven-width table extraction, PPTX OOXML (`<a:noFill/>`, `<a:gridCol>`, `<a:tr h>`, `<a:latin>`, `<a:tcPr marL>`), and Google Slides requests (`updateTableBorderProperties`, `updateTableColumnProperties`, `updateTableRowProperties`, `fontFamily`, `contentAlignment`). Verify failure for the expected reason.
- [x] Step 2.2 (GREEN): Implement `scripts/lib/schemas.ts`, `schemas/{layout-ir,template}.schema.json`, `scripts/extract-dom.ts`, `scripts/compile-pptx.ts`, and `scripts/compile-gslides.ts`.
- [x] Step 2.3: Run `npm run typecheck && npm test` and verify all tests pass (including `sample_deck.html` exact `10,972,800` EMU table width); commit Slice 2.

### Task 3: Author `mission-brief` Template Package
- **Consumes:** Task 2
- **Produces:** `templates/mission-brief/{template.json,style.css,GUIDE.md}` (1 palette `midnight-signal`, 15 components, 13 layouts)
- [x] Step 3.1: Write `templates/mission-brief/template.json`, token-driven `style.css` (`mb-*` classes, zero hardcoded hex colors inside `.slide-container`), and `GUIDE.md` (grammar, cadence, 13-layout catalog, copy-ready HTML and token-colored SVG recipes).
- [x] Step 3.2: Extend `pipeline.test.ts` with `mission-brief` registry, 4-template distinct `card_style`/`header_style`, 8-preset WCAG contrast, `semantic_warn` contrast, no-hardcoded-hex, and cross-palette CSS checks; run `npm run typecheck && npm test` and `scripts/templates.ts` CLI checks; commit Slice 3.

### Task 4: Showcase Fixture, Previews & Documentation
- **Consumes:** Task 3
- **Produces:** `fixtures/mission_brief_plan.json`, `fixtures/mission_brief_showcase.html`, `templates/README.md`, `references/{design-system,html-css-rules,schemas}.md`, `SKILL.md`, `README.md`
- [x] Step 4.1: Author `fixtures/mission_brief_plan.json` (12 slides, original *NORTHSTAR — 2027 Field Launch Plan* topic) and `fixtures/mission_brief_showcase.html` with generated CSS markers and crisp token-colored inline SVGs.
- [x] Step 4.2: Extend `pipeline.test.ts` with `mission_brief_showcase.html` validation, CSS parity, QA overflow, extraction (borderless uneven-width tables, native grouped bar shapes, isolated SVG rasters, dark bookends), and PPTX OOXML assertions.
- [x] Step 4.3: Update `templates/README.md`, `references/{design-system,html-css-rules,schemas}.md`, `SKILL.md`, and `README.md`.

### Task 5: Real-Surface Verification, Preview Assets & Skill Mirror
- **Consumes:** Task 4
- **Produces:** Verified QA PNGs, LibreOffice PPTX PNGs, cross-palette swap QA PNGs, `assets/templates/mission-brief-{1..6}.png`, synced `.agents/skills/slide-generator/`
- [x] Step 5.1: Run `qa-screenshot` -> `extract-dom` -> `compile-pptx` -> `libreoffice --headless --convert-to pdf` -> `pdftoppm` on `fixtures/mission_brief_showcase.html` in a temporary directory; visually inspect HTML QA PNGs and LibreOffice PPTX PNGs; fix any visual issues and re-verify.
- [x] Step 5.2: Generate and visually inspect a `strategic-indigo` (or `broadside`) palette-swapped QA render (plus CLI CSS checks for both) to confirm automatic SVG and tonal-block recoloring without markup edits.
- [x] Step 5.3: Save 6 representative showcase PNGs to `assets/templates/mission-brief-{1..6}.png`, update `README.md` gallery references and test badge count, run `npx tsx scripts/install-skill.ts --no-fonts`, verify `diff -rq` parity, run `npm run typecheck && npm test`, clean up temp dir, and commit Slice 4+5.

### Task 6: Doc Sync, Independent Code Review & PR
- **Consumes:** Task 5
- **Produces:** Doc-sync check, read-only code review report (zero Critical/Important), completed plan, pushed branch, ready-for-review PR
- [x] Step 6.1: Run `sync-docs` comparing `main..HEAD` against the spec and ADR-0001.
- [x] Step 6.2: Dispatch independent read-only reviewer subagent using `code-review`; fix any Critical/Important findings and re-verify.
- [x] Step 6.3: Update this plan to `completed` with verbatim verification evidence, commit, push `feat/template-mission-brief`, and open a ready-for-review PR with `gh pr create`.

---

## 4. Verification & Evidence

| Check | Command | Status | Evidence |
|---|---|---|---|
| Baseline typecheck | `npm run typecheck` | **PASS** | Exit 0 (`tsc --noEmit`) |
| Baseline tests | `npm test` | **PASS** | Exit 0 (`tests 16, pass 16, fail 0`, 9916.74ms) |
| Palette WCAG contrast | `node --import tsx` calling `contrastRatio` / `pickContrastColor` | **PASS** | `#E84B1C` vs `#0E1626` = `4.70`, vs `#F4F6FA` = `3.56`; `#4A586E` vs `#F4F6FA` = `6.66`; `#C5D0E0` vs `#0E1626` = `11.60`; `#0E1626` vs `#DFE8F6` = `14.65`; `#B4340E` vs `#FDE7DF` = `5.14` |
| PptxGenJS table & margin prototype | `addTable` (`border: { type: "none" }`, `colW`, `rowH`, `h`, `fontFace`, `margin` boundary `py = 0, 1, 1.33, 4/3, 16`) | **PASS** | `cols: [1971675, 2628900, 4610100, 1762125]` (sum `10972800`), `rows: [571500, 876300, 876300]`, `<a:noFill/>`, `cy="1428750"`, and exact `marL="152400"` for `(0, 16)` / `(1, 16)` |
| TDD RED (Task 2) | `node --import tsx --test --test-name-pattern="table fidelity" scripts/__tests__/pipeline.test.ts` | **PASS** | Failed as expected (`1/1 fail`, `AssertionError: Missing expected exception` on `TableNodeSchema.parse` with mismatched `col_widths_px`) |
| Typecheck & full test suite | `npm run typecheck && npm test` | **PASS** | Exit 0 (`tsc --noEmit`; `tests 18, pass 18, fail 0`, covering table fidelity, `accent_on_light` across all 8 presets + dark/light overrides, 4-template distinct `card_style`/`header_style`, 12-slide showcase CSS parity + dark-blue SVG pixel check, zero-Vietnamese audit) |
| Templates CLI | `list`, `inspect --template mission-brief`, `validate --plan fixtures/mission_brief_plan.json`, `css --template mission-brief --palette strategic-indigo`, `css --template mission-brief --palette broadside` | **PASS** | Exit 0; `validate` returned `valid: true, errors: [], warnings: []` |
| Showcase QA & LibreOffice PPTX | `qa-screenshot` -> `extract-dom` -> `compile-pptx` -> `libreoffice` -> `pdftoppm` on `fixtures/mission_brief_showcase.html` | **PASS** | Exit 0 (`total_slides: 12`, `overflow_slides: []`, `elements: 192`). Round-1 visual QA caught Slide 7 divider `line-height: 1.1` glyph overflow, Slide 2 row 05 2-line wrap, LibreOffice premultiplied-alpha halo around transparent circular dials (Slides 4 & 8), and Slide 11 col 3 widow line; fixed and re-verified across all 12 slides |
| Palette-swap visual check | `strategic-indigo` and `broadside` CSS injected into showcase + `qa-screenshot` | **PASS** | Exit 0 (`SWAP_INDIGO: 12 overflow: []`, `SWAP_BROADSIDE: 12 overflow: []`); Round-1 visual check caught `broadside` dark `#1A1A18` accent colliding with `#111111` ink bars; fixed via `--mb-signal` + `--sg-accent-on-light` (`#E85D26` promoted) and re-verified Slides 4, 6, 9 |
| Skill mirror sync | `npx tsx scripts/install-skill.ts --no-fonts` + `diff -rq` | **PASS** | Exit 0 (`files_copied: 37`, `MIRROR_OK`) |
| Doc sync | `git diff --stat c69ac98..HEAD` + stale-count `grep` vs. spec and ADR-0001 | **PASS** | Aligned (`NO_STALE_COUNTS`; updated spec for `--sg-accent-on-light`, 25 palette tokens, 8 distinct layouts + 5 companions, `margin[0] >= 1` unit switch, `h` alongside `rowH`, GSlides column rebalancing, `tr`/`thead` borders, `<col span>`, single-field borders, and `alignMiddle`) |
| Independent code review | Read-only reviewer subagent (Round 1 `c69ac98..6960a29`, Round 2 `6960a29..5aef091`) | **PASS** | Round 1: `Request Changes` (1 Critical, 4 Important, 6 Nits) — all fixed in `5aef091`. Round 2: `Approve with Nits` (0 Critical, 0 Important, 1 Nit) — optional nit applied and re-verified |

---

## 5. Decisions & Trade-offs

- **Native `TableNode` upgrades vs. Flexbox-simulated tables:** Extending `TableNode` backward-compatibly with optional `col_widths_px`, `row_heights_px`, `border_color`, `border_width_px`, `cell_padding_*_px`, and `cell.font_family` keeps Slides 4 and 8 natively editable as real tables in PowerPoint and Google Slides while preserving the legacy `0.5pt #CBD5E1` fallback when optional fields are omitted.
- **PptxGenJS `margin[0] >= 1` unit scaling:** `pptxgenjs@3.12.0` treats `margin` arrays as points when `margin[0] >= 1` and inches when `< 1`. Scaling all 4 elements by `PX_TO_PT` vs. `PX_TO_IN` based on `padYPx * PX_TO_PT >= 1` prevents 72× horizontal margin inflation on `padding: 0 16px` tables without pinning a forked dependency.
- **Derived `--sg-accent-on-light` vs. reusing `--sg-accent-on-dark`:** Reusing `--sg-accent-on-dark` on light slides breaks when both `accent` and `primary` are `< 4.5:1` against `dark_ground` (falling back to near-white `dark_text`). Adding a template-agnostic `--sg-accent-on-light` token in `resolvePalette()` preserves dark custom accents on light ground, promotes bright `primary` on inverted presets (`broadside`, `swiss-modern`), and keeps neon `acid-lime` readable (`#2D332B`) while keeping `.mb-slide--dark` and `.mb-anchor` on `--sg-accent-on-dark`.
- **Google Slides column rebalancing:** Clamping narrow columns to Google Slides' 32 pt (`406400` EMU) minimum without shrinking unlocked columns widens tables past `el.w`. Iterative water-filling rebalancing preserves exact `pxToEmu(el.w)` whenever `totalEmu > cols * 406400`.
- **Opaque `var(--sg-ground)` SVG backing on light dials:** Eliminates Cairo/LibreOffice premultiplied-alpha hairline halos around scaled transparent circular PNGs while continuing to recolor automatically on palette swap.
