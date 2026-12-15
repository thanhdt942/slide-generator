# Design System & Layout Guide

Read this document in **Stage 1** before writing `plan.json`.

## 1. Role-Based Color Palette

Every deck uses **one unified palette** with 7 required semantic roles:

| Role (`palette.*`) | Usage Rule | Recommended Values |
|---|---|---|
| `ground` | Primary light background for **all content and divider slides** (`content`, `divider`) | `#F8FAFC` or `#FFFFFF` |
| `surface` | Card fill, elevated panels, and light table containers on `ground` | `#FFFFFF` or `#F1F5F9` |
| `dark_ground` | Dark background **reserved exclusively for Cover (`cover`) and Closing (`closing`) slides** | `#0F172A` or `#111827` |
| `primary` | Single primary brand accent (eyebrows, badges, accent bars, table headers) | `#2563EB` / `#0F766E` / `#4F46E5` |
| `accent` | Secondary highlight for KPIs, metrics, and key emphasis | `#0D9488` / `#F59E0B` / `#E11D48` |
| `text_primary` | Primary copy on light `ground` (contrast ratio >= 7:1) | `#0F172A` or `#1E293B` |
| `text_muted` | Supporting text, captions, and data source notes | `#475569` or `#64748B` |

### 15 Curated Palette Presets

All presets follow the 7-role semantic token contract above (`ground`, `surface`, `dark_ground`, `primary`, `accent`, `text_primary`, `text_muted`). Presets 4–15 are adapted from [zarazhangrui/frontend-slides](https://github.com/zarazhangrui/frontend-slides) & `beautiful-html-templates` (MIT License) for high-contrast, natively editable presentations.

#### Core Tech & Corporate

| Preset | `ground` | `surface` | `dark_ground` | `primary` | `accent` | `text_primary` | `text_muted` | Best For |
|---|---|---|---|---|---|---|---|---|
| **Modern Tech Blue** | `#F8FAFC` | `#FFFFFF` | `#0F172A` | `#2563EB` | `#0EA5E9` | `#0F172A` | `#475569` | Engineering reviews, technical architecture, SaaS decks |
| **Executive Teal Slate** | `#FFFFFF` | `#F1F5F9` | `#111827` | `#0F766E` | `#F59E0B` | `#111827` | `#4B5563` | Quarterly business reviews, financial updates, board decks |
| **Strategic Indigo** | `#F8FAFC` | `#FFFFFF` | `#0F172A` | `#4F46E5` | `#10B981` | `#0F172A` | `#475569` | Roadmaps, AI strategy narratives, operating models |

#### Institutional & Executive

| Preset | `ground` | `surface` | `dark_ground` | `primary` | `accent` | `text_primary` | `text_muted` | Best For |
|---|---|---|---|---|---|---|---|---|
| **Signal** | `#F0ECE3` | `#FFFFFF` | `#1C2644` | `#1C2644` | `#C8A870` | `#1A2030` | `#5A6270` | Policy briefs, investor updates, intelligence briefings |
| **Blue Professional** | `#FDFAE7` | `#FFFFFF` | `#111827` | `#1E2BFA` | `#059669` | `#111111` | `#525252` | Consulting pitches, modern client proposals, KPI decks |
| **Vellum** | `#F6F7FB` | `#FFFFFF` | `#1F2858` | `#2A3870` | `#3A7878` | `#1A2242` | `#4B5578` | Research synthesis, white papers, scholarly narratives |
| **Emerald Editorial** | `#F1E9D6` | `#FFFFFF` | `#0F1A5C` | `#0F1A5C` | `#25B377` | `#0F1A5C` | `#3A4593` | Magazine-cover business decks, annual reports, growth stories |

#### Editorial & Advisory

| Preset | `ground` | `surface` | `dark_ground` | `primary` | `accent` | `text_primary` | `text_muted` | Best For |
|---|---|---|---|---|---|---|---|---|
| **Editorial Forest** | `#EFE7D4` | `#FAF7F0` | `#243A21` | `#2E4A2A` | `#C46D85` | `#1A1A17` | `#4F544B` | Intentional quarterly reviews, ESG & sustainability reports |
| **Grove** | `#E8E4D6` | `#F7F5EE` | `#192B1B` | `#192B1B` | `#C8524A` | `#192B1B` | `#4B574C` | Leadership retreats, brand heritage, strategic narratives |
| **Mat** | `#EDE6D0` | `#F8F4EA` | `#232E26` | `#2E3D30` | `#C07030` | `#1E2820` | `#525C54` | Mid-century modern product design, operations playbooks |
| **Cartesian** | `#EDE8E0` | `#F7F4EF` | `#1A1A1A` | `#2D2A26` | `#8A8178` | `#1A1A1A` | `#5A5A5A` | Quiet advisory memos, architecture reviews, minimalist briefs |

#### Bold & High-Contrast Print

| Preset | `ground` | `surface` | `dark_ground` | `primary` | `accent` | `text_primary` | `text_muted` | Best For |
|---|---|---|---|---|---|---|---|---|
| **Broadside** | `#F0ECE5` | `#FFFFFF` | `#111111` | `#E85D26` | `#1A1A18` | `#111111` | `#505048` | Keynote manifestos, bold product launches, high-impact pitches |
| **Swiss Modern** | `#FFFFFF` | `#F4F4F5` | `#0A0A0A` | `#FF3300` | `#111111` | `#0A0A0A` | `#52525B` | Bauhaus design critiques, structured technical specs |
| **Paper & Ink** | `#FAF9F7` | `#FFFFFF` | `#1A1A1A` | `#C41E3A` | `#8C1D30` | `#1A1A1A` | `#57534E` | Literary essays, executive thought leadership, case studies |
| **Long Table** | `#FAF1E2` | `#FFFFFF` | `#2B1814` | `#B53D2A` | `#8E2D1F` | `#2B1814` | `#6E4B42` | Brand storytelling, community updates, warm editorial decks |

> On `cover` and `closing` slides using `dark_ground`, switch primary text to `#F8FAFC` and muted text to `#CBD5E1` or `#94A3B8`.

## 2. Curated Google Fonts (English & Multilingual Support)

Select from the verified Google Fonts below (maximum **2 primary font families** per deck, optionally paired with `JetBrains Mono` for metrics or code):

| Font | Category | Diacritic Support | Best For |
|---|---|---|---|
| `Inter` | Neo-Grotesque Sans | Latin + Vietnamese | English decks, data tables, UI copy, crisp minimalist body text |
| `Be Vietnam Pro` | Geometric Sans | Latin + Vietnamese | Vietnamese and bilingual (Vietnamese-English) headings and body text |
| `Montserrat` | Geometric Sans | Latin + Vietnamese | Bold, authoritative headings for executive and pitch decks |
| `Manrope` | Modern Sans | Latin + Vietnamese | Refined, contemporary product and design presentations |
| `Plus Jakarta Sans` | Humanist Sans | Latin + Vietnamese | Startup, SaaS, and product launch slide titles |
| `Roboto` | Grotesque Sans | Latin + Vietnamese | Dense technical reports and structured operational updates |
| `Merriweather` | Serif | Latin + Vietnamese | Pull quotes (`quote_callout`), editorial, and strategy narratives |
| `Poppins` | Geometric Sans | Latin (no Vietnamese) | Friendly, modern Latin/English display headings (avoid for Vietnamese body text) |
| `JetBrains Mono` | Monospace | Latin + Vietnamese | Code snippets, technical specs, and tabular metrics |

### Recommended Font Pairings

- **Minimalist / International (Default for English):** Heading `Inter` (Bold) + Body `Inter` (Regular) + Mono `JetBrains Mono`
- **Modern / Bilingual (Vietnamese-English):** Heading `Be Vietnam Pro` (Bold) + Body `Be Vietnam Pro` (Regular) or `Inter` + Mono `JetBrains Mono`
- **Executive / Pitch:** Heading `Montserrat` (SemiBold/Bold) + Body `Inter` (Regular) + Mono `JetBrains Mono`
- **Refined / Product:** Heading `Manrope` or `Plus Jakarta Sans` + Body `Inter` (or `Be Vietnam Pro` for Vietnamese) + Mono `JetBrains Mono`
- **Friendly Display (English Headings):** Heading `Poppins` (SemiBold) + Body `Inter` (or `Be Vietnam Pro` for Vietnamese body)
- **Editorial / Strategy Report:** Heading `Merriweather` + Body `Roboto` + Mono `JetBrains Mono`

## 3. 10 Standard Layouts (`layout_type`)

**Required rule:** Never repeat the same `layout_type` on two consecutive slides.

| `layout_type` | Role (`role`) | Structure & Purpose |
|---|---|---|
| `hero_cover` | `cover`, `closing` | `dark_ground` canvas, topic badge, `44–48px` title, subtitle, and presenter/date footer metadata. |
| `section_divider` | `divider` | Oversized section number, `primary` accent rule, clear section title, and at most one short lead-in line. |
| `split_image_text` | `content` | Two-column split (50/50 or 55/45): verified image or `data-rasterize="true"` SVG on one side, 3–4 key points on the other. |
| `three_card_grid` | `content` | Three equal `surface` cards in a row with subtle `#E2E8F0` borders; each holds a stat/label, short heading, and 1–2 lines of copy. |
| `two_col_comparison` | `content` | Two side-by-side comparison columns (Before/After, Option A/B, Pros/Cons) distinguished by top accent bars. |
| `big_stat_highlight` | `content` | 1–3 oversized KPI metrics (`48–64px` in `accent`/`primary`) paired with crisp labels and impact commentary. |
| `horizontal_timeline` | `content` | 3–5 chronological milestones connected by a horizontal `div` track, each with a date/phase badge and brief deliverable. |
| `data_bar_chart` | `content` | Horizontal or vertical bar chart built with styled Flexbox `<div>` bars so every bar compiles to an editable native shape. |
| `structured_table` | `content` | Semantic `<table>` (max 5 columns x 6 rows), `primary` header row with white text, alternating `#FFFFFF` / `#F8FAFC` body rows. |
| `quote_callout` | `content` | Highlighted quote block with a left accent rule (`border-left: 6px solid primary`), `Merriweather` `26–32px` text, and clear attribution. |

## 4. Content Density Rules

- Write every slide title as an **Action Title** (state the key takeaway), **10 words max**.
- Keep each `content` slide to **40–50 words max** (excluding axis labels or compact numeric table cells).
- Preserve at least **30% open whitespace** across the `1280x720px` canvas.
