# Specification: Refactor `slide-generator` Skill Suite to English

- **Date:** 2026-12-14
- **Status:** Active
- **Related Spec:** [2026-12-14-slide-generator-skill.md](2026-12-14-slide-generator-skill.md)

## 1. Problem & Goal

The `slide-generator` Agent Skill bundle (`SKILL.md`, `references/*.md`, `package.json`, `fixtures/*`, schema defaults, and test sample text) is currently authored in Vietnamese, while the codebase (`scripts/*.ts`, `README.md`, and `docs/paddlr/`) is written in English. Refactor the entire skill suite into clear, concise, idiomatic English so any English-first AI agent or developer can read, trigger, and maintain the skill without mixed-language friction, while retaining full multilingual deck support (including Vietnamese diacritics in typography guidance).

## 2. Recorded Assumptions

Because `pauseOnAmbiguity` is `false` (default), the following conventions are adopted without blocking:

1. **Multilingual capability preserved:** Refactoring the skill into English changes the authoring language and default `meta.language` (`"vi"` -> `"en"`), not the skill's ability to generate decks in Vietnamese or other languages. `references/design-system.md` retains the full 9-font table (preserving uncommitted local font additions) and documents Vietnamese diacritic compatibility alongside English defaults.
2. **Historical artifacts left untouched:** `agent_skill_spec_slide_generator.md` (the original Vietnamese bootstrap input linked as `Source Spec` from the initial spec) and the completed plan `docs/paddlr/plans/2026-12-14-slide-generator-skill.md` remain untouched to preserve historical provenance and terminal immutability.
3. **Pre-existing uncommitted WIP preserved:** Uncommitted local font-bundling work (`assets/fonts/`, `scripts/install-skill.ts`, and font-install lines in `README.md`) is preserved intact on disk and excluded from this refactor's Git commits so the branch stays self-contained and reviewable.

## 3. Scope

### In Scope
- `SKILL.md`: Rewrite YAML frontmatter `description`, 6-stage workflow, path note, and reference links into crisp English.
- `references/design-system.md`: Refactor into English while keeping all 7 palette roles, 3 presets, all 9 curated Google Fonts, 6 pairings, 10 layouts, and content density rules.
- `references/html-css-rules.md`: Refactor fixed `1280x720px` canvas rules, forbidden CSS table, SVG/chart rules, typography, whitespace, and DOM hygiene into English.
- `references/schemas.md`: Refactor documentation of all 4 JSON contracts and replace Vietnamese example values in `plan.json` with English equivalents.
- `package.json`: Update `description` to English.
- `scripts/lib/schemas.ts` & `schemas/plan.schema.json`: Align `meta.language` default from `"vi"` to `"en"` in lockstep while continuing to accept any explicit language code (e.g., `"vi"`).
- `fixtures/sample_plan.json`, `fixtures/sample_deck.html`, `fixtures/overflow_deck.html`: Convert fixture content and `lang` attributes to English while preserving exact structural invariants (3 slides, zero overflow on `sample_deck.html`, 48px cover heading, rasterized SVG with zero `<text>`, 5x4 table spanning `1152px` / `10,972,800` EMU, and guaranteed vertical overflow on `overflow_deck.html`).
- `scripts/__tests__/pipeline.test.ts`: Update Vietnamese sample strings to English and add a deterministic structural/English-language regression test verifying `SKILL.md` frontmatter, referenced paths, schema default parity, and zero Vietnamese diacritics across runtime skill files and fixtures.
- `README.md`: Align English-first multilingual typography summary and test count badge with the updated design system and test suite.
- `.agents/skills/slide-generator/`: Refresh gitignored local workspace skill mirror via `npx tsx scripts/install-skill.ts --no-fonts`.

### Out of Scope
- Functional changes to Playwright QA, DOM extraction, PPTX compilation, or Google Slides API logic.
- Rewriting or deleting `agent_skill_spec_slide_generator.md` or completed historical plans.
- Committing pre-existing uncommitted local font-bundling changes (`assets/fonts/`, `scripts/install-skill.ts`).

## 4. Behavioral Contract & Invariants

All pipeline execution behavior remains invariant:
- `1280x720px` canvas, `LAYOUT_WIDE` (`13.3333... x 7.5 in`), `PX_TO_IN = 1 / 96`, `PX_TO_PT = 0.75`.
- Google Slides EMU scaling (`px * 0.5625 * 12700`), `<= 300` request batching, and Drive temp upload cleanup.
- `DeckPlanSchema` accepts any explicit `meta.language` string (including `"vi"`) and defaults omitted `meta.language` to `"en"`, matching `schemas/plan.schema.json`.
- Zero behavioral regression across all existing unit and end-to-end OOXML tests.

## 5. Acceptance Criteria

1. `npm run typecheck` exits `0` with zero TypeScript errors.
2. `npm test` passes all existing tests plus the new skill-contract & English-language regression test.
3. Zero Vietnamese diacritics remain in `SKILL.md`, `references/*.md`, `schemas/*.schema.json`, `package.json`, `fixtures/*`, `scripts/**/*.ts`, or `README.md`.
4. Real end-to-end CLI runs succeed on the refactored English fixtures:
   - `fetch-assets.ts` on `fixtures/sample_plan.json` exits `0` with graceful fallback.
   - `qa-screenshot.ts` -> `extract-dom.ts` -> `compile-pptx.ts` on `fixtures/sample_deck.html` produces 3 Retina PNGs (visually inspected), `overflow_slides: []`, valid `LayoutIR`, rasterized SVG PNG, and a valid 3-slide `.pptx`.
   - `qa-screenshot.ts` on `fixtures/overflow_deck.html` produces `overflow_slides: [1]` with exit code `0`.
5. `.agents/skills/slide-generator/SKILL.md` and `references/` match the refactored English skill bundle.
6. `sync-docs` and an independent read-only `code-review` pass with zero Critical or Important issues.
