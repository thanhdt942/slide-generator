# ADR-0001: Separate Slide Templates from Color Palettes

- **Date:** 2026-12-16
- **Status:** Accepted
- **Related Spec:** [2026-12-16-template-system-neo-tactile.md](../specs/2026-12-16-template-system-neo-tactile.md)

## Context

Previously `slide-generator` coupled all visual and structural assumptions (flat `1px` borders, solid canvas, no footer navigation, dark ground limited exclusively to cover/closing, and 10 hardcoded layouts) into `references/design-system.md`. Supporting a radically different deck style like the 51-slide AIIC reference deck (dot-grid canvas, zero-blur offset shadows, pill chrome, segmented progress pills, alternating card fills/shadows, dark section dividers and takeaway grids, 27 layout patterns) while keeping color themes independently swappable requires separating structural style from color tokens.

## Decision

1. **Directory-based template packages (`templates/<id>/`):** Each template owns three files:
   - `template.json` — Zod-validated manifest (`TemplateManifestSchema`) declaring `grammar` (canvas pattern, card style, border width, shadow offset, alternating rhythm, radii), `chrome` (header/title/footer styles, brand slot, `dark_roles`, decorative motif, sub-section nav, takeaway banner), `density`, `default_fonts`, `palettes`, `components`, and `layouts`.
   - `style.css` — Token-driven stylesheet consuming `--sg-*` CSS custom properties (never hardcoding a single palette's hex colors).
   - `GUIDE.md` — Progressive-disclosure layout catalog, HTML recipes, and presentation pacing rules loaded only when that template is selected.
2. **Orthogonal palette resolution (`resolvePalette`):** `plan.json` accepts `design_system.template` (default `"clean-minimal"`), optional `palette_preset`, and `palette` (optional partial override when `palette_preset` is set; full 7 core roles required when omitted) plus optional extended roles (`ink`, `dark_surface`, `tint_primary`, `tint_accent`, `grid_dot`, semantic colors). Changing a core role over a preset clears that preset's dependent extended tokens unless explicitly overridden, and any omitted extended role is deterministically derived via RGB linear interpolation (`mixHex`), allowing any 7-role palette or preset to drive any template without leaking mismatched tints or breaking existing plans.
3. **Materialize tactile primitives cleanly in existing IR:**
   - Zero-blur `box-shadow` declarations emit ordinary native `shape` nodes directly behind the host element in paint order, avoiding a custom shadow IR node and guaranteeing identical flat offset rendering in PowerPoint and Google Slides.
   - Repeated `.slide-container` `background-image` patterns (such as dot grids) are rasterized once per unique style signature with descendants hidden and referenced via optional `SlideIR.background_image`, mapping to locked slide backgrounds (`slide.background = { path }` in PPTX, `stretchedPictureFill` in Google Slides) so users cannot accidentally drag background layers.
   - Inline styled text (`color`, `font_weight`, `italic`, `font_family`) uses optional `TextNode.runs` only when inline segments diverge from the parent style, preserving exact backward compatibility with `TextNode.text`.
   - `<svg>` and `[data-rasterize="true"]` elements are isolated (non-ancestor/non-descendant siblings hidden) before `locator.screenshot()` so overlaid editable HTML labels are never baked into raster PNGs.
   - PptxGenJS `rectRadius` is computed in exact inches (`Math.min(r, Math.min(w, h) / 2) * PX_TO_IN`) instead of hardcoded `0.1`, and equal-sided fully rounded shapes emit `ellipse` / `ELLIPSE`.

## Alternatives Considered

- **Alternative A — Hardcode multiple palettes inside `design-system.md`:** Fails to vary layout grammar, chrome, dark-slide cadence, or structural components.
- **Alternative B — Build a programmatic JSX/React or Nunjucks slide renderer:** Adds build/dependency weight and removes the agent's ability to compose bespoke slide-level HTML/CSS diagrams and fix micro-overflow directly in `deck.html`. Generating the base token+component CSS via `scripts/templates.ts css` gives the reuse lever without introducing a heavy templating framework.
- **Alternative C — Render dot grids as full-slide `<img>` elements in `elements[]`:** Duplicates overlays across every slide and makes them accidentally selectable in PowerPoint when users drag-select text boxes.

## Consequences

- Adding a third template (e.g., editorial magazine or dark technical deck) requires only creating `templates/<id>/{template.json,style.css,GUIDE.md}` with zero TypeScript changes.
- Existing `plan.json` and `LayoutIR` consumers remain 100% backward-compatible.
- `scripts/install-skill.ts` must copy `templates/` and `scripts/templates.ts`, and `pipeline.test.ts` audits `templates/**` under the English-only repository rule.
