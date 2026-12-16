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

### 18 Curated Palette Presets (Cross-Template)

Any preset ID can be used on **any** template via `design_system.palette_preset` or `--palette <id>`. All presets follow the 7-role core contract above; presets 4–15 are adapted from [zarazhangrui/frontend-slides](https://github.com/zarazhangrui/frontend-slides) & `beautiful-html-templates` (MIT License) for high-contrast, natively editable presentations.

#### Core Tech & Corporate (`clean-minimal`)

| Preset | `id` | `ground` | `surface` | `dark_ground` | `primary` | `accent` | `text_primary` | `text_muted` | Best For |
|---|---|---|---|---|---|---|---|---|---|
| **Modern Tech Blue** | `modern-tech-blue` | `#F8FAFC` | `#FFFFFF` | `#0F172A` | `#2563EB` | `#0EA5E9` | `#0F172A` | `#475569` | Engineering reviews, technical architecture, SaaS decks |
| **Executive Teal Slate** | `executive-teal-slate` | `#FFFFFF` | `#F1F5F9` | `#111827` | `#0F766E` | `#F59E0B` | `#111827` | `#4B5563` | Quarterly business reviews, financial updates, board decks |
| **Strategic Indigo** | `strategic-indigo` | `#F8FAFC` | `#FFFFFF` | `#0F172A` | `#4F46E5` | `#10B981` | `#0F172A` | `#475569` | Roadmaps, AI strategy narratives, operating models |

#### Institutional & Executive (`clean-minimal`)

| Preset | `id` | `ground` | `surface` | `dark_ground` | `primary` | `accent` | `text_primary` | `text_muted` | Best For |
|---|---|---|---|---|---|---|---|---|---|
| **Signal** | `signal` | `#F0ECE3` | `#FFFFFF` | `#1C2644` | `#1C2644` | `#C8A870` | `#1A2030` | `#5A6270` | Policy briefs, investor updates, intelligence briefings |
| **Blue Professional** | `blue-professional` | `#FDFAE7` | `#FFFFFF` | `#111827` | `#1E2BFA` | `#059669` | `#111111` | `#525252` | Consulting pitches, modern client proposals, KPI decks |
| **Vellum** | `vellum` | `#F6F7FB` | `#FFFFFF` | `#1F2858` | `#2A3870` | `#3A7878` | `#1A2242` | `#4B5578` | Research synthesis, white papers, scholarly narratives |
| **Emerald Editorial** | `emerald-editorial` | `#F1E9D6` | `#FFFFFF` | `#0F1A5C` | `#0F1A5C` | `#25B377` | `#0F1A5C` | `#3A4593` | Magazine-cover business decks, annual reports, growth stories |

#### Editorial & Advisory (`clean-minimal`)

| Preset | `id` | `ground` | `surface` | `dark_ground` | `primary` | `accent` | `text_primary` | `text_muted` | Best For |
|---|---|---|---|---|---|---|---|---|---|
| **Editorial Forest** | `editorial-forest` | `#EFE7D4` | `#FAF7F0` | `#243A21` | `#2E4A2A` | `#C46D85` | `#1A1A17` | `#4F544B` | Intentional quarterly reviews, ESG & sustainability reports |
| **Grove** | `grove` | `#E8E4D6` | `#F7F5EE` | `#192B1B` | `#192B1B` | `#C8524A` | `#192B1B` | `#4B574C` | Leadership retreats, brand heritage, strategic narratives |
| **Mat** | `mat` | `#EDE6D0` | `#F8F4EA` | `#232E26` | `#2E3D30` | `#C07030` | `#1E2820` | `#525C54` | Mid-century modern product design, operations playbooks |
| **Cartesian** | `cartesian` | `#EDE8E0` | `#F7F4EF` | `#1A1A1A` | `#2D2A26` | `#8A8178` | `#1A1A1A` | `#5A5A5A` | Quiet advisory memos, architecture reviews, minimalist briefs |

#### Bold & High-Contrast Print (`clean-minimal`)

| Preset | `id` | `ground` | `surface` | `dark_ground` | `primary` | `accent` | `text_primary` | `text_muted` | Best For |
|---|---|---|---|---|---|---|---|---|---|
| **Broadside** | `broadside` | `#F0ECE5` | `#FFFFFF` | `#111111` | `#E85D26` | `#1A1A18` | `#111111` | `#505048` | Keynote manifestos, bold product launches, high-impact pitches |
| **Swiss Modern** | `swiss-modern` | `#FFFFFF` | `#F4F4F5` | `#0A0A0A` | `#FF3300` | `#111111` | `#0A0A0A` | `#52525B` | Bauhaus design critiques, structured technical specs |
| **Paper & Ink** | `paper-and-ink` | `#FAF9F7` | `#FFFFFF` | `#1A1A1A` | `#C41E3A` | `#8C1D30` | `#1A1A1A` | `#57534E` | Literary essays, executive thought leadership, case studies |
| **Long Table** | `long-table` | `#FAF1E2` | `#FFFFFF` | `#2B1814` | `#B53D2A` | `#8E2D1F` | `#2B1814` | `#6E4B42` | Brand storytelling, community updates, warm editorial decks |

#### Tactile Seminar (`neo-tactile`)

| Preset | `id` | `ground` | `surface` | `dark_ground` | `primary` | `accent` | `text_primary` | `text_muted` | Best For |
|---|---|---|---|---|---|---|---|---|---|
| **Indigo & Vivid Orange** | `indigo-orange` | `#FAF9FC` | `#FFFFFF` | `#1B144B` | `#383070` | `#EE7621` | `#1B144B` | `#554F73` | Engineering seminars, architecture deep dives, workshops |
| **Deep Forest & Warm Amber** | `forest-amber` | `#F9FBF9` | `#FFFFFF` | `#102D22` | `#1F513E` | `#E59017` | `#102D22` | `#4B6358` | Grounded technical briefings, sustainability & platform talks |
| **Ink Charcoal & Signal Coral** | `charcoal-coral` | `#FAFAFA` | `#FFFFFF` | `#18181B` | `#3F3F46` | `#F04E45` | `#18181B` | `#52525B` | Sharp security reviews, monochrome + coral product talks |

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
