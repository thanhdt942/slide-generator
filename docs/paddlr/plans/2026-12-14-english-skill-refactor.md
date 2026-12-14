---
task_id: "pdl-2026-12-14-02"
title: "Refactor slide-generator skill suite to English"
classification: 2
status: "completed"
playbook: "refactoring"
active_phase: "completed"
done_predicate: "npm run typecheck, npm test (including skill-contract and zero-Vietnamese regression test), real CLI end-to-end runs on English fixtures, workspace skill refresh, sync-docs, and read-only code-review all pass with zero Critical/Important findings"
created_at: "2026-12-14T22:20:00+07:00"
updated_at: "2026-12-14T22:36:00+07:00"
---

# Implementation Plan: Refactor `slide-generator` Skill Suite to English

- **Date:** 2026-12-14
- **Specification:** [2026-12-14-english-skill-refactor.md](../specs/2026-12-14-english-skill-refactor.md)
- **Status:** completed

---

## 1. Objective & Scope

Refactor the `slide-generator` Agent Skill suite (`SKILL.md`, `references/*.md`, `package.json`, `scripts/lib/schemas.ts`, `schemas/plan.schema.json`, `fixtures/*`, `scripts/__tests__/pipeline.test.ts`, `README.md`) into crisp, idiomatic English while preserving exact pipeline behavior, multilingual deck support, and pre-existing uncommitted font-bundling WIP on disk.

---

## 2. Tasks

### Task 1: Spec, Plan & Reversible Branch Setup
- **Consumes:** Existing repository baseline (`npm run typecheck` PASS, `npm test` 9/9 PASS)
- **Produces:** Branch `refactor/english-skill`, spec, canonical task plan
- [x] Step 1.1: Audit repository for all Vietnamese text, defaults, and uncommitted working-tree changes.
- [x] Step 1.2: Verify baseline `npm run typecheck` and `npm test` (9/9 PASS).
- [x] Step 1.3: Create branch `refactor/english-skill` and commit Spec + Plan.

### Task 2: Refactor Skill Entrypoint, Reference Guides, Package Metadata & Schema Defaults
- **Consumes:** Task 1, `SKILL.md`, `references/*.md`, `package.json`, `scripts/lib/schemas.ts`, `schemas/plan.schema.json`
- **Produces:** English `SKILL.md`, `references/design-system.md`, `references/html-css-rules.md`, `references/schemas.md`, `package.json`, and aligned `"en"` default in `scripts/lib/schemas.ts` & `schemas/plan.schema.json`
- [x] Step 2.1: Refactor `SKILL.md` into concise English following Agent Skills conventions.
- [x] Step 2.2: Refactor `references/design-system.md` into English preserving all 7 palette roles, 3 presets, 9 Google Fonts, 6 pairings, 10 layouts, and content density rules.
- [x] Step 2.3: Refactor `references/html-css-rules.md` and `references/schemas.md` into English with English `plan.json` example values.
- [x] Step 2.4: Update `package.json` `description` to English and align `meta.language` default (`"vi"` -> `"en"`) in both `scripts/lib/schemas.ts` and `schemas/plan.schema.json`.
- [x] Step 2.5: Run `npm run typecheck && npm test` and commit Slice 2 cleanly.

### Task 3: Refactor Fixtures, Tests, Regression Lever & README
- **Consumes:** Task 2, `fixtures/*`, `scripts/__tests__/pipeline.test.ts`, `README.md`
- **Produces:** English fixtures preserving exact layout/OOXML geometry, updated unit/e2e test suite with deterministic skill-contract & English-language regression test, aligned `README.md`
- [x] Step 3.1: Refactor `fixtures/sample_plan.json`, `fixtures/sample_deck.html`, and `fixtures/overflow_deck.html` to English preserving all geometric and overflow invariants.
- [x] Step 3.2: Update Vietnamese test strings in `scripts/__tests__/pipeline.test.ts` and add deterministic skill-contract + zero-Vietnamese-diacritics + schema-default-parity test.
- [x] Step 3.3: Update `README.md` typography summary and test badge while preserving pre-existing uncommitted `--no-fonts` hunks cleanly outside the commit.
- [x] Step 3.4: Run `npm run typecheck && npm test` and commit Slice 3 cleanly.

### Task 4: Refresh Workspace Skill Mirror & End-to-End Verification
- **Consumes:** Task 3
- **Produces:** Updated `.agents/skills/slide-generator/`, verified CLI pipeline outputs and visually inspected PNG screenshots in `workspace/en-refactor-verify/`
- [x] Step 4.1: Run `npx tsx scripts/install-skill.ts --no-fonts` and confirm `.agents/skills/slide-generator/` reflects the English bundle.
- [x] Step 4.2: Run real CLI pipeline (`fetch-assets.ts`, `qa-screenshot.ts`, `extract-dom.ts`, `compile-pptx.ts`) on `fixtures/sample_plan.json`, `fixtures/sample_deck.html`, and `fixtures/overflow_deck.html`; visually inspect all generated PNGs.
- [x] Step 4.3: Clean up temporary verification directory `workspace/en-refactor-verify/`.

### Task 5: Doc Sync, Independent Code Review & PR Delivery
- **Consumes:** Task 4
- **Produces:** `sync-docs` confirmation, independent read-only review verdict, finalized plan, and reviewable PR
- [x] Step 5.1: Run `sync-docs` check against `docs/paddlr/specs/` and `docs/paddlr/plans/`.
- [x] Step 5.2: Dispatch read-only reviewer subagent on `main..HEAD` using `code-reviewer.md`; resolve all 3 Nits (NFC normalization + exact Unicode bounds + regular-file filter, `Poppins` Latin-only wording accuracy, 202-word overflow fixture) and re-verify.
- [x] Step 5.3: Update canonical plan status to `completed` with verbatim verification evidence, commit, and open reviewable PR.

---

## 3. Verification & Evidence

| Check | Command | Status | Evidence |
|---|---|---|---|
| Baseline typecheck | `npm run typecheck` | **PASS** | Exit 0 (`tsc --noEmit`) |
| Baseline tests | `npm test` | **PASS** | Exit 0 (`tests 9, pass 9, fail 0`) |
| Final typecheck | `npm run typecheck` | **PASS** | Exit 0 (0 errors under `strict: true`, `NodeNext`) |
| Final automated suite | `npm test` | **PASS** | Exit 0 (`tests 10, pass 10, fail 0`; includes frontmatter, SKILL.md path resolution, `"en"` default parity, `"vi"` override compatibility, NFC-normalized zero-Vietnamese guard, OOXML ZIP geometry, Drive cleanup, and overflow check) |
| Stage 2 CLI | `UNSPLASH_ACCESS_KEY="" npx tsx scripts/fetch-assets.ts --plan fixtures/sample_plan.json --out workspace/en-refactor-verify/assets.json` | **PASS** | Exit 0 (`status: "failed"`, `reason: "UNSPLASH_ACCESS_KEY is not configured"`) |
| Stage 4 CLI (clean) | `npx tsx scripts/qa-screenshot.ts --html fixtures/sample_deck.html --out workspace/en-refactor-verify/qa` | **PASS** | Exit 0 (`total_slides: 3`, `overflow_slides: []`, 3 Retina PNGs visually verified) |
| Stage 5 CLI | `npx tsx scripts/extract-dom.ts --html fixtures/sample_deck.html --out workspace/en-refactor-verify/layout_ir.json --raster-dir workspace/en-refactor-verify/raster` | **PASS** | Exit 0 (`slides: 3, elements: 38`, exact parity with baseline) |
| Stage 6A CLI | `npx tsx scripts/compile-pptx.ts --ir workspace/en-refactor-verify/layout_ir.json --out workspace/en-refactor-verify/sample.pptx` | **PASS** | Exit 0 (`slides: 3`) |
| Stage 4 CLI (overflow) | `npx tsx scripts/qa-screenshot.ts --html fixtures/overflow_deck.html --out workspace/en-refactor-verify/overflow-qa` | **PASS** | Exit 0 (`total_slides: 1`, `overflow_slides: [1]`, `scroll_height: 846 > client_height: 720`, 202 words) |
| Workspace skill mirror | `npx tsx scripts/install-skill.ts --no-fonts && diff -rq SKILL.md .agents/skills/slide-generator/SKILL.md && diff -rq references .agents/skills/slide-generator/references && diff -rq schemas .agents/skills/slide-generator/schemas` | **PASS** | Exit 0 (`files_copied: 20`, zero diff) |
| Doc sync | `sync-docs` inspection against `main` | **PASS** | 14 files checked; `None — docs aligned with diff` |
| Independent review | Read-only reviewer subagent on `f4acc86..f5d70b0` | **PASS** | Verdict `Approve with Nits` (0 Critical, 0 Important, 3 Nits); all 3 Nits fixed and re-verified |

---

## 4. Decisions & Trade-offs

- **Keep multilingual/Vietnamese font notes inside English `references/design-system.md`:** Preserves value for bilingual/Vietnamese decks while establishing English as the primary authoring language and default locale (`"en"`).
- **Stage only English-refactor hunks in `README.md`:** Keeps pre-existing uncommitted font-bundling work (`assets/fonts/`, `scripts/install-skill.ts`, `README.md` lines 56 & 62) safe on disk without creating dangling references inside the refactor branch commits.
- **Leave `agent_skill_spec_slide_generator.md` untouched:** Historical bootstrap spec referenced by `docs/paddlr/specs/2026-12-14-slide-generator-skill.md`; leaving it preserves historical provenance and minimizes diff scope.
