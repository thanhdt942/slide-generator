# Specification: Local Reusable Custom Templates

- **Date:** 2026-12-24
- **Status:** Approved
- **Classification:** Level 3 (Architectural extension across template storage resolution, manifest schema extensibility, CLI lifecycle tooling, pure-Node `.pptx` inspection, and skill onboarding workflow)
- **Related ADRs:** [ADR-0001](../decisions/0001-separate-templates-from-palettes.md), [ADR-0002](../decisions/0002-layered-local-template-registry.md)

## 1. Overview & Goal

In addition to the 5 shipped built-in templates (`clean-minimal`, `field-notes`, `mission-brief`, `neo-tactile`, `pastel-pop`), users frequently bring their own presentation template (such as a company `.pptx` deck, brand PDF/screenshots, an existing HTML deck, or a brand kit) and want to turn it into a reusable template stored strictly locally on their machine.

This feature adds a layered local template architecture, extensible manifest grammar, non-destructive scaffolding and static validation tooling (`init`, `check`, `paths`), a zero-dependency `.pptx` OOXML inspector (`extract-pptx`), local template asset support (`assets/`), and a progressive-disclosure agent authoring guide (`references/local-templates.md`).

## 2. Problem & Context

1. `scripts/install-skill.ts` wipes `<targetDir>/templates` on every reinstall, destroying any custom template copied into the skill directory.
2. `scripts/lib/templates.ts` resolves only `DEFAULT_TEMPLATES_DIR`, and `SKILL.md` hardcodes `templates/<id>/GUIDE.md`.
3. `TemplateManifestSchema` closes `card_style`, `header_style`, `decorative_motif`, and other descriptive tags to fixed enums and requires `dark_roles.min(1)`, forcing TypeScript edits for novel local designs or all-light corporate decks.
4. `listTemplates()` throws on the first invalid directory, letting one broken local draft break listing for all built-in templates.
5. Agents lack both a documented workflow and a deterministic cross-platform `.pptx` inspector to extract exact colors, fonts, structure, and logos from a user's reference deck.

## 3. Scope

### In Scope
- Layered template discovery and loading in `scripts/lib/templates.ts` across `cli` > `env` (`SLIDE_GENERATOR_TEMPLATES_DIR`) > `workspace` (`<cwd>/.slide-generator/templates`) > `user` (`~/.slide-generator/templates`) > `builtin` (`<skillDir>/templates`), with canonical-path deduplication and full backward compatibility for single-path callers.
- Provenance metadata (`source`, `dir`, `guide_path`, `overrides?`, `assets[]`) returned by `list` and `inspect`.
- Fault-isolated discovery (`discoverTemplates()` returning `{ templates, warnings, search_paths }`), keeping built-in failures strict while isolating malformed non-builtin drafts into `warnings`.
- Cross-layer `palette_preset` lookup so user and built-in palettes work across any template.
- Safe per-template `assets/` discovery and CSS `url("./assets/...")` -> `file://` URI rewriting with strict path-containment validation.
- Backward-compatible schema extensibility in `scripts/lib/schemas.ts` and `schemas/template.schema.json` (open `snake_case` descriptive style tags with documented known presets, `dark_roles` allowing empty `[]`, optional `meta` block with `author`, `version`, `source_origin`, `locked_palette`).
- New CLI subcommands in `scripts/templates.ts`: `paths`, `init`, `check`, and `extract-pptx`, plus `--source` and `--templates-dir` filtering on `list`, `inspect`, `css`, and `validate`.
- Pure-Node zero-dependency OOXML inspector in `scripts/lib/pptx-inspect.ts` (reusing `node:zlib` deflate/store ZIP extraction) to extract slide dimensions, theme colors, top slide hex colors, font families, slide structural summaries, and embedded `ppt/media/*` assets with path-traversal protection.
- Documentation and skill updates: `SKILL.md`, `references/local-templates.md`, `references/design-system.md`, `references/schemas.md`, `templates/README.md`, `README.md`, `.gitignore` (`.slide-generator/`), and synced `.agents/skills/slide-generator/`.
- Comprehensive unit and end-to-end tests in `scripts/__tests__/pipeline.test.ts` (isolating built-in assertions via `{ source: "builtin" }`).

### Out of Scope
- Cloud template registry, remote download/publishing, or team sync servers (users wanting cloud sync across personal machines can point `SLIDE_GENERATOR_TEMPLATES_DIR` at a synced folder).
- Destructive CLI `remove`/`delete` subcommand (users remove local folders directly via the path shown by `inspect`/`paths`).
- Automatic zero-shot `.pptx`-to-HTML conversion without agent review (the extractor supplies exact facts and assets; the agent authors clean token-driven `template.json`/`style.css`/`GUIDE.md` and verifies visually).
- Embedding `.ttf` binaries inside `.pptx` files (`pptxgenjs` does not support font embedding; `check` emits a clear reminder).

## 4. Requirements

- **FR-001 Layered Template Resolution:** `resolveTemplateRoots()` must resolve search roots in strict precedence order: explicit `cli` (`--templates-dir`) > `env` (`SLIDE_GENERATOR_TEMPLATES_DIR`, split by `path.delimiter`) > `workspace` (`<cwd>/.slide-generator/templates`) > `user` (`~/.slide-generator/templates`) > `builtin` (`DEFAULT_TEMPLATES_DIR`), deduplicating identical canonical directories while keeping the highest-precedence entry.
- **FR-002 Backward Compatibility & Test Isolation:** Passing a string `templatesDir` to existing functions (`loadTemplate`, `listTemplates`, `renderTemplateCss`, `renderCssForPlan`, `validatePlanAgainstTemplate`) must search only that directory. Passing `TemplateResolveOptions` with `roots` or `source: "builtin"` must isolate discovery deterministically from the developer's home directory.
- **FR-003 Fault-Isolated Discovery:** `discoverTemplates()` must return `{ templates, warnings, search_paths }`. Broken non-builtin template directories must populate `warnings[]` without failing discovery of valid templates; broken `builtin` templates must still throw. Explicit `loadTemplate(id)` on a broken higher-precedence directory must throw that exact validation error rather than silently falling back.
- **FR-004 Provenance & Shadowing Visibility:** Every `TemplateSummary` must include `source`, `dir`, `guide_path`, and optional `overrides` when a higher-precedence template shares an `id` with lower-precedence layer(s). `inspect` must additionally include `css_path` and `assets[]` (`{ rel_path, abs_path, file_uri }`).
- **FR-005 Extensible Manifest Schema:** `TemplateManifestSchema` and `schemas/template.schema.json` must keep strict enums on `SlideRoleSchema` and `CanvasPatternSchema`, accept any valid `snake_case` identifier (`/^[a-z][a-z0-9_]*$/`) on descriptive grammar/chrome/layout-category fields (while documenting known presets), permit `dark_roles: []`, and support optional `meta: { author?, version?, source_origin?, locked_palette? }`.
- **FR-006 Local Template Asset URI Rewriting:** `renderTemplateCss()` must rewrite relative `url("./assets/...")` / `url("assets/...")` references in `style.css` to `file://` URIs pointing inside `<templateDir>/assets/`, rejecting any path escaping `assets/` (including `..` or symlinks outside `assets/`).
- **FR-007 Atomic Template Scaffolding (`init`):** `initLocalTemplate()` / `templates.ts init --id <id> [--from <base>] [--scope user|workspace] [--templates-dir <dir>] [--force]` must scaffold a complete valid template package (`template.json`, `style.css`, `GUIDE.md`, `assets/`) via staged temp directory + atomic rename. Without `--force`, it must refuse overwriting an existing local template or accidentally shadowing a built-in template ID; it must also refuse scaffolding directly into `DEFAULT_TEMPLATES_DIR`. When cloning with `--from`, it must rename the cloned default palette to `<id>-default` so editing the clone never shadows global built-in preset IDs. `--scope` and `--templates-dir` are mutually exclusive on the CLI.
- **FR-008 Static Template Quality Gate (`check`):** `checkTemplate()` / `templates.ts check (--template <id> | --dir <path>) [--strict]` must validate manifest integrity, detect forbidden PPTX/Google Slides CSS (`backdrop-filter`, `clip-path`, `position: fixed/sticky`, `animation`/`@keyframes`, blurred or `inset` `box-shadow`), warn on hardcoded hex/rgb colors inside `.slide-container` (error under `--strict`), verify WCAG 2.1 contrast tokens and `renderTemplateCss()` execution, and audit `assets/` references.
- **FR-009 Pure-Node `.pptx` OOXML Inspector (`extract-pptx`):** `inspectPptxFile()` / `templates.ts extract-pptx --pptx <file.pptx> [--out-assets <dir>] [--out <report.json>]` must read `.pptx` archives with zero external dependencies (`node:zlib`), returning slide dimensions, aspect ratio, theme colors, frequency-ranked slide hex colors, theme/slide fonts, per-slide summaries (including `background_hex` with layout fallback and `elements[]` normalized percentage geometry, preset shapes, fills/borders, typography, table dimensions, grouped-shape transforms, layout placeholder inheritance, and correlated `media_ref`), and media list, optionally extracting sanitized `ppt/media/*` filenames into `--out-assets` while preventing ZIP-slip traversal and capping decompressed entry size.
- **FR-010 Upgrade-Safe Skill Installation:** Re-running `npm run install:skill` must preserve user templates in `~/.slide-generator/templates/` and workspace templates in `<cwd>/.slide-generator/templates/` untouched, while copying updated `scripts/lib/pptx-inspect.ts` and `references/local-templates.md` into `.agents/skills/slide-generator/`.
- **NFR-001 English-Only Skill Artifacts:** All repository docs, schemas, scripts, references, templates, and tests must remain strictly English (zero Vietnamese diacritics). User local templates created outside the repo may use any language.

## 5. Confirmed Technical Decisions

Confirmed by the user on 2026-12-24:
1. **Two local tiers + env/cli override:** Default `~/.slide-generator/templates/` (`user`) + optional `<cwd>/.slide-generator/templates/` (`workspace`) + `SLIDE_GENERATOR_TEMPLATES_DIR` (`env`) / `--templates-dir` (`cli`), falling back to `builtin`.
2. **Include pure-Node `extract-pptx`:** Ship Phase 1 (layered resolver, extensible schema, asset URL rewriting, `init`/`check`/`paths`, `references/local-templates.md`) and Phase 2 (`extract-pptx` pure-Node OOXML extractor) together on one feature branch.
3. **Branch base:** Branch `feat/local-custom-templates` directly from `main` (`4b06247`, which includes merged `pastel-pop` and CRLF fixes).

## 6. Acceptance Criteria

1. `npm run typecheck` exits `0`.
2. `npm test` passes all existing tests (with built-in assertions isolated via `{ source: "builtin" }`) and all new tests covering:
   - Schema extensibility (custom `snake_case` grammar/chrome tags, `dark_roles: []`, optional `meta`, invalid uppercase/spaced tags rejected).
   - Layered resolution precedence (`cli` > `env` > `workspace` > `user` > `builtin`), canonical deduplication, shadowing `overrides`, cross-layer palette lookup, and fault-isolated `warnings[]` for broken local drafts.
   - Local `assets/` listing, `./assets/...` CSS URL rewriting to `file://`, and path-traversal rejection.
   - `init` (blank starter and `--from` clone, atomic staging, built-in collision guard, `--force` override), `check` (clean pass, forbidden CSS errors, hardcoded hex warning vs `--strict` error, contrast warning, broken asset error), and `paths`.
   - `extract-pptx` on a real compiled `.pptx` artifact (slide size, colors, fonts, slide summary, sanitized media extraction + ZIP-slip guard).
   - End-to-end local template pipeline: scaffold local template with a local logo in `assets/` -> validate plan -> emit CSS -> `qa-screenshot` (zero overflow) -> `extract-dom` -> `compile-pptx` -> verify logo image and shapes embedded in `.pptx` OOXML, plus verify `installSkill` leaves user local templates untouched.
3. CLI commands (`list`, `inspect`, `paths`, `init`, `check`, `extract-pptx`, `css`, `validate`) execute cleanly against isolated temp directories with expected exit codes (`0` on pass, `1` on validation failure).
4. `npx tsx scripts/install-skill.ts --no-fonts` syncs `.agents/skills/slide-generator/` cleanly including `references/local-templates.md` and `scripts/lib/pptx-inspect.ts`.
5. `sync-docs` and read-only `code-review` pass with zero Critical or Important findings.
