# Slide Generator

<p align="center">
  <img src="assets/logo.svg" alt="Slide Generator Logo" width="140" height="140" />
</p>

<p align="center">
  <strong>Design in HTML/CSS. Verify in Playwright. Ship Editable Slides.</strong><br>
  <em>An Agent Skill that turns ideas and documents into visually verified 16:9 HTML/CSS decks and compiles every element into natively editable PowerPoint (<code>.pptx</code>) or Google Slides.</em>
</p>

<p align="center">
  <a href="https://thanhdt942.github.io/slide-generator/"><img src="https://img.shields.io/badge/Landing%20Page-Live%20Demo-4F46E5.svg" alt="Landing Page"></a>
  <a href="SKILL.md"><img src="https://img.shields.io/badge/Agent%20Skill-Progressive%20Disclosure-blue.svg" alt="Agent Skill"></a>
  <a href="scripts/__tests__/pipeline.test.ts"><img src="https://img.shields.io/badge/Tests-27%2F27%20PASS-brightgreen.svg" alt="Tests"></a>
  <a href="tsconfig.json"><img src="https://img.shields.io/badge/TypeScript-Strict%20ESM-3178C6.svg" alt="TypeScript"></a>
  <a href="scripts/qa-screenshot.ts"><img src="https://img.shields.io/badge/Playwright-Visual%20QA-2EAD33.svg" alt="Playwright Visual QA"></a>
  <a href="scripts/compile-pptx.ts"><img src="https://img.shields.io/badge/Export-PPTX%20%26%20Google%20Slides-F59E0B.svg" alt="PPTX and Google Slides"></a>
</p>

---

## Philosophy

Most AI slide generators either emit brittle raw XML or flatten slides into uneditable images. **Slide Generator** uses the browser as a deterministic layout engine and compiles verified DOM geometry into native presentation primitives:

- **HTML/CSS First, Editable Native Output:** Authors each slide on a strict `1280×720px` (16:9) web canvas with role-based palettes and curated Google Fonts (English and multilingual support), then extracts exact paint-order DOM geometry into a Zod-validated `LayoutIR` compiled into editable shapes, text boxes, tables, native vector lines/arrows, and images.
- **Automated Visual QA Loop:** Renders every slide at 2× Retina resolution in headless Chromium via Playwright, detects vertical and horizontal DOM overflow (`qa_report.json`), and lets the agent repair clipping before export.
- **Progressive Disclosure & MCP-Ready Core:** Keeps `SKILL.md` concise while loading `references/` and Draft 2020-12 `schemas/` on demand. Every CLI script under `scripts/` exports pure, side-effect-free async functions ready to wrap as MCP tools.

```text
plan.json ──► fetch-assets ──► deck.html (1280×720) ──► qa-screenshot (Playwright 2x)
                                                               │
  .pptx / Google Slides ◄── compile-pptx / compile-gslides ◄── extract-dom (LayoutIR)
```

---

## Quick Start & Installation

### Prerequisites

- **Node.js** `>= 20`
- **Chromium** (installed automatically via Playwright below)

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/thanhdt942/slide-generator.git
cd slide-generator
npm install
npx playwright install chromium
```

### 2. Install as a Workspace Agent Skill

Copy the runtime skill bundle (`SKILL.md`, `references/`, `schemas/`, `templates/`, `scripts/`) into `.agents/skills/slide-generator` (or a custom directory) and install bundled fonts from `assets/fonts/` into the user's system font directory:

```bash
npm run install:skill
```

Custom target directory (add `--no-fonts` to skip system font installation):

```bash
npx tsx scripts/install-skill.ts --target /path/to/workspace/.agents/skills/slide-generator
```

### 3. Optional API Configuration

PowerPoint (`.pptx`) export works **100% offline**. To enable Unsplash image fetching (Stage 2) or Google Slides export (Stage 6B), copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

| Variable | Required For | Notes |
|---|---|---|
| `UNSPLASH_ACCESS_KEY` | Stage 2 (`fetch-assets.ts`) | Optional; degrades cleanly (`status: "failed"`) when unset |
| `GOOGLE_CREDENTIALS_PATH` | Stage 6B (`compile-gslides.ts`) | Path to Google Service Account or OAuth2 credentials JSON |
| `SLIDE_GENERATOR_TEMPLATES_DIR` | Stage 1 & 3 (`templates.ts`) | Optional custom directory (or path list) for private local templates (e.g. a cloud-synced folder) |

---

## 6-Stage Pipeline & CLI Scripts

Follow the workflow in [SKILL.md](SKILL.md), or invoke individual pipeline scripts directly:

| Stage | Script / NPM Command | Input | Output | Purpose |
|---|---|---|---|---|
| **1. Plan** | Agent + `npm run templates` (`scripts/templates.ts`) | Prompt / source doc | `plan.json` | Pick template + palette + fonts, validate layouts |
| **2. Assets** | `npm run fetch-assets` (`scripts/fetch-assets.ts`) | `plan.json` | `assets.json` | Parallel Unsplash lookup with HTTP 200 verification |
| **3. Author** | Agent + [html-css-rules.md](references/html-css-rules.md) | `plan.json`, `assets.json` | `deck.html` | Single-file `1280×720px` HTML/CSS presentation |
| **4. Visual QA** | `npm run qa` (`scripts/qa-screenshot.ts`) | `deck.html` | `qa/*.png`, `qa_report.json` | 2× Retina screenshots + DOM overflow detection |
| **5. Extract IR** | `npm run extract` (`scripts/extract-dom.ts`) | `deck.html` | `layout_ir.json`, `raster/*.png` | Paint-order DOM extraction, native SVG line/arrow decomposition & complex `<svg>` raster capture |
| **6A. PPTX** | `npm run compile:pptx` (`scripts/compile-pptx.ts`) | `layout_ir.json` | `*.pptx` | Offline editable `LAYOUT_WIDE` PowerPoint compilation |
| **6B. Slides** | `npm run compile:gslides` (`scripts/compile-gslides.ts`) | `layout_ir.json` | Google Slides URL | EMU-scaled batch API (<=300 req/batch) + temp Drive cleanup |

### Run the Sample Pipeline

Test Stages 4 -> 6A end-to-end using the bundled 3-slide fixture:

```bash
npx tsx scripts/qa-screenshot.ts --html fixtures/sample_deck.html --out workspace/smoke/qa
npx tsx scripts/extract-dom.ts --html fixtures/sample_deck.html --out workspace/smoke/layout_ir.json --raster-dir workspace/smoke/raster
npx tsx scripts/compile-pptx.ts --ir workspace/smoke/layout_ir.json --out workspace/smoke/sample.pptx
```

---

## Design System, Templates & Schemas

- **Pluggable Built-In & Local Templates (Layout + Visual Grammar):** Structural templates live in `templates/<id>/` (`template.json`, `style.css`, `GUIDE.md`) and vary independently from color palettes. Shipped templates: `clean-minimal` (flat hairline corporate style, 10 layouts), `field-notes` (card-free warm-paper editorial handbook with open-bottom hairline rules, `0px` inline `<mark>` highlighter, tilted `-3deg` tape tags, single dark interstitial slide, and full-bleed monochrome photos, 13 layouts), `mission-brief` (photo-free Swiss-technical operational brief with flat borderless `0px` tonal blocks, full-width dark top rail, hairline metadata footer, rectangular signal bars, radial-gauge SVGs, and borderless zebra tables, 13 layouts), `neo-tactile` (dot-grid canvas, crisp borders, hard offset shadows, pill chrome, segmented progress pills, takeaway banners, 27 layouts), and `pastel-pop` (warm cream and rotating full-bleed pastel washes, deep espresso ink, sharp `1.5px`-framed cream boxes, borderless rounded pastel cards, thick `4px` pastel-ringed capsule pills, underlined uppercase kickers, and rounded pill meters, 13 layouts). Users can also store private reusable templates locally outside the skill directory (`~/.slide-generator/templates/`, `<cwd>/.slide-generator/templates/`, or `SLIDE_GENERATOR_TEMPLATES_DIR`) — upgrade-safe across `npm run install:skill` reinstalls, with optional `assets/` logos/fonts, extensible `snake_case` visual grammar tags, and CLI tooling (`templates.ts paths|init|check|extract-pptx`). See [references/local-templates.md](references/local-templates.md), [templates/README.md](templates/README.md), or [browse the Template Gallery below](#templates).
- **Role-Based Palettes:** 7 core tokens (`ground`, `surface`, `dark_ground`, `primary`, `accent`, `text_primary`, `text_muted`) — required when `palette_preset` is omitted, or optionally overridden partially when paired with a preset — plus optional extended tint/ink/semantic tokens derived automatically via `mixHex()` and WCAG 2.1 contrast tokens (`--sg-on-accent`, `--sg-accent-on-dark`, `--sg-accent-on-light`). Includes **9 curated cross-template presets** (5 across corporate, editorial, and high-contrast print styles, 1 editorial fieldbook preset, 1 technical operational preset, 1 tactile seminar preset, and 1 pastel color-blocked playbook preset). See [references/design-system.md](references/design-system.md).
- **Curated Multilingual Typography:** 9 Google Fonts (`Inter`, `Be Vietnam Pro`, `Montserrat`, `Manrope`, `Plus Jakarta Sans`, `Roboto`, `Merriweather`, `Poppins`, `JetBrains Mono`) with English defaults and Vietnamese diacritic support (8 of 9 fonts; `Poppins` is Latin-only).
- **Strict Contracts:** Authoritative runtime Zod validators in [scripts/lib/schemas.ts](scripts/lib/schemas.ts) paired with Draft 2020-12 JSON Schemas in `schemas/` (`template`, `plan`, `assets`, `qa-report`, `layout-ir`). See [references/schemas.md](references/schemas.md).

---

## Templates

Slide Generator ships **5 structural templates** ([neo-tactile](templates/neo-tactile/GUIDE.md), [field-notes](templates/field-notes/GUIDE.md), [mission-brief](templates/mission-brief/GUIDE.md), [pastel-pop](templates/pastel-pop/GUIDE.md), and [clean-minimal](templates/clean-minimal/GUIDE.md)) and **9 curated cross-template palette presets** defined in [references/design-system.md](references/design-system.md). Any palette preset can be paired with any template via `--palette <id>` or `design_system.palette_preset`.

### [Neo-Tactile Blueprint — Indigo & Vivid Orange (Default)](templates/neo-tactile/GUIDE.md)

<p>
  <img src="assets/examples/observability-microservices-1.png" width="32.5%" alt="Neo-Tactile Blueprint — dark cover" />
  <img src="assets/examples/observability-microservices-2.png" width="32.5%" alt="Neo-Tactile Blueprint — five-column agenda" />
  <img src="assets/examples/observability-microservices-3.png" width="32.5%" alt="Neo-Tactile Blueprint — dashed-boundary architecture diagram" />
</p>
<p>
  <img src="assets/examples/observability-microservices-4.png" width="32.5%" alt="Neo-Tactile Blueprint — benchmark bar chart and KPIs" />
  <img src="assets/examples/observability-microservices-5.png" width="32.5%" alt="Neo-Tactile Blueprint — status matrix and progress sidebar" />
  <img src="assets/examples/observability-microservices-6.png" width="32.5%" alt="Neo-Tactile Blueprint — dark 2x2 key takeaways" />
</p>

> `template: "neo-tactile"` · `palette_preset: "indigo-orange"` (default) · **27 layouts, 25 components**. Soft neo-brutalist seminar style featuring a `24px` dot-grid canvas (`#FAF9FC`), deep indigo ink/dark anchor slides (`#1B144B`), `2.5px` crisp borders, alternating `6px` hard offset shadows, vivid orange highlights (`#EE7621`), pill eyebrows, segmented progress pills, and bottom takeaway banners (shown above with `Be Vietnam Pro` + `JetBrains Mono` from the [Observability for Microservices](#example-decks) deck; see also [fixtures/neo_tactile_showcase.html](fixtures/neo_tactile_showcase.html)).

---

### [Editorial Field Notes — Paper & Acid Lime (Default)](templates/field-notes/GUIDE.md)

<p>
  <img src="assets/templates/field-notes-1.png" width="32.5%" alt="Editorial Field Notes — full-bleed monochrome photo cover" />
  <img src="assets/templates/field-notes-2.png" width="32.5%" alt="Editorial Field Notes — asymmetric agenda with tilted tape tag" />
  <img src="assets/templates/field-notes-3.png" width="32.5%" alt="Editorial Field Notes — left full-bleed photo split" />
</p>
<p>
  <img src="assets/templates/field-notes-4.png" width="32.5%" alt="Editorial Field Notes — unboxed two-column contrast" />
  <img src="assets/templates/field-notes-5.png" width="32.5%" alt="Editorial Field Notes — single matte-charcoal interstitial statement" />
  <img src="assets/templates/field-notes-6.png" width="32.5%" alt="Editorial Field Notes — top-banner photo closing with stamp CTA" />
</p>

> `template: "field-notes"` · `palette_preset: "acid-lime"` (default) · **13 layouts, 15 components**. Card-free editorial handbook style pairing warm matte paper (`#F5F4EE`), bare `Inter` headlines, razor-sharp `0px` inline `<mark>` highlighter blocks (`#D8FF3E`), natively rotated `-3deg` `Be Vietnam Pro` Black tape labels, open-bottom hairline rules, a single matte olive-charcoal pause slide (`#1A1E19`), and full-bleed monochrome photography (see [fixtures/field_notes_showcase.html](fixtures/field_notes_showcase.html)). Built for user research readouts, interview guides, discovery playbooks, and workshops.

---

### [Mission Brief — Midnight & Signal Orange (Default)](templates/mission-brief/GUIDE.md)

<p>
  <img src="assets/templates/mission-brief-1.png" width="32.5%" alt="Mission Brief — dark orbital dial cover" />
  <img src="assets/templates/mission-brief-2.png" width="32.5%" alt="Mission Brief — dark anchor block and stacked KPIs" />
  <img src="assets/templates/mission-brief-3.png" width="32.5%" alt="Mission Brief — 2x2 tonal positioning matrix" />
</p>
<p>
  <img src="assets/templates/mission-brief-4.png" width="32.5%" alt="Mission Brief — progressive quarter-dial timeline" />
  <img src="assets/templates/mission-brief-5.png" width="32.5%" alt="Mission Brief — grouped vertical bar chart and KPI spotlight" />
  <img src="assets/templates/mission-brief-6.png" width="32.5%" alt="Mission Brief — dark HOLD/GO decision gate closing" />
</p>

> `template: "mission-brief"` · `palette_preset: "midnight-signal"` (default) · **13 layouts, 15 components**. Photo-free Swiss-technical operational brief pairing a cool off-white canvas (`#F4F6FA`), midnight-navy bookends and top rail (`#0E1626`), flat borderless `0px` ice-blue tonal blocks (`#DFE8F6`), surgical signal-orange accents (`#E84B1C`), borderless native zebra tables with custom column widths, flush-paired vertical bar charts, hairline metadata footers, and token-colored radial-gauge SVG instrumentation with `Be Vietnam Pro` (see [fixtures/mission_brief_showcase.html](fixtures/mission_brief_showcase.html)). Built for go-to-market plans, product launches, quarterly rollouts, and readiness reviews.

---

### [Pastel Pop Studio — Warm Cream & Pastel Pop (Default)](templates/pastel-pop/GUIDE.md)

<p>
  <img src="assets/templates/pastel-pop-1.png" width="32.5%" alt="Pastel Pop Studio — warm cream corner-collage cover" />
  <img src="assets/templates/pastel-pop-2.png" width="32.5%" alt="Pastel Pop Studio — staggered pastel-ringed pill cloud agenda" />
  <img src="assets/templates/pastel-pop-3.png" width="32.5%" alt="Pastel Pop Studio — snapshot pill meters and horizontal bar chart" />
</p>
<p>
  <img src="assets/templates/pastel-pop-4.png" width="32.5%" alt="Pastel Pop Studio — three borderless rounded pastel pillar cards" />
  <img src="assets/templates/pastel-pop-5.png" width="32.5%" alt="Pastel Pop Studio — blush pastel wash divided cream strategy box" />
  <img src="assets/templates/pastel-pop-6.png" width="32.5%" alt="Pastel Pop Studio — sky-blue wash framed semantic risk table" />
</p>

> `template: "pastel-pop"` · `palette_preset: "pastel-confetti"` (default) · **13 layouts, 15 components**. Warm cream (`#FFFAF1`) and deep espresso ink (`#3C201F`) paired with rotating full-bleed pastel washes (blush `#F5C7E2`, olive lime `#C7D157`, ice cyan `#C6EFFD`, sky blue `#75BBEE`, soft lavender `#ECBEFC`, warm peach `#FFB07A`), sharp `1.5px`-framed cream panels, borderless `16px`-rounded pastel cards, thick `4px` pastel-ringed capsule pills, underlined uppercase kickers, rounded pill meters, and bordered native tables with `Be Vietnam Pro` (see [fixtures/pastel_pop_showcase.html](fixtures/pastel_pop_showcase.html)). Built for sales growth strategies, retail and brand playbooks, and energetic team kickoffs.

---

### Clean Minimal Palette Gallery (5 Presets)

Below are visual previews for the 5 `clean-minimal` (`10 layouts`) palette presets — 2 core tech/corporate presets plus 3 high-contrast palettes (`Cartesian`, `Broadside`, `Swiss Modern`) adapted from [zarazhangrui/frontend-slides](https://github.com/zarazhangrui/frontend-slides) & `beautiful-html-templates` (MIT License). Click any preset name to inspect its HTML source.

### [Modern Tech Blue](templates/modern-tech-blue.html)

<p>
  <img src="assets/templates/modern-tech-blue-1.png" width="32.5%" alt="Modern Tech Blue — slide 1" />
  <img src="assets/templates/modern-tech-blue-2.png" width="32.5%" alt="Modern Tech Blue — slide 2" />
  <img src="assets/templates/modern-tech-blue-3.png" width="32.5%" alt="Modern Tech Blue — slide 3" />
</p>

> Cool Slate canvas (`#F8FAFC`) and deep navy covers (`#0F172A`) paired with Electric Blue (`#2563EB`), Sky (`#0EA5E9`), and `Inter` + `JetBrains Mono`. Built for engineering reviews, technical architecture, and SaaS product decks.

### [Strategic Indigo](templates/strategic-indigo.html)

<p>
  <img src="assets/templates/strategic-indigo-1.png" width="32.5%" alt="Strategic Indigo — slide 1" />
  <img src="assets/templates/strategic-indigo-2.png" width="32.5%" alt="Strategic Indigo — slide 2" />
  <img src="assets/templates/strategic-indigo-3.png" width="32.5%" alt="Strategic Indigo — slide 3" />
</p>

> Clean off-white surfaces (`#F8FAFC`) and midnight covers (`#0F172A`) blending Indigo (`#4F46E5`), Emerald milestones (`#10B981`), `Manrope` headlines, and `Merriweather` pull quotes. Built for roadmaps, strategy narratives, and operating-model decks.

### [Cartesian](templates/cartesian.html)

<p>
  <img src="assets/templates/cartesian-1.png" width="32.5%" alt="Cartesian — slide 1" />
  <img src="assets/templates/cartesian-2.png" width="32.5%" alt="Cartesian — slide 2" />
  <img src="assets/templates/cartesian-3.png" width="32.5%" alt="Cartesian — slide 3" />
</p>

> Quiet warm stone (`#EDE8E0`), charcoal ink (`#1A1A1A`), and muted taupe (`#8A8178`) with classical serif headlines. Built for calm advisory memos and architecture monographs.

### [Broadside](templates/broadside.html)

<p>
  <img src="assets/templates/broadside-1.png" width="32.5%" alt="Broadside — slide 1" />
  <img src="assets/templates/broadside-2.png" width="32.5%" alt="Broadside — slide 2" />
  <img src="assets/templates/broadside-3.png" width="32.5%" alt="Broadside — slide 3" />
</p>

> Ink-black covers (`#111111`) and warm newsprint (`#F0ECE5`) energized by a bold fire-orange accent (`#E85D26`). Built for product launch keynotes and high-impact manifestos.

### [Swiss Modern](templates/swiss-modern.html)

<p>
  <img src="assets/templates/swiss-modern-1.png" width="32.5%" alt="Swiss Modern — slide 1" />
  <img src="assets/templates/swiss-modern-2.png" width="32.5%" alt="Swiss Modern — slide 2" />
  <img src="assets/templates/swiss-modern-3.png" width="32.5%" alt="Swiss Modern — slide 3" />
</p>

> Bauhaus precision in pure white (`#FFFFFF`), stark black (`#0A0A0A`), and vermilion red (`#FF3300`). Built for technical specifications, SLA reviews, and structured design critiques.

---

## Example Decks

End-to-end presentations generated with the 6-stage `slide-generator` workflow and committed with their source HTML, plan, and compiled `.pptx` outputs.

### [Observability for Microservices](workspace/observability-microservices/deck.html)

<p>
  <img src="assets/examples/observability-microservices-1.png" width="32.5%" alt="Observability for Microservices — dark cover (slide 1)" />
  <img src="assets/examples/observability-microservices-2.png" width="32.5%" alt="Observability for Microservices — five-column agenda (slide 2)" />
  <img src="assets/examples/observability-microservices-3.png" width="32.5%" alt="Observability for Microservices — OpenTelemetry dashed-boundary diagram (slide 12)" />
</p>
<p>
  <img src="assets/examples/observability-microservices-4.png" width="32.5%" alt="Observability for Microservices — sampling benchmark bar chart (slide 15)" />
  <img src="assets/examples/observability-microservices-5.png" width="32.5%" alt="Observability for Microservices — chaos test status matrix (slide 16)" />
  <img src="assets/examples/observability-microservices-6.png" width="32.5%" alt="Observability for Microservices — dark 2x2 key takeaways (slide 17)" />
</p>

> **18 slides** · Vietnamese (English technical terms) · `template: "neo-tactile"` · `palette_preset: "indigo-orange"` · `Be Vietnam Pro` + `JetBrains Mono`. Highlights question-led titles, bottom takeaway banners on every content slide, dark section dividers, a 3-tab horizontal sub-divider for Part II, a dashed-boundary OpenTelemetry architecture diagram, a grouped benchmark bar chart, a chaos-test status matrix, and a dark 2×2 takeaways grid before closing. Files: [plan.json](workspace/observability-microservices/plan.json) · [deck.html](workspace/observability-microservices/deck.html) · [presentation.pptx](workspace/observability-microservices/presentation.pptx).

---

## Repository Layout

```text
slide-generator/
├── SKILL.md                  # Agent Skill entrypoint (YAML frontmatter + 6-stage workflow)
├── assets/                   # Branding logo, bundled fonts, template and example preview screenshots
├── templates/                # Structural template packages (clean-minimal, field-notes, mission-brief, neo-tactile, pastel-pop) & 5 HTML preset previews
├── references/               # Progressive-disclosure guides (design system, HTML/CSS rules, schemas)
├── schemas/                  # Draft 2020-12 JSON Schemas for all 5 pipeline contracts
├── scripts/                  # MCP-ready TypeScript CLI scripts & shared libraries (incl. templates.ts)
│   ├── lib/                  # Zod schemas, template loader, color & geometry math, CLI flags, Playwright helper
│   └── __tests__/            # Automated unit & end-to-end OOXML pipeline test suite
├── fixtures/                 # Sample clean-minimal, 11-slide field-notes, 12-slide mission-brief, 13-slide pastel-pop, and 14-slide neo-tactile fixtures + overflow deck
└── docs/paddlr/              # Persistent specifications and implementation plans
```

---

## Verification

Run strict TypeScript typechecking and the full automated test suite (covering color math, CLI parsing, Unsplash HTTP fallback, Google Slides EMU/chunking + Drive cleanup, JSON Schema validation, and end-to-end Playwright -> LayoutIR -> PPTX OOXML geometry):

```bash
npm run typecheck
npm test
```
