# Implementation Plan: Group 2 Iterative Workflow, Unified Build, Offline Multi-Source Assets & Vector PDF Export

- **Date:** 2026-12-29
- **Spec:** [2026-12-29-group2-workflow-offline-pdf.md](../specs/2026-12-29-group2-workflow-offline-pdf.md)
- **Branch:** `feat/group2-workflow-offline-pdf`

## Verifiable Slices (Red -> Green -> Refactor)

### Slice 1: Schema Updates (`scripts/lib/schemas.ts`, `schemas/plan.schema.json`, `schemas/assets.schema.json`, `schemas/qa-report.schema.json`)
- Add optional `local_path` to `ImageNeedSchema` (with `query` defaulting to `""` and validation requiring non-empty `query` or `local_path`).
- Add optional `local_path` and `provider` to `AssetOkSchema`.
- Add optional `checked_slides` to `QaReportSchema`.
- Mirror changes in JSON Schemas.

### Slice 2: Partial QA & Page-Level Hooks (`scripts/qa-screenshot.ts`, `scripts/extract-dom.ts`)
- Add `parseSlideFilter(raw)` and `--slides <list>` support to `scripts/qa-screenshot.ts`.
- Export `runQaScreenshotOnPage(page, options)` and `extractDomOnPage(page, options)` so `scripts/build.ts` shares one Chromium page cleanly without duplicating logic.

### Slice 3: Vector PDF Compiler (`scripts/compile-pdf.ts`)
- Implement `compilePdfOnPage` and `compilePdf` using Playwright `page.pdf({ width: "1280px", height: "720px", printBackground: true, preferCSSPageSize: true, margin: 0 })` with reversible injected `@page` / `@media print` styling that avoids blank trailing pages even when slides sit inside wrapper containers.

### Slice 4: Unified Build Orchestrator (`scripts/build.ts`)
- Implement `parseFormatsFlag` and `buildDeck` orchestrating single-session Chromium (`QA -> PDF -> Extract DOM`) followed by PPTX, interactive HTML, and optional Google Slides compilation.
- Support `--workspace <dir>`, explicit path flags, `--formats`, `--allow-qa-issues`, `--skip-qa`, and `--title`.

### Slice 5: Offline Multi-Source Assets (`scripts/fetch-assets.ts`)
- Support local user images (`image_need.local_path`) with existence/format checks and optional copy into workspace `assetsDir`.
- Add Pexels (`PEXELS_API_KEY`) and keyless Wikimedia Commons search providers plus `--provider auto|unsplash|pexels|wikimedia` cascading while preserving strict backward compatibility when no provider/key is given.
- Add `--download` / `--assets-dir <dir>` to cache verified images locally and record `local_path` in `assets.json`.

### Slice 6: Docs, Installer, Package Scripts, Tests & Verification
- Add `compile:pdf` and `build` scripts to `package.json`; add `compile-pdf.ts` and `build.ts` to `RUNTIME_SCRIPTS` in `scripts/install-skill.ts`; document `PEXELS_API_KEY` in `.env.example`.
- Update `SKILL.md` (Stage 2 offline/multi-provider, Stage 4 partial `--slides`, Stage 6 PDF + `scripts/build.ts`, and new **Iterative Editing & Re-theming** section) and `references/schemas.md`.
- Add unit and Playwright E2E tests in `scripts/__tests__/pipeline.test.ts` covering all 3 pillars.
- Run `npm run typecheck`, `npm test`, `npx tsx scripts/install-skill.ts --no-fonts`, and real CLI smoke checks, then commit on `feat/group2-workflow-offline-pdf`.
