---
task_id: "pdl-2026-12-14-01"
title: "Implement complete slide-generator Agent Skill and verify end-to-end PPTX pipeline"
classification: 2
status: "completed"
playbook: "feature"
active_phase: "completed"
done_predicate: "npm install, Playwright Chromium install, npx tsc --noEmit, unit tests, overflow QA check, and full sample_deck.html -> qa-screenshot -> extract-dom -> compile-pptx pipeline all pass with verified output artifacts"
created_at: "2026-12-14T16:35:00+07:00"
updated_at: "2026-12-14T17:08:00+07:00"
---

# Implementation Plan: `slide-generator` Agent Skill

- **Date:** 2026-12-14
- **Specification:** [2026-12-14-slide-generator-skill.md](../specs/2026-12-14-slide-generator-skill.md)
- **Status:** completed

---

## 1. Objective & Scope

Build the complete `slide-generator` Agent Skill matching `agent_skill_spec_slide_generator.md` and the user's requirements: full directory structure (`SKILL.md`, `references/`, `schemas/`, `scripts/`, `package.json`, `tsconfig.json`, `.env.example`), dependencies + Playwright Chromium, shared Zod schemas & color helpers, 5 MCP-ready TypeScript CLI scripts, and end-to-end verification using `fixtures/sample_deck.html` and `fixtures/overflow_deck.html`.

### Throughput Checkpoint

1. **Blocking first steps:** `package.json`, `tsconfig.json`, `npm install`, `npx playwright install chromium`, and foundational types (`scripts/lib/schemas.ts`, `scripts/lib/colors.ts`).
2. **Independent workstreams:**
   - Slice A: Project config + dependency/Playwright install + `pptxgenjs` ESM import verification.
   - Slice B: Skill docs (`SKILL.md`, `references/*.md`, `schemas/*.schema.json`, `.env.example`).
   - Slice C: Foundational libs (`scripts/lib/schemas.ts`, `scripts/lib/colors.ts`, `scripts/lib/cli.ts`, `scripts/lib/browser.ts`).
   - Slice D: Stage 2 & Stage 4 CLIs (`scripts/fetch-assets.ts`, `scripts/qa-screenshot.ts`).
   - Slice E: Stage 5 & Stage 6 CLIs (`scripts/extract-dom.ts`, `scripts/compile-pptx.ts`, `scripts/compile-gslides.ts`).
   - Slice F: Fixtures (`fixtures/sample_deck.html`, `fixtures/overflow_deck.html`, `fixtures/sample_plan.json`), automated verification suite (`scripts/__tests__/pipeline.test.ts`), real end-to-end execution, and independent read-only code review.
3. **Shared mutable state:** Generated test outputs are isolated under `workspace/smoke-test/` and `workspace/overflow-test/` so repeated runs converge idempotently without mutating source fixtures.
4. **Smallest safe decomposition:** Each slice ended in a concrete verification check (`npm install`, `npx tsc --noEmit`, CLI smoke runs, OOXML ZIP inspection, 9-test suite, and two rounds of independent read-only code review).

---

## 2. Tasks

### Task 1: Project Scaffold & Dependency Installation
- **Consumes:** `agent_skill_spec_slide_generator.md`
- **Produces:** `package.json`, `tsconfig.json`, `.env.example`, `node_modules/`, Playwright Chromium browser binary
- [x] Step 1.1: Create `package.json`, `tsconfig.json`, and `.env.example`.
- [x] Step 1.2: Run `npm install` and verify exit code `0`.
- [x] Step 1.3: Run `npx playwright install chromium` and verify exit code `0`.

### Task 2: Skill Entrypoint, References, and JSON Schemas
- **Consumes:** `agent_skill_spec_slide_generator.md`, Task 1
- **Produces:** `SKILL.md`, `references/design-system.md`, `references/html-css-rules.md`, `references/schemas.md`, `schemas/*.schema.json`
- [x] Step 2.1: Author `SKILL.md` with valid YAML frontmatter and 6-step workflow linking all reference files.
- [x] Step 2.2: Author `references/design-system.md`, `references/html-css-rules.md`, and `references/schemas.md`.
- [x] Step 2.3: Author `schemas/plan.schema.json`, `schemas/assets.schema.json`, `schemas/qa-report.schema.json`, and `schemas/layout-ir.schema.json`.

### Task 3: Foundational Libraries (`scripts/lib/`)
- **Consumes:** `agent_skill_spec_slide_generator.md`, Task 1
- **Produces:** `scripts/lib/schemas.ts`, `scripts/lib/colors.ts`, `scripts/lib/cli.ts`, `scripts/lib/browser.ts`
- [x] Step 3.1: Implement `scripts/lib/schemas.ts` with all Zod schemas (`DeckPlan`, `AssetsManifest`, `QaReport`, `LayoutIR`, node variants) and exported types.
- [x] Step 3.2: Implement `scripts/lib/colors.ts` (CSS color parser, hex normalization, PptxGenJS hex cleaner, Google Slides RGB float converter).
- [x] Step 3.3: Implement `scripts/lib/cli.ts` (safe CLI flag parser and cross-platform symlink-aware `isDirectExecution` guard) and `scripts/lib/browser.ts` (shared Playwright 1280x720 2x helper).
- [x] Step 3.4: Run `npx tsc --noEmit` to verify library types compile cleanly.

### Task 4: CLI Scripts Implementation (`scripts/*.ts`)
- **Consumes:** Task 3 (`scripts/lib/*`)
- **Produces:** `scripts/fetch-assets.ts`, `scripts/qa-screenshot.ts`, `scripts/extract-dom.ts`, `scripts/compile-pptx.ts`, `scripts/compile-gslides.ts`
- [x] Step 4.1: Implement `scripts/fetch-assets.ts` with exported `fetchAssets()` / `fetchAssetsForPlan()` and CLI wrapper.
- [x] Step 4.2: Implement `scripts/qa-screenshot.ts` with exported `runQaScreenshot()` and CLI wrapper.
- [x] Step 4.3: Implement `scripts/extract-dom.ts` with exported `extractDom()` (SVG rasterization + paint-order DOM extraction) and CLI wrapper.
- [x] Step 4.4: Implement `scripts/compile-pptx.ts` with exported `compilePptx()` / `compilePptxFromIR()` and CLI wrapper.
- [x] Step 4.5: Implement `scripts/compile-gslides.ts` with exported `compileGslides()` / `buildPresentationRequests()` (EMU scaling, Drive temp upload/cleanup, 300-request chunking) and CLI wrapper.
- [x] Step 4.6: Run `npx tsc --noEmit` and verify zero TypeScript errors.

### Task 5: Fixtures, Real End-to-End Verification & Behavioral Tests
- **Consumes:** Task 4
- **Produces:** `fixtures/sample_deck.html`, `fixtures/overflow_deck.html`, `fixtures/sample_plan.json`, `scripts/__tests__/pipeline.test.ts`, verified artifacts in `workspace/smoke-test/` and `workspace/overflow-test/`
- [x] Step 5.1: Create `fixtures/sample_deck.html` (3 slides: dark cover, 2-column with cards & `<svg data-rasterize="true">`, structured `<table>`), `fixtures/overflow_deck.html` (200+ words overflow test), and `fixtures/sample_plan.json`.
- [x] Step 5.2: Run real CLI chain on `fixtures/sample_deck.html`: `qa-screenshot.ts` -> `extract-dom.ts` -> `compile-pptx.ts`.
- [x] Step 5.3: Inspect generated artifacts directly: 3 PNGs (viewed visually), `qa_report.json` (`overflow_slides: []`), `layout_ir.json` (`LayoutIRSchema` valid, 38 nodes across shape/text/image/table), rasterized SVG PNG (`slide_02_raster_01.png`), and `.pptx` OOXML ZIP structure (`ppt/slides/slide1..3.xml`, `ppt/media/image-2-1.png`, exact `10,972,800 EMU` table grid, proportional `sz="3600"` cover heading).
- [x] Step 5.4: Run `qa-screenshot.ts` on `fixtures/overflow_deck.html` and confirm `overflow_slides: [1]` (`scroll_height: 846 > client_height: 720`) with exit code `0`.
- [x] Step 5.5: Run `fetch-assets.ts` on `fixtures/sample_plan.json` (no API key graceful fallback, exit `0`) and run `npm test` (9/9 passing).

### Task 6: Independent Code Review & Doc Sync
- **Consumes:** Tasks 1–5
- **Produces:** Review reports, resolved findings, updated spec & plan status
- [x] Step 6.1: Dispatch read-only reviewer subagent using `code-reviewer.md` checklist (initial verdict: `Request Changes` — 1 Critical, 8 Important, 8 Nits).
- [x] Step 6.2: Fix all 1 Critical, 8 Important, and 8 Nit findings; re-run `npx tsc --noEmit`, `npm test` (9/9 PASS), and full CLI pipeline; re-dispatch independent follow-up reviewer (verdict: **Approved**, 0 Critical, 0 Important).
- [x] Step 6.3: Update canonical spec and plan status to `completed` with verbatim verification evidence.

---

## 3. Verification & Evidence

| Check | Command | Status | Evidence |
|---|---|---|---|
| Dependencies | `npm install` | **PASS** | Exit 0 (`added 76 packages`) |
| Chromium binary | `npx playwright install chromium` | **PASS** | Exit 0 (`chromium-1259`, `chromium_headless_shell-1259`, `ffmpeg-1013` downloaded) |
| Typecheck | `npx tsc --noEmit` | **PASS** | Exit 0 (0 errors under `strict: true`, `NodeNext`) |
| Automated suite | `npm test` | **PASS** | Exit 0 (`tests 9, pass 9, fail 0`, including OOXML ZIP geometry, Drive cleanup on failure, 405->GET fallback, duplicate `data-slide-index`) |
| Stage 2 CLI | `npx tsx scripts/fetch-assets.ts --plan fixtures/sample_plan.json --out workspace/smoke-test/assets.json` | **PASS** | Exit 0 (`status: "failed"`, `reason: "UNSPLASH_ACCESS_KEY is not configured"`) |
| Stage 4 CLI (clean) | `npx tsx scripts/qa-screenshot.ts --html fixtures/sample_deck.html --out workspace/smoke-test/qa` | **PASS** | Exit 0 (`total_slides: 3`, `overflow_slides: []`, 3 Retina PNGs) |
| Stage 5 CLI | `npx tsx scripts/extract-dom.ts --html fixtures/sample_deck.html --out workspace/smoke-test/layout_ir.json --raster-dir workspace/smoke-test/raster` | **PASS** | Exit 0 (`slides: 3, elements: 38`, `slide_02_raster_01.png` generated) |
| Stage 6A CLI | `npx tsx scripts/compile-pptx.ts --ir workspace/smoke-test/layout_ir.json --out workspace/smoke-test/sample.pptx` | **PASS** | Exit 0 (`slides: 3`, OOXML verified: 3 slide XMLs, `ppt/media/image-2-1.png`, exact `10,972,800 EMU` table grid, `sz="3600"` 48px->36pt cover title) |
| Stage 4 CLI (overflow) | `npx tsx scripts/qa-screenshot.ts --html fixtures/overflow_deck.html --out workspace/overflow-test/qa` | **PASS** | Exit 0 (`total_slides: 1`, `overflow_slides: [1]`, `scroll_height: 846 > client_height: 720`) |
| Independent review | Read-only reviewer subagent (2 passes) | **PASS** | Follow-up verdict **Approved** (0 Critical, 0 Important) |

---

## 4. Decisions & Trade-offs

- **Draft 2020-12 JSON Schemas in `schemas/` + Zod in `scripts/lib/schemas.ts`:** Keeps runtime validation authoritative in Zod per `agent_skill_spec_slide_generator.md` while fulfilling the user's explicit `schemas/` directory structure for agent/tooling discoverability.
- **Plain JS string scripts in `extract-dom.ts` `page.evaluate()`:** Eliminated `tsx`/`esbuild` `keepNames` (`__name is not defined`) injection crashes inside Chromium without polluting browser globals.
- **PPTX scaling `PX_TO_IN = 1 / 96` and `PX_TO_PT = 0.75` + array `colW`:** Corrected PptxGenJS's scalar `colW` `Math.floor` width truncation (~1 inch loss on Slide 3's table) and aligned font/border point scaling proportionally with `LAYOUT_WIDE` (`13.3333... x 7.5 in` = `960 x 540 pt`) instead of Google Slides' `0.5625` (`10 x 5.625 in`) scale factor.
- **Pre-loaded buffers + immediate Drive ID tracking in `compile-gslides.ts`:** Pre-reads local assets and base64 `data:` URIs before uploading and records each Drive `fileId` immediately after creation (before `permissions.create`) so partial upload failures cannot orphan publicly-readable Drive files or leak open `fs.ReadStream` descriptors.
- **No `git init` performed:** Workspace is not currently a Git repository; avoiding unsolicited `git init` preserves the user's workspace state.
