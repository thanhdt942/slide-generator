# ADR-0002: Layered Local Template Registry and Extensible Manifest Grammar

- **Date:** 2026-12-24
- **Status:** Accepted
- **Deciders:** User & Antigravity (Paddlr Mode)
- **Tags:** Architecture, Templates, Storage, CLI, Extensibility

## 1. Context & Problem Statement

[ADR-0001](0001-separate-templates-from-palettes.md) separated structural templates (`templates/<id>/`) from color palettes and established a self-contained three-file template package (`template.json`, `style.css`, `GUIDE.md`). That design assumed all templates live inside the `slide-generator` skill bundle (`DEFAULT_TEMPLATES_DIR`) and that each new visual grammar adds enum members to `TemplateManifestSchema` in TypeScript.

End users now want to convert their own private templates (`.pptx` company decks, brand PDFs/screenshots, HTML decks, or forks of built-in templates) into reusable templates stored strictly locally on their machine. The current design blocks this in four concrete ways:

1. **Upgrade data loss:** `scripts/install-skill.ts` runs `fs.rmSync(destTemplatesDir, { recursive: true, force: true })` on every skill reinstall, which wipes any custom template placed inside `<skillDir>/templates/`.
2. **Single-root coupling:** `scripts/lib/templates.ts` searches only `DEFAULT_TEMPLATES_DIR`, and `SKILL.md` points agents to a hardcoded `templates/<id>/GUIDE.md` path.
3. **Rigid closed manifest enums:** `SurfaceGrammarSchema` and `ChromeConfigSchema` restrict descriptive labels (`card_style`, `header_style`, `decorative_motif`, etc.) to closed enums and enforce `dark_roles.min(1)`, preventing local templates with novel visual styles or all-light themes without modifying TypeScript source code.
4. **Fragile discovery boundary:** A single malformed draft template crashes `listTemplates()`, taking down discovery of all built-in and valid local templates.

## 2. Considered Alternatives

### Option A — Gitignored `templates-local/` Directory Inside the Skill Bundle
- Store user templates in `<skillDir>/templates-local/` and teach `install-skill.ts` not to wipe it.
- **Rejected because:** templates stay trapped inside one workspace's `.agents/skills/slide-generator/` install, forcing users to duplicate company templates across every project, breaking when the skill is reinstalled from scratch or hosted in a read-only plugin root, and mixing installer-owned and user-owned state in one tree.

### Option B (Chosen) — Layered Template Resolution with External User Store (`~/.slide-generator/templates/`)
- Separate installer-owned built-in templates from user-owned local templates across an ordered, deduplicated list of `TemplateSearchRoot` entries (highest precedence first):
  1. `cli` (`--templates-dir <dir>`) and `env` (`SLIDE_GENERATOR_TEMPLATES_DIR`, delimited by `path.delimiter`)
  2. `workspace` (`<cwd>/.slide-generator/templates/`, read automatically when present; never auto-created unless requested with `--scope workspace`)
  3. `user` (`~/.slide-generator/templates/`, default target for `templates.ts init`)
  4. `builtin` (`<skillDir>/templates/`, read-only shipped templates)
- Return explicit provenance (`source`, `dir`, `guide_path`, `assets[]`, `overrides?`) from `list` and `inspect` so agents never guess template file paths.
- Keep strict enums only where TypeScript branches (`SlideRoleSchema`, `CanvasPatternSchema`); open descriptive grammar/chrome tags to `snake_case` identifiers (`/^[a-z][a-z0-9_]*$/`) and allow `dark_roles: []` plus optional `meta` (`author`, `version`, `source_origin`, `locked_palette`).
- Support an optional per-template `assets/` directory with safe `url("./assets/...")` -> `file://` URI rewriting during CSS rendering.
- Extend `scripts/templates.ts` with `paths`, `init`, `check`, and pure-Node `extract-pptx` (zero new npm dependencies).

### Option C — OS-Specific Hidden AppData Directories + JSON Registry Database
- Store templates under `%APPDATA%` / `~/Library/Application Support` / `~/.local/share` with a central `registry.json` index.
- **Rejected because:** AppData/Library paths are hidden in Windows Explorer and macOS Finder, hurting inspectability for users editing `style.css` or dropping logos into `assets/`, and a separate index file creates sync drift against the filesystem directory structure.

## 3. Decision Outcome

Chosen option: **Option B (Layered Template Resolution with External User Store)**, because it guarantees upgrade-safe idempotency for `install-skill.ts`, shares personal/company templates seamlessly across all workspaces, supports optional project-scoped templates and cloud-synced directories via a single environment variable (`SLIDE_GENERATOR_TEMPLATES_DIR`), and enables zero-TypeScript-edit local templates.

### Positive Consequences
- Reinstalling or upgrading the skill (`npm run install:skill`) never touches user templates.
- Cross-template palette presets interoperate transparently across all layers (`env`/`workspace`/`user`/`builtin`).
- Broken local drafts emit structured `warnings[]` during `list` instead of crashing discovery, while explicit `loadTemplate()` and `check` surface actionable errors.
- Automated repository tests pass `{ source: "builtin" }` or isolated temp roots, remaining 100% deterministic regardless of personal templates installed on a developer's machine.
- Adding future built-in or local visual grammars requires zero changes to `scripts/lib/schemas.ts`.

### Negative Consequences & Trade-offs
- Local templates with custom `.ttf`/`.otf` fonts inside `assets/fonts/` render accurately in Chromium (`qa-screenshot` / `extract-dom`), but PowerPoint recipients without those fonts installed locally will still see font substitution unless they install the font or specify a fallback Google Font.
- `plan.json` files referencing a local template ID are portable only to machines that also have that template installed (mitigated by clear error messages listing all searched directories).

## 4. Links & References
- Extends: [ADR-0001: Separate Slide Templates from Color Palettes](0001-separate-templates-from-palettes.md)
- Feature Spec: [2026-12-24-local-custom-templates.md](../specs/2026-12-24-local-custom-templates.md)
- Implementation Plan: [2026-12-24-local-custom-templates.md](../plans/2026-12-24-local-custom-templates.md)
