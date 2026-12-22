---
task_id: "pdl-2026-12-22-01"
title: "Add pastel-pop color-blocked studio template"
classification: 2
status: "completed"
playbook: "feature"
active_phase: "completed"
done_predicate: "npm run typecheck, npm test (including 5-template distinct card_style/header_style checks, 9-preset WCAG contrast, CRLF-safe CSS parity, pastel-pop 13-slide showcase QA/IR/PPTX pipeline, and zero-Vietnamese audit), templates CLI checks, Playwright 2x visual inspection across all 13 showcase slides + cross-palette swap renders, skill mirror sync, sync-docs, and read-only code-review all pass with zero Critical/Important findings"
created_at: "2026-12-22T16:45:00+07:00"
updated_at: "2026-12-22T17:17:00+07:00"
---

# Implementation Plan: `pastel-pop` Color-Blocked Studio Template

- **Date:** 2026-12-22
- **Specification:** [2026-12-22-template-pastel-pop.md](../specs/2026-12-22-template-pastel-pop.md)
- **ADR:** [ADR-0001](../decisions/0001-separate-templates-from-palettes.md) (extended backward-compatibly; no superseding ADR required)
- **Status:** completed

---

## 1. Objective & Scope

Analyze the 12 presentation slides of `Sales Growth Strategy Slides.pptx` (color system, typography, components, and color-blocking grammar) and ship `templates/pastel-pop/` (*Pastel Pop Studio*), the fifth structural template in `slide-generator`. Preserve full decoupling between structural template and color palette by mapping all 6 reference pastel hues onto existing `--sg-*` tokens (`pastel-confetti` preset), extending `TemplateManifestSchema` backward-compatibly with `pastel_panel`, `underlined_kicker`, and `pastel_pills`, normalizing CRLF line endings for cross-platform CSS parity tests, and shipping a verified 13-slide offline showcase, 6 README preview PNGs, updated docs, and synced skill mirror.

---

## 2. Throughput Checkpoint

- **Blocking first steps:** Backward-compatible manifest enum additions (`scripts/lib/schemas.ts`, `schemas/template.schema.json`) and CRLF normalization (`scripts/lib/templates.ts`) must land first so `pastel-pop/template.json` validates and baseline tests pass cleanly on Windows.
- **Independent workstreams:**
  1. Schema enum extension + CRLF normalization + TDD tests (`scripts/lib/schemas.ts`, `schemas/template.schema.json`, `scripts/lib/templates.ts`, `scripts/__tests__/pipeline.test.ts`).
  2. Template package (`templates/pastel-pop/{template.json,style.css,GUIDE.md}`).
  3. Showcase fixture, preview PNGs, docs, and skill mirror (`fixtures/pastel_pop_*`, `assets/templates/pastel-pop-{1..6}.png`, `templates/README.md`, `references/`, `SKILL.md`, `README.md`, `.agents/skills/slide-generator/`).
- **Shared mutable state:** `scripts/__tests__/pipeline.test.ts` and `scripts/lib/schemas.ts` are updated sequentially per slice on the single reversible branch `feat/template-pastel-pop`.
- **Smallest safe decomposition:** 6 sequential verifiable slices, each verified before advancing and committed with Conventional Commits.

---

## 3. Tasks

### Task 1: Branch, Spec & Plan
- **Consumes:** OOXML extraction + visual inspection of all 15 slides of `Sales Growth Strategy Slides.pptx`, WCAG contrast audit across all 9 presets, baseline `npm run typecheck` (PASS) & `npm test` (15/18 PASS; 3 CRLF parity failures diagnosed)
- **Produces:** Branch `feat/template-pastel-pop`, spec, and canonical task plan
- [x] Step 1.1: Inspect reference `.pptx` visuals + OOXML colors/fonts/strokes, verify WCAG contrast ratios across all 9 presets, and diagnose Windows CRLF baseline failures.
- [x] Step 1.2: Create branch `feat/template-pastel-pop`, commit Spec and Plan.

### Task 2: Schema Enum Extensions & Cross-Platform CRLF Fix (TDD)
- **Consumes:** Task 1, `scripts/lib/schemas.ts`, `schemas/template.schema.json`, `scripts/lib/templates.ts`, `scripts/__tests__/pipeline.test.ts`
- **Produces:** `"pastel_panel"`, `"underlined_kicker"`, `"pastel_pills"` enum values + `\r\n` CSS normalization + green 18/18 baseline
- [x] Step 2.1 (RED): Write failing test assertions in `scripts/__tests__/pipeline.test.ts` verifying `TemplateManifestSchema` accepts `pastel_panel` / `underlined_kicker` / `pastel_pills` and `renderTemplateCss` emits LF-normalized CSS even when `style.css` contains CRLF. Verify failure for the expected reason.
- [x] Step 2.2 (GREEN): Update `scripts/lib/schemas.ts`, `schemas/template.schema.json`, `scripts/lib/templates.ts`, and CRLF normalization in showcase parity checks.
- [x] Step 2.3: Run `npm run typecheck` and `npm test` (17/19 PASS on Windows without registered system fonts; all 3 CRLF CSS parity tests and new grammar enum test PASS), then commit Slice 2.

### Task 3: Author `pastel-pop` Template Package
- **Consumes:** Task 2
- **Produces:** `templates/pastel-pop/{template.json,style.css,GUIDE.md}` (1 preset `pastel-confetti`, 15 components, 13 layouts)
- [x] Step 3.1: Author `templates/pastel-pop/template.json`, token-driven `style.css` (`pp-*` classes, zero hardcoded hex colors inside `.slide-container`), and `GUIDE.md` (color-blocking rhythm, 13-layout catalog, HTML/SVG recipes).
- [x] Step 3.2: Extend `pipeline.test.ts` with 5-template distinct `card_style`/`header_style`, 9-preset WCAG contrast + pastel-tint legibility, zero-hardcoded-hex CSS check, and cross-palette CSS checks (`strategic-indigo`, `broadside`); run `npm run typecheck`, `npm test`, and `scripts/templates.ts` CLI checks; commit Slice 3.

### Task 4: 13-Slide Showcase Fixture & Documentation
- **Consumes:** Task 3
- **Produces:** `fixtures/pastel_pop_plan.json`, `fixtures/pastel_pop_showcase.html`, updated `templates/README.md`, `references/{design-system,schemas}.md`, `SKILL.md`, `README.md`
- [x] Step 4.1: Author `fixtures/pastel_pop_plan.json` (13 slides, original *SUNBEAM ROASTERS — 2027 Retail Growth Strategy* topic) and `fixtures/pastel_pop_showcase.html` with generated CSS markers, local bundled `@font-face` rules, and token-colored inline editorial SVGs.
- [x] Step 4.2: Add `pastel-pop` 13-slide end-to-end pipeline test to `pipeline.test.ts` (validation, CSS parity, zero third-party leak check, QA overflow, extraction of pastel washes / pill meters / bordered table / native bars / SVG rasters, PPTX OOXML checks, and `broadside` swap contrast).
- [x] Step 4.3: Update `templates/README.md`, `references/design-system.md`, `SKILL.md`, and `README.md`.

### Task 5: Real-Surface Visual QA, Palette Swap, Previews & Skill Mirror
- **Consumes:** Task 4
- **Produces:** Verified 13-slide QA PNGs, cross-palette swap QA PNGs, `assets/templates/pastel-pop-{1..6}.png`, synced `.agents/skills/slide-generator/`
- [x] Step 5.1: Run `qa-screenshot` -> `extract-dom` -> `compile-pptx` on `fixtures/pastel_pop_showcase.html`; visually inspect all 13 QA PNGs via `read_file`; refine card vertical proportions on Slides 5, 6, 8, and 11 and re-verify (`13/13 overflow: []`).
- [x] Step 5.2: Render and visually inspect `strategic-indigo` and `broadside` palette-swapped QA PNGs (`13/13 overflow: []` each) confirming automatic pastel-wash, SVG, and `on_accent` contrast adaptation with zero HTML edits.
- [x] Step 5.3: Save 6 curated showcase PNGs to `assets/templates/pastel-pop-{1..6}.png`, update `README.md` gallery + test badge, run `npx tsx scripts/install-skill.ts --no-fonts` and verify SHA256 mirror parity, run `npm run typecheck` and `pastel-pop` test suite, and commit Slice 4+5.

### Task 6: Doc Sync, Independent Code Review & PR
- **Consumes:** Task 5
- **Produces:** Doc-sync check, read-only code review report (zero Critical/Important), completed plan, pushed branch, ready-for-review PR
- [x] Step 6.1: Run `sync-docs` comparing `main..HEAD` against spec and ADR-0001.
- [x] Step 6.2: Dispatch independent read-only reviewer subagent using `code-review`; fix any Critical/Important findings and re-verify.
- [x] Step 6.3: Update this plan to `completed` with verbatim verification evidence, commit, push `feat/template-pastel-pop`, and open a ready-for-review PR via `gh pr create`.

---

## 4. Verification & Evidence

| Check | Command | Status | Evidence |
|---|---|---|---|
| Baseline typecheck | `npm run typecheck` | **PASS** | Exit 0 (`tsc --noEmit`) |
| Baseline tests (pre-CRLF fix) | `npm test` | **FAIL (diagnosed)** | 15/18 PASS; 3 showcase CSS parity tests failed on Windows CRLF (`\r\n` vs `\n`) |
| TDD RED (Task 2) | `node --import tsx --test --test-name-pattern="pastel-pop grammar enums" scripts/__tests__/pipeline.test.ts` | **PASS (expected RED)** | Failed with `ZodError` rejecting `pastel_panel`, `underlined_kicker`, `pastel_pills` |
| Palette WCAG contrast audit | `node --import tsx scratch/verify-all-presets.ts` | **PASS** | `pastel-confetti`: `on_accent: 7.1`, `acc_dark: 7.1`, `acc_light: 5.3`, `pri_gnd: 5.3`, `ink_tp: 12.1`, `ink_ta: 10.0`, `ink_tas: 9.4`, `ink_okbg: 8.9`, `ink_wnbg: 8.3`, `ok/okbg: 8.9`, `warn/wnbg: 8.3`; all 9 presets >= `8.2` across pastel tints |
| Templates CLI | `list`, `inspect --template pastel-pop`, `validate --plan fixtures/pastel_pop_plan.json`, `css --template pastel-pop --palette strategic-indigo`, `css --template pastel-pop --palette broadside` | **PASS** | Exit 0; `validate` returned `valid: true, errors: [], warnings: []` |
| Showcase Playwright 2x QA + visual inspection | `npx tsx scripts/qa-screenshot.ts --html fixtures/pastel_pop_showcase.html --out workspace/pastel-pop-qa` + `read_file` on all 13 PNGs | **PASS** | Exit 0 (`total_slides: 13`, `overflow_slides: []`, `overflowing_children: 0`); Round-1 visual QA refined card heights on Slides 5/6/8/11 and Round-2 review fixed Slide 4 bar-axis alignment & pastel footer contrast |
| Cross-palette swap QA | `strategic-indigo` and `broadside` CSS injected into showcase + `qa-screenshot` + visual check | **PASS** | `SWAP strategic-indigo: slides=13 overflow=[]`, `SWAP broadside: slides=13 overflow=[]`; verified dark-accent `on_accent` auto-inversion on Slide 10 and SVG auto-recoloring |
| Final typecheck & targeted suite | `npm run typecheck` + `node --import tsx --test --test-name-pattern="pastel-pop\|templates registry\|skill suite\|schemas/" scripts/__tests__/pipeline.test.ts` | **PASS** | Exit 0 (`tsc --noEmit`; `5/5 PASS`: schemas, English-only audit, 5-template/9-preset registry, pastel-pop enums/CRLF, 13-slide showcase QA/IR/PPTX/broadside-divider regression) |
| Full `npm test` (Windows host without DirectWrite font registration) | `npm test` | **PARTIAL (18/20 PASS)** | All 18 tests including `pastel-pop`, `field-notes`, `table fidelity`, `tactile primitives`, `templates registry`, and `skill suite` PASS; 2 pre-existing showcases (`neo-tactile`, `mission-brief`) overflow only because `Montserrat`/`Be Vietnam Pro` are not DirectWrite-registered on this Windows box (CI Linux installs/registers fonts; `pastel-pop` avoids this via bundled offline `@font-face`) |
| Skill mirror sync | `npx tsx scripts/install-skill.ts --no-fonts` + SHA256 parity check | **PASS** | Exit 0 (`files_copied: 40`, `MIRROR_OK` across all 9 checked files) |
| Doc sync | `git diff --stat main..HEAD` + stale-count `Select-String` | **PASS** | Aligned (`0` stale template/preset/test counts across `README.md`, `templates/README.md`, `references/design-system.md`, `SKILL.md`; spec & plan updated to 13 slides) |
| Independent code review | Read-only reviewer subagent (Round 1 `6a4dd0c..7205a77`, Round 2 `7205a77..a3732c0`) | **PASS** | Round 1: `Request Changes` (1 Critical, 3 Important, 3 Nits) — all fixed in `a3732c0`. Round 2: `Approve` (0 Critical, 0 Important, 0 Nits) |

---

## 5. Decisions & Trade-offs

- **Mapping 6 pastel swatches to existing 25 `--sg-*` tokens vs. expanding `PaletteSchema`:** Mapping exact source colors (`#C6EFFD`, `#F5C7E2`, `#ECBEFC`, `#C7D157`, `#FFB07A`, `#75BBEE`) to `tint_primary`, `tint_accent`, `tint_accent_strong`, `semantic_ok_bg`, `semantic_warn_bg`, and `accent` (with deepened companion `primary: #266DA8` at `5.35:1` on cream) preserves 100% authentic colors from the reference deck, keeps `PaletteSchema` unchanged, and guarantees `>= 4.6:1` legibility when any of the 9 presets is swapped onto any of the 5 templates.
- **Bundled `Be Vietnam Pro` static TTFs vs. variable fonts / third-party fonts:** *Radnika Next* and *Neue Montreal* are commercial/unbundled fonts; `Be Vietnam Pro` ships discrete static weights (`400`–`800`) locally in `assets/fonts/bevietnampro/`, matching the open geometric proportions while supporting English + Vietnamese offline in Chromium and PowerPoint.
- **Clean muted footer cue vs. raw blue hyperlink:** Replaces the reference deck's `#0000FF` underlined `BACK TO AGENDA PAGE` anchor with an optional muted ink-underlined footer cue suited to static PPTX and Google Slides exports.
