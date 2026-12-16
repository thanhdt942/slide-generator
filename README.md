# Slide Generator

<p align="center">
  <img src="assets/logo.svg" alt="Slide Generator Logo" width="140" height="140" />
</p>

<p align="center">
  <strong>Design in HTML/CSS. Verify in Playwright. Ship Editable Slides.</strong><br>
  <em>An Agent Skill that turns ideas and documents into visually verified 16:9 HTML/CSS decks and compiles every element into natively editable PowerPoint (<code>.pptx</code>) or Google Slides.</em>
</p>

<p align="center">
  <a href="SKILL.md"><img src="https://img.shields.io/badge/Agent%20Skill-Progressive%20Disclosure-blue.svg" alt="Agent Skill"></a>
  <a href="scripts/__tests__/pipeline.test.ts"><img src="https://img.shields.io/badge/Tests-13%2F13%20PASS-brightgreen.svg" alt="Tests"></a>
  <a href="tsconfig.json"><img src="https://img.shields.io/badge/TypeScript-Strict%20ESM-3178C6.svg" alt="TypeScript"></a>
  <a href="scripts/qa-screenshot.ts"><img src="https://img.shields.io/badge/Playwright-Visual%20QA-2EAD33.svg" alt="Playwright Visual QA"></a>
  <a href="scripts/compile-pptx.ts"><img src="https://img.shields.io/badge/Export-PPTX%20%26%20Google%20Slides-F59E0B.svg" alt="PPTX and Google Slides"></a>
</p>

---

## Philosophy

Most AI slide generators either emit brittle raw XML or flatten slides into uneditable images. **Slide Generator** uses the browser as a deterministic layout engine and compiles verified DOM geometry into native presentation primitives:

- **HTML/CSS First, Editable Native Output:** Authors each slide on a strict `1280×720px` (16:9) web canvas with role-based palettes and curated Google Fonts (English and multilingual support), then extracts exact paint-order DOM geometry into a Zod-validated `LayoutIR` compiled into editable shapes, text boxes, tables, and images.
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

---

## 6-Stage Pipeline & CLI Scripts

Follow the workflow in [SKILL.md](SKILL.md), or invoke individual pipeline scripts directly:

| Stage | Script / NPM Command | Input | Output | Purpose |
|---|---|---|---|---|
| **1. Plan** | Agent + `npm run templates` (`scripts/templates.ts`) | Prompt / source doc | `plan.json` | Pick template + palette + fonts, validate layouts |
| **2. Assets** | `npm run fetch-assets` (`scripts/fetch-assets.ts`) | `plan.json` | `assets.json` | Parallel Unsplash lookup with HTTP 200 verification |
| **3. Author** | Agent + [html-css-rules.md](references/html-css-rules.md) | `plan.json`, `assets.json` | `deck.html` | Single-file `1280×720px` HTML/CSS presentation |
| **4. Visual QA** | `npm run qa` (`scripts/qa-screenshot.ts`) | `deck.html` | `qa/*.png`, `qa_report.json` | 2× Retina screenshots + DOM overflow detection |
| **5. Extract IR** | `npm run extract` (`scripts/extract-dom.ts`) | `deck.html` | `layout_ir.json`, `raster/*.png` | Paint-order DOM extraction & `<svg data-rasterize>` capture |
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

- **Pluggable Templates (Layout + Visual Grammar):** Structural templates live in `templates/<id>/` (`template.json`, `style.css`, `GUIDE.md`) and vary independently from color palettes. Shipped templates: `clean-minimal` (flat hairline corporate style, 10 layouts) and `neo-tactile` (dot-grid canvas, crisp borders, hard offset shadows, pill chrome, segmented progress pills, takeaway banners, 27 layouts). See [templates/README.md](templates/README.md) or [browse the Template Gallery below](#templates).
- **Role-Based Palettes:** 7 core tokens (`ground`, `surface`, `dark_ground`, `primary`, `accent`, `text_primary`, `text_muted`) — required when `palette_preset` is omitted, or optionally overridden partially when paired with a preset — plus optional extended tint/ink/semantic tokens derived automatically via `mixHex()`. Includes **18 curated cross-template presets** (15 across corporate, institutional, editorial, and high-contrast print styles plus 3 tactile seminar presets). See [references/design-system.md](references/design-system.md).
- **Curated Multilingual Typography:** 9 Google Fonts (`Inter`, `Be Vietnam Pro`, `Montserrat`, `Manrope`, `Plus Jakarta Sans`, `Roboto`, `Merriweather`, `Poppins`, `JetBrains Mono`) with English defaults and Vietnamese diacritic support (8 of 9 fonts; `Poppins` is Latin-only).
- **Strict Contracts:** Authoritative runtime Zod validators in [scripts/lib/schemas.ts](scripts/lib/schemas.ts) paired with Draft 2020-12 JSON Schemas in `schemas/` (`template`, `plan`, `assets`, `qa-report`, `layout-ir`). See [references/schemas.md](references/schemas.md).

---

## Templates

Slide Generator ships **2 structural templates** ([neo-tactile](templates/neo-tactile/GUIDE.md) and [clean-minimal](templates/clean-minimal/GUIDE.md)) and **18 curated cross-template palette presets** defined in [references/design-system.md](references/design-system.md). Any palette preset can be paired with either template via `--palette <id>` or `design_system.palette_preset`.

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

> `template: "neo-tactile"` · `palette_preset: "indigo-orange"` (also ships with `forest-amber` and `charcoal-coral`) · **27 layouts, 25 components**. Soft neo-brutalist seminar style featuring a `24px` dot-grid canvas (`#FAF9FC`), deep indigo ink/dark anchor slides (`#1B144B`), `2.5px` crisp borders, alternating `6px` hard offset shadows, vivid orange highlights (`#EE7621`), pill eyebrows, segmented progress pills, and bottom takeaway banners (shown above with `Be Vietnam Pro` + `JetBrains Mono` from the [Observability cho hệ thống Microservices](#example-decks) deck; see also [fixtures/neo_tactile_showcase.html](fixtures/neo_tactile_showcase.html)).

---

### Clean Minimal Palette Gallery (15 Presets)

Below are visual previews for the 15 `clean-minimal` (`10 layouts`) palette presets — 3 core tech/corporate presets plus 12 high-contrast palettes adapted from [zarazhangrui/frontend-slides](https://github.com/zarazhangrui/frontend-slides) & `beautiful-html-templates` (MIT License). Click any preset name to inspect its HTML source.

### [Modern Tech Blue](templates/modern-tech-blue.html)

<p>
  <img src="assets/templates/modern-tech-blue-1.png" width="32.5%" alt="Modern Tech Blue — slide 1" />
  <img src="assets/templates/modern-tech-blue-2.png" width="32.5%" alt="Modern Tech Blue — slide 2" />
  <img src="assets/templates/modern-tech-blue-3.png" width="32.5%" alt="Modern Tech Blue — slide 3" />
</p>

> Cool Slate canvas (`#F8FAFC`) and deep navy covers (`#0F172A`) paired with Electric Blue (`#2563EB`), Sky (`#0EA5E9`), and `Inter` + `JetBrains Mono`. Built for engineering reviews, technical architecture, and SaaS product decks.

### [Executive Teal Slate](templates/executive-teal-slate.html)

<p>
  <img src="assets/templates/executive-teal-slate-1.png" width="32.5%" alt="Executive Teal Slate — slide 1" />
  <img src="assets/templates/executive-teal-slate-2.png" width="32.5%" alt="Executive Teal Slate — slide 2" />
  <img src="assets/templates/executive-teal-slate-3.png" width="32.5%" alt="Executive Teal Slate — slide 3" />
</p>

> Pure white grounds (`#FFFFFF`) and charcoal covers (`#111827`) anchored by Deep Teal (`#0F766E`), warm Amber (`#F59E0B`), and `Montserrat` + `Inter`. Built for quarterly business reviews, financial updates, and board briefings.

### [Strategic Indigo](templates/strategic-indigo.html)

<p>
  <img src="assets/templates/strategic-indigo-1.png" width="32.5%" alt="Strategic Indigo — slide 1" />
  <img src="assets/templates/strategic-indigo-2.png" width="32.5%" alt="Strategic Indigo — slide 2" />
  <img src="assets/templates/strategic-indigo-3.png" width="32.5%" alt="Strategic Indigo — slide 3" />
</p>

> Clean off-white surfaces (`#F8FAFC`) and midnight covers (`#0F172A`) blending Indigo (`#4F46E5`), Emerald milestones (`#10B981`), `Manrope` headlines, and `Merriweather` pull quotes. Built for roadmaps, strategy narratives, and operating-model decks.

### [Signal](templates/signal.html)

<p>
  <img src="assets/templates/signal-1.png" width="32.5%" alt="Signal — slide 1" />
  <img src="assets/templates/signal-2.png" width="32.5%" alt="Signal — slide 2" />
  <img src="assets/templates/signal-3.png" width="32.5%" alt="Signal — slide 3" />
</p>

> Institutional editorial navy (`#1C2644`) with bone paper (`#F0ECE3`) and antique gold (`#C8A870`) precision rules. Built for investor briefings, policy memos, and executive research.

### [Blue Professional](templates/blue-professional.html)

<p>
  <img src="assets/templates/blue-professional-1.png" width="32.5%" alt="Blue Professional — slide 1" />
  <img src="assets/templates/blue-professional-2.png" width="32.5%" alt="Blue Professional — slide 2" />
  <img src="assets/templates/blue-professional-3.png" width="32.5%" alt="Blue Professional — slide 3" />
</p>

> Warm cream paper (`#FDFAE7`) energized by electric cobalt (`#1E2BFA`) and emerald conversion highlights (`#059669`). Built for consulting proposals and client growth decks.

### [Vellum](templates/vellum.html)

<p>
  <img src="assets/templates/vellum-1.png" width="32.5%" alt="Vellum — slide 1" />
  <img src="assets/templates/vellum-2.png" width="32.5%" alt="Vellum — slide 2" />
  <img src="assets/templates/vellum-3.png" width="32.5%" alt="Vellum — slide 3" />
</p>

> Deep periwinkle navy (`#1F2858`) covers, crisp scholarly content grounds (`#F6F7FB`), dusty teal (`#3A7878`), and `Merriweather` serifs. Built for white papers, empirical synthesis, and advisory decks.

### [Emerald Editorial](templates/emerald-editorial.html)

<p>
  <img src="assets/templates/emerald-editorial-1.png" width="32.5%" alt="Emerald Editorial — slide 1" />
  <img src="assets/templates/emerald-editorial-2.png" width="32.5%" alt="Emerald Editorial — slide 2" />
  <img src="assets/templates/emerald-editorial-3.png" width="32.5%" alt="Emerald Editorial — slide 3" />
</p>

> Magazine-cover business contrast combining maritime navy (`#0F1A5C`), warm editorial paper (`#F1E9D6`), and vivid emerald (`#25B377`). Built for annual reports and market growth stories.

### [Editorial Forest](templates/editorial-forest.html)

<p>
  <img src="assets/templates/editorial-forest-1.png" width="32.5%" alt="Editorial Forest — slide 1" />
  <img src="assets/templates/editorial-forest-2.png" width="32.5%" alt="Editorial Forest — slide 2" />
  <img src="assets/templates/editorial-forest-3.png" width="32.5%" alt="Editorial Forest — slide 3" />
</p>

> Forest green (`#2E4A2A`), warm cream (`#EFE7D4`), and understated dusty rose (`#C46D85`) with serif headlines. Built for intentional quarterly reviews and ESG/sustainability reports.

### [Grove](templates/grove.html)

<p>
  <img src="assets/templates/grove-1.png" width="32.5%" alt="Grove — slide 1" />
  <img src="assets/templates/grove-2.png" width="32.5%" alt="Grove — slide 2" />
  <img src="assets/templates/grove-3.png" width="32.5%" alt="Grove — slide 3" />
</p>

> Deep pine green (`#192B1B`), parchment grounds (`#E8E4D6`), and a single terracotta rust accent (`#C8524A`). Built for leadership retreats, brand heritage, and positioning decks.

### [Mat](templates/mat.html)

<p>
  <img src="assets/templates/mat-1.png" width="32.5%" alt="Mat — slide 1" />
  <img src="assets/templates/mat-2.png" width="32.5%" alt="Mat — slide 2" />
  <img src="assets/templates/mat-3.png" width="32.5%" alt="Mat — slide 3" />
</p>

> Dark sage covers (`#232E26`), bone paper (`#EDE6D0`), and burnt-orange accents (`#C07030`) with `Manrope` typography. Mid-century modern polish for product and design-ops playbooks.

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

### [Paper & Ink](templates/paper-and-ink.html)

<p>
  <img src="assets/templates/paper-and-ink-1.png" width="32.5%" alt="Paper & Ink — slide 1" />
  <img src="assets/templates/paper-and-ink-2.png" width="32.5%" alt="Paper & Ink — slide 2" />
  <img src="assets/templates/paper-and-ink-3.png" width="32.5%" alt="Paper & Ink — slide 3" />
</p>

> Literary cream paper (`#FAF9F7`), charcoal type (`#1A1A1A`), and crimson accents (`#C41E3A`) with `Merriweather` pull quotes. Built for executive case studies and thought leadership.

### [Long Table](templates/long-table.html)

<p>
  <img src="assets/templates/long-table-1.png" width="32.5%" alt="Long Table — slide 1" />
  <img src="assets/templates/long-table-2.png" width="32.5%" alt="Long Table — slide 2" />
  <img src="assets/templates/long-table-3.png" width="32.5%" alt="Long Table — slide 3" />
</p>

> Warm cream parchment (`#FAF1E2`), deep espresso covers (`#2B1814`), and terracotta rust-red (`#B53D2A`) with `Plus Jakarta Sans` headings. Built for brand storytelling and community updates.

---

## Example Decks

End-to-end presentations generated with the 6-stage `slide-generator` workflow and committed with their source HTML, plan, and compiled `.pptx` outputs.

### [Observability cho hệ thống Microservices](workspace/observability-microservices/deck.html)

<p>
  <img src="assets/examples/observability-microservices-1.png" width="32.5%" alt="Observability cho hệ thống Microservices — dark cover (slide 1)" />
  <img src="assets/examples/observability-microservices-2.png" width="32.5%" alt="Observability cho hệ thống Microservices — five-column agenda (slide 2)" />
  <img src="assets/examples/observability-microservices-3.png" width="32.5%" alt="Observability cho hệ thống Microservices — OpenTelemetry dashed-boundary diagram (slide 12)" />
</p>
<p>
  <img src="assets/examples/observability-microservices-4.png" width="32.5%" alt="Observability cho hệ thống Microservices — sampling benchmark bar chart (slide 15)" />
  <img src="assets/examples/observability-microservices-5.png" width="32.5%" alt="Observability cho hệ thống Microservices — chaos test status matrix (slide 16)" />
  <img src="assets/examples/observability-microservices-6.png" width="32.5%" alt="Observability cho hệ thống Microservices — dark 2x2 key takeaways (slide 17)" />
</p>

> **18 slides** · Vietnamese (English technical terms) · `template: "neo-tactile"` · `palette_preset: "indigo-orange"` · `Be Vietnam Pro` + `JetBrains Mono`. Highlights question-led titles, bottom takeaway banners on every content slide, dark section dividers, a 3-tab horizontal sub-divider for Part II, a dashed-boundary OpenTelemetry architecture diagram, a grouped benchmark bar chart, a chaos-test status matrix, and a dark 2×2 takeaways grid before closing. Files: [plan.json](workspace/observability-microservices/plan.json) · [deck.html](workspace/observability-microservices/deck.html) · [presentation.pptx](workspace/observability-microservices/presentation.pptx).

---

## Repository Layout

```text
slide-generator/
├── SKILL.md                  # Agent Skill entrypoint (YAML frontmatter + 6-stage workflow)
├── assets/                   # Branding logo, bundled fonts, template and example preview screenshots
├── templates/                # Structural template packages (clean-minimal, neo-tactile) & 15 HTML preset previews
├── references/               # Progressive-disclosure guides (design system, HTML/CSS rules, schemas)
├── schemas/                  # Draft 2020-12 JSON Schemas for all 5 pipeline contracts
├── scripts/                  # MCP-ready TypeScript CLI scripts & shared libraries (incl. templates.ts)
│   ├── lib/                  # Zod schemas, template loader, color math, CLI flags, Playwright helper
│   └── __tests__/            # Automated unit & end-to-end OOXML pipeline test suite
├── fixtures/                 # Sample clean-minimal and 14-slide neo-tactile fixtures + overflow deck
└── docs/paddlr/              # Persistent specifications and implementation plans
```

---

## Verification

Run strict TypeScript typechecking and the full automated test suite (covering color math, CLI parsing, Unsplash HTTP fallback, Google Slides EMU/chunking + Drive cleanup, JSON Schema validation, and end-to-end Playwright -> LayoutIR -> PPTX OOXML geometry):

```bash
npm run typecheck
npm test
```
