# Design System, Templates & Typography Guide

Read this document in **Stage 1** before writing `plan.json`.

## 1. Templates vs. Color Palettes

`slide-generator` separates **structural template** from **color palette** so you can change a deck's entire visual and layout grammar independently of its colors:

- **Template (`design_system.template`):** Lives in built-in `templates/<id>/` or a local template store (`~/.slide-generator/templates/<id>/`, `<cwd>/.slide-generator/templates/<id>/`, or `SLIDE_GENERATOR_TEMPLATES_DIR`) with `template.json`, `style.css`, `GUIDE.md`, and optional `assets/`. Controls canvas pattern (`solid`, `dot_grid`, `ruled_grid`), card style, border/radius/shadow geometry, header/footer chrome, which slide roles use `dark_ground`, density caps, and the available `layout_type` catalog.
- **Palette (`design_system.palette_preset` + `design_system.palette`):** Controls semantic colors only. Any 7-role palette can drive any template; omitted extended roles are derived automatically via sRGB mixing when `scripts/templates.ts css` runs.

### Shipped Templates

| Template (`id`) | Best For | Structural Character | Dark Roles | Layouts | Guide |
|---|---|---|---|---|---|
| `clean-minimal` *(default)* | Executive updates, corporate reports, concise pitches | Solid canvas, flat `1px` hairline cards, inline uppercase eyebrow, no footer, action-statement titles | `cover`, `closing` | 10 | `templates/clean-minimal/GUIDE.md` |
| `field-notes` | User research readouts, interview guides, discovery playbooks, editorial workshops | Card-free warm paper, open-bottom hairline rules, `0px` corners, inline `<mark>` highlighter, `-3deg` tilted tape labels, full-bleed B&W photos, bare titles, zero footer | `interstitial` | 13 | `templates/field-notes/GUIDE.md` |
| `mission-brief` | Go-to-market plans, product launches, operational rollouts, readiness reviews | Photo-free flat borderless `0px` tonal blocks, full-width dark top rail, hairline metadata footer, rectangular signal bars, radial-gauge SVGs, borderless zebra tables | `cover`, `closing` (+ optional dark divider) | 13 | `templates/mission-brief/GUIDE.md` |
| `neo-tactile` | Technical seminars, workshops, architecture & research decks | `24px` dot-grid canvas, `2.5px` ink borders, `6px` hard offset shadows, alternating fill/shadow rhythm, pill eyebrows, segmented progress strip, takeaway banners, question-led titles | `cover`, `divider`, `interstitial`, `closing` (+ `dark_takeaways_grid`) | 27 | `templates/neo-tactile/GUIDE.md` |
| `pastel-pop` | Sales growth strategies, retail & brand playbooks, team kickoffs | Warm cream canvas + rotating full-bleed pastel washes, sharp `1.5px`-framed cream boxes, borderless rounded pastel cards, thick `4px` pastel-ringed capsule pills, underlined uppercase kickers, pill progress meters | `interstitial` (+ optional dark divider) | 13 | `templates/pastel-pop/GUIDE.md` |

Inspect all available templates — both built-in and local custom templates under `~/.slide-generator/templates/`, `<cwd>/.slide-generator/templates/`, or `SLIDE_GENERATOR_TEMPLATES_DIR` — with:

```bash
npx tsx scripts/templates.ts list
```

Read the `guide_path` returned by `npx tsx scripts/templates.ts inspect --template <id>` rather than assuming `templates/<id>/GUIDE.md`. If a local template sets `meta.locked_palette: true`, preserve its default palette unless the user explicitly asks to recolor. See `references/local-templates.md` to create or validate a local custom template.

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

Templates such as `neo-tactile` also accept optional extended roles (`ink`, `dark_surface`, `dark_text`, `dark_muted`, `tint_primary`, `tint_accent`, `tint_accent_strong`, `grid_dot`, `border_subtle`, `semantic_ok`, `semantic_ok_bg`, `semantic_warn`, `semantic_warn_bg`, `semantic_danger`, `semantic_danger_bg`). When omitted, `resolvePalette()` derives them deterministically from the 7 core roles, along with WCAG 2.1 contrast tokens `--sg-on-accent` (highest-contrast `ink` vs. `dark_text` on `accent`), `--sg-accent-on-dark` (`accent`, `primary`, or `dark_text` meeting `>= 4.5:1` on `dark_ground`), and `--sg-accent-on-light` (`accent` or `primary` visible on `ground` at `>= 2.0:1` and distinct from `ink` at `>= 1.5:1`, falling back to visible `accent`/`primary` or `ink` rather than `dark_text`).

### 9 Curated Palette Presets (Cross-Template)

Any preset ID can be used on **any** template via `design_system.palette_preset` or `--palette <id>`. All presets follow the 7-role core contract above; `Cartesian`, `Broadside`, and `Swiss Modern` are adapted from [zarazhangrui/frontend-slides](https://github.com/zarazhangrui/frontend-slides) & `beautiful-html-templates` (MIT License) for high-contrast, natively editable presentations.

#### Core Tech & Corporate (`clean-minimal`)

| Preset | `id` | `ground` | `surface` | `dark_ground` | `primary` | `accent` | `text_primary` | `text_muted` | Best For |
|---|---|---|---|---|---|---|---|---|---|
| **Modern Tech Blue** | `modern-tech-blue` | `#F8FAFC` | `#FFFFFF` | `#0F172A` | `#2563EB` | `#0EA5E9` | `#0F172A` | `#475569` | Engineering reviews, technical architecture, SaaS decks |
| **Strategic Indigo** | `strategic-indigo` | `#F8FAFC` | `#FFFFFF` | `#0F172A` | `#4F46E5` | `#10B981` | `#0F172A` | `#475569` | Roadmaps, AI strategy narratives, operating models |

#### Editorial & High-Contrast Print (`clean-minimal`)

| Preset | `id` | `ground` | `surface` | `dark_ground` | `primary` | `accent` | `text_primary` | `text_muted` | Best For |
|---|---|---|---|---|---|---|---|---|---|
| **Cartesian** | `cartesian` | `#EDE8E0` | `#F7F4EF` | `#1A1A1A` | `#2D2A26` | `#8A8178` | `#1A1A1A` | `#5A5A5A` | Quiet advisory memos, architecture reviews, minimalist briefs |
| **Broadside** | `broadside` | `#F0ECE5` | `#FFFFFF` | `#111111` | `#E85D26` | `#1A1A18` | `#111111` | `#505048` | Keynote manifestos, bold product launches, high-impact pitches |
| **Swiss Modern** | `swiss-modern` | `#FFFFFF` | `#F4F4F5` | `#0A0A0A` | `#FF3300` | `#111111` | `#0A0A0A` | `#52525B` | Bauhaus design critiques, structured technical specs |

#### Editorial Fieldbook (`field-notes`)

| Preset | `id` | `ground` | `surface` | `dark_ground` | `primary` | `accent` | `text_primary` | `text_muted` | Best For |
|---|---|---|---|---|---|---|---|---|---|
| **Paper & Acid Lime** | `acid-lime` | `#F5F4EE` | `#FFFFFF` | `#1A1E19` | `#2D332B` | `#D8FF3E` | `#141714` | `#52564F` | UX research readouts, field guides, discovery playbooks, editorial talks (neon `accent` is designed as a background highlighter fill or on-dark ink, not light-ground text) |

#### Technical Operational Brief (`mission-brief`)

| Preset | `id` | `ground` | `surface` | `dark_ground` | `primary` | `accent` | `text_primary` | `text_muted` | Best For |
|---|---|---|---|---|---|---|---|---|---|
| **Midnight & Signal Orange** | `midnight-signal` | `#F4F6FA` | `#FFFFFF` | `#0E1626` | `#1E3A63` | `#E84B1C` | `#0E1626` | `#4A586E` | GTM plans, product launches, quarterly rollouts, operational readiness briefs (`accent` meets WCAG AA on `dark_ground` and large text/UI graphics on `ground`) |

#### Tactile Seminar (`neo-tactile`)

| Preset | `id` | `ground` | `surface` | `dark_ground` | `primary` | `accent` | `text_primary` | `text_muted` | Best For |
|---|---|---|---|---|---|---|---|---|---|
| **Indigo & Vivid Orange** | `indigo-orange` | `#FAF9FC` | `#FFFFFF` | `#1B144B` | `#383070` | `#EE7621` | `#1B144B` | `#554F73` | Engineering seminars, architecture deep dives, workshops |

#### Pastel Color-Blocked Playbook (`pastel-pop`)

| Preset | `id` | `ground` | `surface` | `dark_ground` | `primary` | `accent` | `text_primary` | `text_muted` | Best For |
|---|---|---|---|---|---|---|---|---|---|
| **Warm Cream & Pastel Pop** | `pastel-confetti` | `#FFFAF1` | `#FFFFFF` | `#3C201F` | `#266DA8` | `#75BBEE` | `#3C201F` | `#6B4E4B` | Growth strategies, brand/retail playbooks, team kickoffs (maps blush `#F5C7E2`, lime `#C7D157`, ice `#C6EFFD`, lavender `#ECBEFC`, peach `#FFB07A`, and sky `#75BBEE` onto existing semantic wash tokens) |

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

## 4. Layouts, Content Density & Stage-Ready Visual Restraint

Layouts are owned by each template rather than shared globally. Run `npx tsx scripts/templates.ts inspect --template <id>` and read its resolved `guide_path` after choosing your template:

- `clean-minimal` keeps content slides to 35–45 words, 8–10 word action titles, 40%+ whitespace, and strictly forbids consecutive identical `layout_type`.
- `field-notes` keeps content slides to 20–40 words, 2–7 word bare editorial headlines, 45%+ whitespace, zero bullet dots, and strictly forbids consecutive identical `layout_type`.
- `mission-brief` keeps content slides to 35–45 words, 6–9 word operational action titles, 40%+ whitespace, zero bullet dots or status pills, and strictly forbids consecutive identical `layout_type`.
- `neo-tactile` favors crisp titles (5–10 words), 2–4 word diagram node labels, selective takeaway banners (only when adding a distinct punchline), 40%–55% open dot-grid whitespace, and allows consecutive identical `layout_type` **only** for progressive-reveal diagrams sharing `reveal_group`.
- `pastel-pop` pairs concise editorial headlines (<= 8 words), 30–45 content words, 40%+ whitespace, rotating full-bleed pastel washes (never repeating the same wash back-to-back), and strictly forbids consecutive identical `layout_type`.
- **Default slide numbers across all templates:** Every built-in template renders a crisp, palette-aware slide counter (e.g. `2 / N`) on all non-cover slides by default (`design_system.chrome.show_slide_number`, default `true`), omitted on the opening `cover` slide. Disable only when the user explicitly requests unnumbered slides (`show_slide_number: false`).

### Stage-Ready Visual Restraint (Anti-Slideument Rules)

Slides for live talks are **visual anchors**, not read-ahead memos. Passing technical `overflow: false` is necessary but not sufficient — avoid edge-to-edge "wall-of-boxes" crowding by enforcing these six rules across every template:

1. **3–5 second glance test:** An audience member should grasp the slide's visual structure and core point in 3–5 seconds, then listen to the speaker. Move explanations, examples, and edge cases into `speaker_notes`.
2. **One focal point per slide:** Never stack three competing regions on one slide (for example: multi-node diagram + multi-card prose sidebar + bottom summary banner). Pair a diagram or benchmark chart with at most **one** focused hero metric or single dark summary column; pair a strong editorial image with at most 2–3 ultra-short contrast lines.
3. **Zero triple repetition:** If the slide title already states the conclusion, do not repeat it inside body cards and again in a bottom takeaway banner. Reserve bottom takeaway banners for ~20–30% of slides (major pivots or chapter closers) where they deliver a distinct punchline.
4. **2–4 word diagram nodes:** Keep flowchart, architecture, and decision-tree nodes strictly to scannable labels (e.g. `Tokenization`, `Kernel launch`, `GIL lock`). Do not embed 1–2 line prose descriptions inside diagram boxes or wrap every horizontal lane in wall-to-wall dashed fences unless trust/isolation boundaries are the explicit subject.
5. **Selective elevation & generous whitespace (40%–55%):** Do not put thick borders and offset shadows around every text item on the canvas. Apply heavy framing selectively to the 1–2 hero focal elements per slide; let supporting questions, lane labels, and muted contrasts float directly on the open canvas.
6. **Breathing cadence:** Break every 3–4 technical/data slides with a sparse breather slide (section divider, oversized single metric, short centered statement, or large metaphor visual with >55% whitespace) to prevent visual fatigue.
