# Design System, Templates & Typography Guide

Read this document in **Stage 1** before writing `plan.json`.

## 1. Templates vs. Color Palettes

`slide-generator` separates **structural template** from **color palette** so you can change a deck's entire visual and layout grammar independently of its colors:

- **Template (`design_system.template`):** Lives in `templates/<id>/` (`template.json`, `style.css`, `GUIDE.md`). Controls canvas pattern (`solid`, `dot_grid`, `ruled_grid`), card style (`flat_hairline`, `hard_offset`, `borderless_rule`), border/radius/shadow geometry, header/footer chrome, which slide roles use `dark_ground`, density caps, and the available `layout_type` catalog.
- **Palette (`design_system.palette_preset` + `design_system.palette`):** Controls semantic colors only. Any 7-role palette can drive any template; omitted extended roles are derived automatically via sRGB mixing when `scripts/templates.ts css` runs.

### Shipped Templates

| Template (`id`) | Best For | Structural Character | Dark Roles | Layouts | Guide |
|---|---|---|---|---|---|
| `clean-minimal` *(default)* | Executive updates, corporate reports, concise pitches | Solid canvas, flat `1px` hairline cards, inline uppercase eyebrow, no footer, action-statement titles | `cover`, `closing` | 10 | `templates/clean-minimal/GUIDE.md` |
| `neo-tactile` | Technical seminars, workshops, architecture & research decks | `24px` dot-grid canvas, `2.5px` ink borders, `6px` hard offset shadows, alternating fill/shadow rhythm, pill eyebrows, segmented progress strip, takeaway banners, question-led titles | `cover`, `divider`, `interstitial`, `closing` (+ `dark_takeaways_grid`) | 27 | `templates/neo-tactile/GUIDE.md` |

Inspect all installed templates (including custom ones added under `templates/`) with:

```bash
npx tsx scripts/templates.ts list
```

## 2. Role-Based Color Palette

Every deck specifies **7 core roles** in `design_system.palette` whenever `design_system.palette_preset` is omitted (preserving compatibility across all templates). When `palette_preset` is set, `palette` is optional and may contain only partial overrides; changing any core role automatically clears and re-derives its dependent extended roles unless overridden explicitly:

| Role (`palette.*`) | Usage Rule |
|---|---|
| `ground` | Primary light background for light content slides (and `divider` / `sub_divider` when not in `chrome.dark_roles`) |
| `surface` | Card fill, elevated panels, and light table containers on `ground` |
| `dark_ground` | Dark background used for slide roles listed in the active template's `chrome.dark_roles` |
| `primary` | Primary structural brand accent (eyebrows, headers, bars, secondary dark surface base) |
| `accent` | Secondary vivid highlight (KPIs, active progress pill, emphasis spans, alternating shadows) |
| `text_primary` | Primary copy on light `ground` (contrast ratio >= 7:1) |
| `text_muted` | Supporting text, captions, and data source notes |

Templates such as `neo-tactile` also accept optional extended roles (`ink`, `dark_surface`, `dark_text`, `dark_muted`, `tint_primary`, `tint_accent`, `tint_accent_strong`, `grid_dot`, `border_subtle`, `semantic_ok`, `semantic_ok_bg`, `semantic_warn`, `semantic_warn_bg`, `semantic_danger`, `semantic_danger_bg`). When omitted, `resolvePalette()` derives them deterministically from the 7 core roles.

### Curated Palette Presets (Cross-Template)

Any preset ID can be used on **any** template via `design_system.palette_preset` or `--palette <id>`:

| Preset (`id`) | Default Template | `ground` | `dark_ground` | `primary` | `accent` |
|---|---|---|---|---|---|
| `modern-tech-blue` | `clean-minimal` | `#F8FAFC` | `#0F172A` | `#2563EB` | `#0EA5E9` |
| `executive-teal-slate` | `clean-minimal` | `#FFFFFF` | `#111827` | `#0F766E` | `#F59E0B` |
| `strategic-indigo` | `clean-minimal` | `#F8FAFC` | `#0F172A` | `#4F46E5` | `#10B981` |
| `indigo-orange` | `neo-tactile` | `#FAF9FC` | `#1B144B` | `#383070` | `#EE7621` |
| `forest-amber` | `neo-tactile` | `#F9FBF9` | `#102D22` | `#1F513E` | `#E59017` |
| `charcoal-coral` | `neo-tactile` | `#FAFAFA` | `#18181B` | `#3F3F46` | `#F04E45` |

## 3. Curated Google Fonts (English & Multilingual Support)

Select from the verified Google Fonts below (maximum **2 primary font families** per deck, optionally paired with `JetBrains Mono` for metrics or code):

| Font | Category | Diacritic Support | Best For |
|---|---|---|---|
| `Inter` | Neo-Grotesque Sans | Latin + Vietnamese | English decks, data tables, UI copy, crisp minimalist body text |
| `Be Vietnam Pro` | Geometric Sans | Latin + Vietnamese | Vietnamese and bilingual (Vietnamese-English) headings and body text |
| `Montserrat` | Geometric Sans | Latin + Vietnamese | Bold, authoritative geometric headings and seminar decks (`neo-tactile` default) |
| `Manrope` | Modern Sans | Latin + Vietnamese | Refined, contemporary product and design presentations |
| `Plus Jakarta Sans` | Humanist Sans | Latin + Vietnamese | Startup, SaaS, and product launch slide titles |
| `Roboto` | Grotesque Sans | Latin + Vietnamese | Dense technical reports and structured operational updates |
| `Merriweather` | Serif | Latin + Vietnamese | Pull quotes (`quote_callout`), editorial, and strategy narratives |
| `Poppins` | Geometric Sans | Latin (no Vietnamese) | Friendly, modern Latin/English display headings (avoid for Vietnamese body text) |
| `JetBrains Mono` | Monospace | Latin + Vietnamese | Code snippets, terminal blocks, technical specs, and tabular metrics |

### Recommended Font Pairings

- **Minimalist / International (`clean-minimal` default):** Heading `Inter` (Bold) + Body `Inter` (Regular) + Mono `JetBrains Mono`
- **Tactile Seminar / Bilingual (`neo-tactile` default):** Heading `Montserrat` (ExtraBold/Bold) + Body `Montserrat` (Medium/Regular) + Mono `JetBrains Mono`
- **Modern / Bilingual (Vietnamese-English):** Heading `Be Vietnam Pro` (Bold) + Body `Be Vietnam Pro` (Regular) or `Inter` + Mono `JetBrains Mono`
- **Refined / Product:** Heading `Manrope` or `Plus Jakarta Sans` + Body `Inter` (or `Be Vietnam Pro` for Vietnamese) + Mono `JetBrains Mono`
- **Friendly Display (English Headings):** Heading `Poppins` (SemiBold) + Body `Inter` (or `Be Vietnam Pro` for Vietnamese body)
- **Editorial / Strategy Report:** Heading `Merriweather` + Body `Roboto` + Mono `JetBrains Mono`

## 4. Layouts & Content Density

Layouts are owned by each template rather than shared globally. Read `templates/<id>/GUIDE.md` (or run `npx tsx scripts/templates.ts inspect --template <id>`) after choosing your template:

- `clean-minimal` keeps content slides to 40–50 words, 10-word action titles, 30%+ whitespace, and strictly forbids consecutive identical `layout_type`.
- `neo-tactile` favors question-led titles (5–12 words), phrase-level bullets (2–6 words), bottom takeaway banners, and allows consecutive identical `layout_type` **only** for progressive-reveal diagrams sharing `reveal_group`.
