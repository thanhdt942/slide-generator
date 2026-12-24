---
task_id: "pdl-2026-12-24-01"
title: "Local reusable custom templates with layered registry, CLI lifecycle tools, and pure-Node PPTX inspector"
classification: 3
status: "completed"
playbook: "feature"
active_phase: "completed"
done_predicate: "npm run typecheck, npm test (including all existing tests isolated to builtin scope plus new tests for schema extensibility, layered resolution, asset URI rewriting, init/check/paths, pure-Node extract-pptx, end-to-end local template -> PPTX compilation, and installSkill non-interference), CLI smoke runs, skill mirror sync, sync-docs, and independent code-review all pass with zero Critical/Important findings"
created_at: "2026-12-24T09:56:00+07:00"
updated_at: "2026-12-24T10:30:00+07:00"
---

# Implementation Plan: Local Reusable Custom Templates

> **Execution:** Implement this plan task-by-task in the current session. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable users to store, validate, scaffold, inspect, and convert their own slide templates into upgrade-safe reusable local templates outside the skill bundle.

**Architecture:** Replace single-directory template resolution with an ordered, deduplicated layered `TemplateSearchRoot[]` registry (`cli` > `env` > `workspace` > `user` > `builtin`), open purely descriptive manifest fields to `snake_case` identifiers while keeping strict enums where code branches, add safe `./assets/` URI rewriting, extend `scripts/templates.ts` with `paths`/`init`/`check`/`extract-pptx` (backed by a pure-Node `node:zlib` OOXML reader), and document the onboarding workflow in `references/local-templates.md`.

**Tech Stack:** TypeScript (strict ESM), Node.js `>= 20` (`node:fs`, `node:path`, `node:os`, `node:url`, `node:zlib`, `node:test`), Zod, Draft 2020-12 JSON Schema, Playwright, PptxGenJS.

**Key Decisions:** Confirmed in [ADR-0002](../decisions/0002-layered-local-template-registry.md) and [Spec](../specs/2026-12-24-local-custom-templates.md) — user-global store at `~/.slide-generator/templates/` (default), optional workspace store at `<cwd>/.slide-generator/templates/`, single env override `SLIDE_GENERATOR_TEMPLATES_DIR`, zero new npm dependencies, non-destructive CLI (no `remove` subcommand), pure-Node `extract-pptx` included.

**Spec:** [docs/paddlr/specs/2026-12-24-local-custom-templates.md](../specs/2026-12-24-local-custom-templates.md)

## Global Constraints

- Node.js `>= 20`, zero new runtime npm dependencies.
- All repository files (`SKILL.md`, `README.md`, `references/`, `schemas/`, `templates/`, `fixtures/`, `scripts/`) must remain strictly English (zero Vietnamese diacritics).
- Full backward compatibility for existing `scripts/lib/templates.ts` callers passing a string `templatesDir` and existing `plan.json` / `LayoutIR` consumers.
- Never allow path traversal (`..` or escaping symlinks) on template IDs, CSS `./assets/...` references, or `.pptx` media extraction.
- Cross-platform Windows (`win32`, CRLF, drive letters) and POSIX (`darwin`/`linux`) correctness.

## Throughput Checkpoint

- **Blocking first steps:** Task 1 (Branch, ADR-0002, Spec, Plan) and Task 2 (Extensible `TemplateManifestSchema` + `schemas/template.schema.json`) must land first so downstream local template manifests with custom grammar tags, `dark_roles: []`, and `meta` validate cleanly.
- **Independent workstreams:**
  1. Schema extensibility (`scripts/lib/schemas.ts`, `schemas/template.schema.json`).
  2. Layered registry, provenance, fault isolation, `./assets/` rewriting, `initLocalTemplate`, `checkTemplate` (`scripts/lib/templates.ts`).
  3. Pure-Node OOXML extractor (`scripts/lib/pptx-inspect.ts`).
  4. CLI wiring (`scripts/templates.ts`) + docs/skill mirror (`SKILL.md`, `references/local-templates.md`, `references/design-system.md`, `references/schemas.md`, `templates/README.md`, `README.md`, `.gitignore`, `.agents/skills/slide-generator/`).
- **Shared mutable state:** `scripts/__tests__/pipeline.test.ts` and `scripts/lib/templates.ts` are updated sequentially per verifiable TDD slice on branch `feat/local-custom-templates`.
- **Smallest safe decomposition:** 6 sequential TDD slices, each verified with `npm run typecheck` and targeted tests before committing with Conventional Commits.

## Review Focus

1. **Developer machine contamination:** A developer with Vietnamese local templates in `~/.slide-generator/templates/` runs `npm test` — built-in assertions must isolate via `{ source: "builtin" }` so repo tests never flake.
2. **Duplicate canonical roots (`cwd === homedir()`):** Running inside the user's home directory causes `workspace` and `user` to point to the exact same path — `resolveTemplateRoots()` must deduplicate by canonical path so templates never appear twice or self-shadow.
3. **Broken higher-precedence draft shadowing valid built-in:** A malformed `~/.slide-generator/templates/clean-minimal/template.json` must surface in `discoverTemplates().warnings` while keeping `list` alive, yet explicit `loadTemplate("clean-minimal")` must throw the broken draft's error rather than silently falling back.
4. **Windows path & URL safety:** `file:///C:/Users/.../assets/My%20Logo.png` rewriting, case-insensitive drive deduplication on `win32`, and blocking `./assets/../../secret.txt` or symlink escape from `assets/`.
5. **ZIP-slip & malformed `.pptx` entries in `extract-pptx`:** Archive entries containing `../` or absolute paths must never write outside `--out-assets`, and corrupted/non-ZIP inputs must throw a clear error.

---

## Tasks

### Task 1: Sync Branch & Persist ADR-0002, Spec, and Plan
- **Consumes:** User confirmation, `origin/main` (`4b06247`), `docs/paddlr/DECISIONS.md`
- **Produces:** Branch `feat/local-custom-templates`, `docs/paddlr/decisions/0002-layered-local-template-registry.md`, updated `docs/paddlr/DECISIONS.md`, `docs/paddlr/specs/2026-12-24-local-custom-templates.md`, `docs/paddlr/plans/2026-12-24-local-custom-templates.md`
- [x] Step 1.1: Sync local `main` to `origin/main` and create reversible branch `feat/local-custom-templates`.
- [x] Step 1.2: Author ADR-0002, update `DECISIONS.md`, write Spec and Plan, and commit Slice 1.

### Task 2: Extensible `TemplateManifestSchema` & JSON Schema Sync (TDD)
- **Files:** `scripts/lib/schemas.ts`, `schemas/template.schema.json`, `scripts/__tests__/pipeline.test.ts`
- **Consumes:** Task 1
- **Produces:** `SnakeCaseIdSchema`, `TemplateMetaSchema`, open `snake_case` descriptive grammar/chrome/layout-category fields, `dark_roles` allowing `[]`, optional `meta`, synchronized `schemas/template.schema.json`
- [x] Step 2.1 (RED): Add failing test in `scripts/__tests__/pipeline.test.ts` asserting `TemplateManifestSchema` accepts custom `snake_case` `card_style` (`"left_accent_stripe"`), `header_style` (`"corp_logo_bar"`), `decorative_motif` (`"diagonal_ribbon"`), `dark_roles: []`, and `meta: { author, version, source_origin, locked_palette: true }`, while rejecting invalid non-snake_case tags (`"Bad Style!"`). Run test and confirm expected failure.
- [x] Step 2.2 (GREEN): Update `scripts/lib/schemas.ts` and `schemas/template.schema.json`.
- [x] Step 2.3: Run `npm run typecheck` and targeted tests to verify GREEN, then commit Slice 2.

### Task 3: Layered Template Resolver, Fault Isolation & Asset URI Rewriting (TDD)
- **Files:** `scripts/lib/templates.ts`, `scripts/__tests__/pipeline.test.ts`
- **Consumes:** Task 2 (`TemplateManifestSchema`)
- **Produces:** `TemplateSource`, `TemplateSearchRoot`, `TemplateResolveOptions`, `TemplateAssetRef`, `TemplateLoadWarning`, `TemplateDiscoveryResult`, `getDefaultUserTemplatesDir`, `getDefaultWorkspaceTemplatesDir`, `resolveTemplateRoots`, `discoverTemplates`, `listTemplateAssets`, `rewriteTemplateAssetUrls`, layered `loadTemplate`, `listTemplates`, `findPalettePreset`, `renderTemplateCss`, `renderCssForPlan`, `validatePlanAgainstTemplate`
- [x] Step 3.1 (RED): Write failing tests covering:
  - Precedence `cli` > `env` > `workspace` > `user` > `builtin`, canonical root deduplication (`cwd === homedir`), and `overrides` metadata.
  - Fault-isolated `discoverTemplates().warnings` for malformed non-builtin templates vs explicit throw on `loadTemplate(brokenId)` and built-in errors.
  - Cross-layer `palette_preset` resolution (user palette on built-in template and built-in palette on user template).
  - `assets/` discovery, safe `./assets/...` CSS URL rewriting to `file://`, and traversal/escape rejection.
  - Built-in assertions in existing `templates registry` test isolated with `{ source: "builtin" }`.
  Run targeted test and verify RED.
- [x] Step 3.2 (GREEN): Implement layered resolution, asset listing, and safe CSS URL rewriting in `scripts/lib/templates.ts` with full backward compatibility for string `templatesDir`.
- [x] Step 3.3: Run `npm run typecheck` and targeted tests to verify GREEN, then commit Slice 3.

### Task 4: Scaffolding (`initLocalTemplate`), Quality Gate (`checkTemplate`) & Pure-Node `.pptx` Inspector (TDD)
- **Files:** `scripts/lib/templates.ts`, `scripts/lib/pptx-inspect.ts`, `scripts/__tests__/pipeline.test.ts`
- **Consumes:** Task 3
- **Produces:** `initLocalTemplate`, `checkTemplate`, `inspectPptxFile` (`scripts/lib/pptx-inspect.ts`)
- [x] Step 4.1 (RED): Write failing tests covering:
  - `initLocalTemplate` creating blank starter and `--from` clone in isolated user/workspace roots, collision guard against existing local and built-in IDs, and `--force` atomic replacement.
  - `checkTemplate` passing on valid starter and built-ins, failing on forbidden CSS (`backdrop-filter`, `clip-path`, `position: fixed`, `@keyframes`, blurred `box-shadow`), warning on hardcoded hex inside `.slide-container` (failing under `strict: true`), warning on low contrast, and failing on missing/escaping `./assets/` refs.
  - `inspectPptxFile` extracting slide dimensions, theme/slide colors, font names, slide summaries, and sanitized media assets from a real compiled `.pptx` (plus rejecting ZIP-slip traversal and non-ZIP files).
  Run targeted tests and verify RED.
- [x] Step 4.2 (GREEN): Implement `initLocalTemplate`, `checkTemplate` in `scripts/lib/templates.ts` and `inspectPptxFile` in `scripts/lib/pptx-inspect.ts`.
- [x] Step 4.3: Run `npm run typecheck` and targeted tests to verify GREEN, then commit Slice 4.

### Task 5: CLI Wiring (`scripts/templates.ts`) & End-to-End Local Template Pipeline Test (TDD)
- **Files:** `scripts/templates.ts`, `scripts/__tests__/pipeline.test.ts`, `.gitignore`
- **Consumes:** Task 3, Task 4
- **Produces:** CLI subcommands `paths`, `init`, `check`, `extract-pptx`, plus `--source` and `--templates-dir` flags across `list`/`inspect`/`css`/`validate`, `.slide-generator/` in `.gitignore`, and full E2E local template test (with local logo asset -> QA -> IR -> `.pptx` + `installSkill` preservation)
- [x] Step 5.1 (RED): Add exported wrapper tests + real CLI invocation + full E2E local template pipeline test (scaffold local template -> drop local PNG logo in `assets/` -> validate plan -> emit CSS with `file://` asset URI -> Playwright `qa-screenshot` zero overflow -> `extract-dom` -> `compile-pptx` -> verify embedded logo & shapes in OOXML ZIP -> verify `installSkill` leaves user local templates untouched). Run targeted test and verify RED.
- [x] Step 5.2 (GREEN): Wire all subcommands and flags in `scripts/templates.ts`, export pure wrappers for MCP readiness, and add `.slide-generator/` to `.gitignore`.
- [x] Step 5.3: Run `npm run typecheck`, targeted CLI smoke checks, and E2E tests to verify GREEN, then commit Slice 5.

### Task 6: Documentation, Progressive-Disclosure Guide, Skill Sync, Full Verification & Code Review
- **Files:** `SKILL.md`, `references/local-templates.md`, `references/design-system.md`, `references/schemas.md`, `templates/README.md`, `README.md`, `.agents/skills/slide-generator/**`
- **Consumes:** Task 5
- **Produces:** Complete English-only docs, `references/local-templates.md` onboarding workflow, synced skill mirror, full verification evidence, `sync-docs`, and read-only `code-review`
- [x] Step 6.1: Author `references/local-templates.md` and update `SKILL.md`, `references/design-system.md`, `references/schemas.md`, `templates/README.md`, and `README.md`.
- [x] Step 6.2: Run `npx tsx scripts/install-skill.ts --no-fonts` to sync `.agents/skills/slide-generator/`.
- [x] Step 6.3: Run full `npm run typecheck`, full `npm test`, and live CLI verification commands (`list`, `paths`, `inspect`, `init`, `check`, `extract-pptx`, `validate`, `css`).
- [x] Step 6.4: Run `sync-docs` and independent read-only `code-review` on `main..HEAD`; fix any Critical/Important findings and re-verify.
- [x] Step 6.5: Record verification evidence in this plan, mark `status: "completed"`, and commit final slice.

---

## Verification & Evidence

| Check | Status | Evidence |
|---|---|---|
| `npm run typecheck` (`tsc --noEmit`) | **PASS** | Exit code `0` after final commit `08c889e`. |
| `npx tsx scripts/install-skill.ts --no-fonts` | **PASS** | Exit code `0`; copied `42` runtime skill files into `.agents/skills/slide-generator/` including `references/local-templates.md` and `scripts/lib/pptx-inspect.ts`. |
| `scripts/templates.ts check --template <id> --source builtin --strict` (all 5 built-ins) | **PASS** | Exit code `0` with `valid: true, errors: [], warnings: []` on `clean-minimal`, `field-notes`, `mission-brief`, `neo-tactile`, and `pastel-pop`. |
| `npm test` (25 tests total: 20 existing + 5 new local-template tests) | **PASS (23/25; 5/5 new PASS)** | All 5 new test suites (`extensible snake_case style tags`, `layered template registry`, `initLocalTemplate & checkTemplate`, `inspectPptxFile`, `local custom template E2E` incl. Playwright QA + PPTX + CLI subprocesses + `installSkill` preservation) plus English-only audit and 17 other baseline tests PASS. The only 2 failures are the pre-existing Windows DirectWrite font-registration failures on `neo-tactile` and `mission-brief` fixtures documented in `2026-12-22-template-pastel-pop.md`. |
| `sync-docs` (`main...HEAD` vs ADR-0002, Spec, `DECISIONS.md`) | **PASS** | Spec FR-007 updated to record `<id>-default` palette rename on `--from` clones, `DEFAULT_TEMPLATES_DIR` guard, and mutually exclusive `--scope` / `--templates-dir`. |
| Independent read-only `code-review` (3 rounds on `4b06247..08c889e`) | **PASS (`Approve`)** | Round 1 identified 9 Important + 5 Nit findings (fixed in `e22440c`); Round 2 caught 1 `inspectBoxShadows` var-offset regression (fixed in `08c889e`); Round 3 returned `Approve` with 0 Critical, 0 Important, 0 Nit. |

---

## Decisions & Trade-offs

- **No CLI `remove` subcommand:** Deleting user-authored templates is irreversible; users can delete directories directly using the exact path printed by `inspect` or `paths`.
- **Single env var (`SLIDE_GENERATOR_TEMPLATES_DIR`):** Keeps path configuration minimal and directly supports cloud-synced personal template folders without introducing a second overlapping home variable.
- **Hardcoded colors as warning (error under `--strict`):** Encourages `--sg-*` token usage for cross-palette compatibility while allowing strict brand-locked corporate local templates to pass default `check`.
