# Local Reusable Custom Templates Guide

Read this guide when the user wants to turn their own slide template (a `.pptx` deck, PDF/screenshots, HTML/CSS deck, or brand guidelines) into a **reusable template stored locally on their machine**, or manage local templates outside the built-in skill bundle.

## 1. Where Local Templates Live (Upgrade-Safe Layered Resolution)

`slide-generator` resolves templates in strict precedence order (highest to lowest), deduplicating identical canonical directories:

| Priority | `source` | Location | Purpose |
|---|---|---|---|
| 1 | `cli` / `env` | `--templates-dir <dir>` or `SLIDE_GENERATOR_TEMPLATES_DIR` (`:` / `;` delimited) | Explicit custom path or cloud-synced personal folder (OneDrive, iCloud, Dropbox) |
| 2 | `workspace` | `<cwd>/.slide-generator/templates/` | Optional project-scoped local templates (read automatically if present; gitignored in this repo) |
| 3 | `user` *(default)* | `~/.slide-generator/templates/` (`%USERPROFILE%\.slide-generator\templates` on Windows) | Default machine-wide private template store shared across all workspaces |
| 4 | `builtin` | `<skillDir>/templates/` | Shipped read-only templates (`clean-minimal`, `field-notes`, `mission-brief`, `neo-tactile`, `pastel-pop`) |

Because local templates live **outside** `<skillDir>/templates/`, re-running `npm run install:skill` or upgrading the skill never overwrites or deletes them.

Inspect active search paths on the current machine at any time:

```bash
npx tsx scripts/templates.ts paths
```

## 2. Package Structure & Local Assets

Every local template directory uses the exact same 3-file contract as built-in templates, plus an optional `assets/` folder for reusable brand media:

```text
~/.slide-generator/templates/<kebab-id>/
├── template.json       # Validated manifest (TemplateManifestSchema)
├── style.css           # Token-driven CSS (--sg-* custom properties)
├── GUIDE.md            # Layout catalog, voice/cadence rules, and HTML recipes
└── assets/             # Optional reusable logos, graphics, or custom .ttf/.otf fonts
```

- **Custom visual grammar without editing TypeScript:** `card_style`, `header_style`, `title_style`, `footer_style`, `brand_slot`, `decorative_motif`, `sub_section_nav`, `takeaway_banner`, `alternating_rhythm`, and `layouts[].category` accept any lowercase `snake_case` identifier (`/^[a-z][a-z0-9_]*$/`). All-light decks may set `chrome.dark_roles: []`. Only `SlideRole` and `canvas_pattern` (`solid`, `dot_grid`, `ruled_grid`) remain closed enums.
- **Brand-locked palettes:** Set optional `meta.locked_palette: true` in `template.json` when a corporate template's default brand palette should be preserved unless the user explicitly asks to recolor it.
- **Asset URL rewriting:** Inside `style.css`, reference local files as `url("./assets/<file>")` (or `url("./assets/fonts/<font>.ttf")`). `scripts/templates.ts css` automatically rewrites them into safe `file://` URIs pointing inside `<templateDir>/assets/` while blocking `..` escapes. For HTML `<img src>` logos in Stage 3, read the exact `file_uri` values from `npx tsx scripts/templates.ts inspect --template <id>`.
- **Custom fonts caveat:** Bundled `.ttf`/`.otf` fonts in `assets/fonts/` render accurately in Chromium during Visual QA and DOM extraction via `@font-face`, but PowerPoint `.pptx` exports do not embed font binaries. Remind the user to install proprietary fonts locally or keep a Google Font fallback.
- **Shadowing & fault isolation:** Creating a local template with the same `id` as a built-in template requires `--force` on `init` and surfaces `overrides: ["builtin"]` in `list`/`inspect`. Broken non-builtin drafts emit `warnings[]` during `list` without breaking built-in templates, while explicit `inspect`/`load`/`check` fails with the exact error.

## 3. 5-Step Workflow: Turning a User's Reference Deck into a Local Template

Follow these steps whenever a user provides their own template to save locally:

### Step 1: Analyze the User's Source Artifact
- **If `.pptx`:** Run the zero-dependency OOXML extractor to inspect slide dimensions, theme colors, top slide hex colors, font families, per-slide `background_hex`, per-slide `elements[]` geometry (`x_pct`, `y_pct`, `w_pct`, `h_pct`, `shape_preset`, `fill_hex`, `border_hex`, `border_pt`, `rotation_deg`, `font_family`, `font_size_pt`, `bold`, `text_color_hex`, `table_rows`/`table_cols`, and `media_ref`), and extract embedded images/logos:
  ```bash
  npx tsx scripts/templates.ts extract-pptx --pptx <path/to/reference.pptx> --out-assets ./workspace/tmp-extract/media --out ./workspace/tmp-extract/report.json
  ```
  - Use recurring `media_ref` + consistent `(x_pct, y_pct)` across slides to distinguish reusable brand logos from one-off content photos.
  - **Optional visual preview cross-check:** If the user also provided slide screenshots/PDF — or if LibreOffice (`soffice --headless --convert-to pdf`) or PowerPoint is already installed locally — you may optionally render preview images of representative slides to visually verify spacing and motifs alongside the OOXML report. If neither is available, author the template directly from the OOXML geometry report without requiring extra installations.
- **If PDF / PNG / JPG screenshots:** Inspect every reference slide visually to extract colors, typography, header/footer chrome, card grammar, dark-slide roles, and distinct layout archetypes.
- **If HTML/CSS deck or brand guide:** Inspect `:root` variables, CSS classes, and layout structures, or pick the closest built-in template to clone via `--from <base-id>`.

### Step 2: Scaffold the Local Package
Create an isolated, valid starter or clone in `~/.slide-generator/templates/<kebab-id>/` (add `--scope workspace` only when the user wants the template scoped to the current project):

```bash
npx tsx scripts/templates.ts init --id <kebab-id> [--from <base-id>] [--scope user|workspace] [--name "<Display Name>"]
```

Copy only reusable brand media (company logo PNGs, vector motifs, optional custom fonts) into `<templateDir>/assets/`. Do not copy one-off content photos from a sample deck.

### Step 3: Author `template.json`, `style.css`, and `GUIDE.md`
1. Map the extracted brand colors onto the 7 core palette roles (`ground`, `surface`, `dark_ground`, `primary`, `accent`, `text_primary`, `text_muted`) plus any needed extended roles (`ink`, `tint_primary`, `tint_accent`, etc.) in `template.json`. Add `meta: { source_origin: "...", locked_palette: true }` if it is a fixed corporate brand template.
2. Author `style.css` using `--sg-*` CSS custom properties and strictly avoiding forbidden export CSS (`backdrop-filter`, `clip-path`, `position: fixed/sticky`, `@keyframes`/`animation`, blurred or `inset` `box-shadow`). Keep `.slide-container` locked to `1280px x 720px`.
3. Write `GUIDE.md` with layout IDs, chrome rules, density limits, logo placement instructions (referencing `assets/...`), and copy-ready HTML recipes. Strip all private/confidential sample text from the user's reference deck so `GUIDE.md` stays generic and reusable.

### Step 4: Run the Static Quality Gate (`check`)
Validate manifest integrity, forbidden CSS, hardcoded color usage, WCAG 2.1 contrast ratios, asset references, and CSS rendering:

```bash
npx tsx scripts/templates.ts check --template <kebab-id>
```

Pass `--strict` to also fail on any hardcoded hex/rgb colors inside `style.css`. Fix every reported error before proceeding.

### Step 5: Smoke-Test on the Real Pipeline
Generate a minimal 3-slide smoke deck (cover, content, closing) in a temporary workspace referencing `"template": "<kebab-id>"`, then run:

1. `npx tsx scripts/templates.ts validate --plan ./workspace/<smoke>/plan.json`
2. `npx tsx scripts/templates.ts css --plan ./workspace/<smoke>/plan.json --out ./workspace/<smoke>/template.css`
3. `npx tsx scripts/qa-screenshot.ts --html ./workspace/<smoke>/deck.html --out ./workspace/<smoke>/qa` (confirm `overflow_slides: []` and visually inspect the 2x PNGs)
4. `npx tsx scripts/extract-dom.ts --html ./workspace/<smoke>/deck.html --out ./workspace/<smoke>/layout_ir.json --raster-dir ./workspace/<smoke>/raster`
5. `npx tsx scripts/compile-pptx.ts --ir ./workspace/<smoke>/layout_ir.json --out ./workspace/<smoke>/smoke.pptx`

Once the smoke `.pptx` compiles cleanly, delete the temporary smoke workspace and report the installed local template `id`, directory path (`dir`), and layout count to the user.

## 4. Managing & Removing Local Templates

- **List only local user templates:** `npx tsx scripts/templates.ts list --source user`
- **Inspect resolved paths and assets:** `npx tsx scripts/templates.ts inspect --template <kebab-id>`
- **Remove a local template:** Delete the folder printed in `dir` directly via your file manager or shell (the CLI is intentionally non-destructive).
