# Specification: Group 2 Iterative Workflow, Unified Build, Offline Multi-Source Assets & Vector PDF Export

- **Date:** 2026-12-29
- **Status:** Active
- **Classification:** Level 2 (Backward-compatible CLI, schema, workflow, and compiler additions on reversible feature branch `feat/group2-workflow-offline-pdf`)

## 1. Problem & Goal

Three workflow and portability bottlenecks slow down iterative deck authoring and break strict offline guarantees:

1. **Multi-step rebuild overhead & no iterative-edit fast path:**
   - Editing 1–2 slides currently forces agents to run 3–5 separate CLI commands and launch headless Chromium twice (Stage 4 QA, then Stage 5 DOM extraction) across every slide in the deck.
   - `SKILL.md` lacks explicit instructions for editing or re-theming an existing `./workspace/<slug>/` deck without starting from scratch.
2. **External-only Unsplash dependency in Stage 2 (`scripts/fetch-assets.ts`):**
   - `fetch-assets.ts` only supports Unsplash (`UNSPLASH_ACCESS_KEY`) and records remote HTTPS URLs without local caching. Without an Unsplash key, every photo slot fails; with a key, `compile-pptx.ts` must fetch remote images at compile time and `presentation.html` embeds fragile hotlinks instead of offline data URIs.
   - Users cannot attach their own local photos or product screenshots (for example `annotated_screenshot` slides) via `plan.json`.
3. **No direct vector PDF compiler (`scripts/compile-pdf.ts`):**
   - Users currently have to open `presentation.html` in a browser and manually configure print dialog settings to produce a PDF, even though Playwright Chromium is already installed and can render an exact `1280x720px` (960×540 pt) vector PDF directly.

## 2. Recorded Assumptions

Because `.paddlr.json` is absent (`pauseOnAmbiguity=false`):
1. **Strict backward compatibility for `fetchAssetsForPlan`:** When called with no `provider` and no API keys (such as existing offline unit tests), `fetchAssetsForPlan` continues returning `"status": "failed"` referencing `UNSPLASH_ACCESS_KEY` without making unexpected live network calls. Users/agents opt into cascading fallback (`Unsplash -> Pexels -> Wikimedia Commons`) via `--provider auto` (or explicit `--provider pexels` / `--provider wikimedia`). Whenever `image_need.local_path` is provided, it always resolves locally first regardless of provider.
2. **Shared Chromium page order in `scripts/build.ts`:** Inside one `withSlidesPage` session, `build.ts` executes `QA -> PDF (optional, restoring temporary print styles in finally) -> Extract DOM (only when pptx/gslides is requested)` so QA and PDF always inspect an untouched DOM before DOM extraction attaches temporary attributes.
3. **Fail-fast QA gate in `build.ts`:** By default, `build.ts` aborts compilation with `status: "qa_failed"` (exit code `1`) if `overflow_slides.length > 0` or `issues.length > 0`, unless `--allow-qa-issues` or `--skip-qa` is passed.
4. **Offline media caching:** Passing `--download` or `--assets-dir <dir>` to `fetch-assets.ts` downloads verified remote images (or copies local images) into the workspace assets directory and populates `local_path` in `assets.json`, enabling 100% offline `.pptx`, `.html`, and `.pdf` builds.
5. **English-only repository artifacts:** All code, schemas, docs, specs, plans, and tests adhere to the repository's English-only audit test.

## 3. Data Contract & CLI Additions

### `DeckPlan` (`scripts/lib/schemas.ts`, `schemas/plan.schema.json`)
- `ImageNeedSchema`: adds optional `local_path?: string`; allows `query` to default to `""` when `local_path` is provided (enforces at least one of non-empty `query` or `local_path`).

### `AssetsManifest` (`scripts/lib/schemas.ts`, `schemas/assets.schema.json`)
- `AssetOkSchema`: adds optional `local_path?: string` and optional `provider?: string`.

### `QaReport` (`scripts/lib/schemas.ts`, `schemas/qa-report.schema.json`)
- `QaReportSchema`: adds optional `checked_slides?: number[]` (populated when partial `--slides` filtering is used).

### New / Updated CLI Entrypoints
- `scripts/qa-screenshot.ts`: adds `--slides <list>` (e.g. `3,5` or `2-4,7`) and exports `parseSlideFilter` + `runQaScreenshotOnPage`.
- `scripts/extract-dom.ts`: exports `extractDomOnPage` for shared-page orchestration.
- `scripts/compile-pdf.ts`: new CLI (`--html <deck.html> --out <presentation.pdf> [--title "<Title>"]`) exporting `compilePdf` and `compilePdfOnPage`.
- `scripts/build.ts`: new unified CLI (`--workspace <dir> | --html <deck.html> [--plan <plan.json>] [--out-dir <dir>] [--formats pptx,html,pdf,gslides] [--allow-qa-issues] [--skip-qa] [--title "<Title>"]`) exporting `buildDeck` and `parseFormatsFlag`.
- `scripts/fetch-assets.ts`: adds `--provider auto|unsplash|pexels|wikimedia`, `--download`, and `--assets-dir <dir>`.

## 4. Acceptance Criteria

1. `npm run typecheck` exits `0`.
2. `npm test` exits `0` with all 34 existing tests passing plus new unit and Playwright E2E tests covering:
   - Partial QA (`--slides 2` and range parsing) checking only targeted slides while reporting `checked_slides` and `total_slides`.
   - Unified `buildDeck` (`scripts/build.ts`): single-browser QA + PDF + Extract + PPTX + HTML generation, fail-fast on overflow (`status: "qa_failed"`), and `--allow-qa-issues` override.
   - Vector PDF (`compilePdf`): valid `%PDF-` header, exact page count matching `.slide-container` count (zero trailing blank pages), and exact 16:9 `/MediaBox [0 0 960 540]` (including decks with wrapper elements).
   - Multi-source `fetchAssetsForPlan` / `fetchAssets`: `image_need.local_path` resolution & copy, Pexels provider, keyless Wikimedia Commons provider, `--provider auto` fallback cascade, and `--download` offline caching into `assets/` producing `local_path` that compiles offline into PPTX and inlines as `data:` URI in `presentation.html`.
3. `package.json`, `scripts/install-skill.ts`, `SKILL.md`, `references/schemas.md`, and `.env.example` include `build.ts`, `compile-pdf.ts`, `PEXELS_API_KEY`, and iterative-editing guidance; `npx tsx scripts/install-skill.ts --no-fonts` syncs cleanly.
