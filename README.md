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

- **Pluggable Templates (Layout + Visual Grammar):** Structural templates live in `templates/<id>/` (`template.json`, `style.css`, `GUIDE.md`) and vary independently from color palettes. Shipped templates: `clean-minimal` (flat hairline corporate style, 10 layouts) and `neo-tactile` (dot-grid canvas, crisp borders, hard offset shadows, pill chrome, segmented progress pills, takeaway banners, 27 layouts). See [templates/README.md](templates/README.md) and [references/design-system.md](references/design-system.md).
- **Role-Based Palettes:** 7 core tokens (`ground`, `surface`, `dark_ground`, `primary`, `accent`, `text_primary`, `text_muted`) — required when `palette_preset` is omitted, or optionally overridden partially when paired with a preset — plus optional extended tint/ink/semantic tokens derived automatically via `mixHex()` when omitted. Six cross-template presets are bundled (`modern-tech-blue`, `executive-teal-slate`, `strategic-indigo`, `indigo-orange`, `forest-amber`, `charcoal-coral`).
- **Curated Multilingual Typography:** 9 Google Fonts (`Inter`, `Be Vietnam Pro`, `Montserrat`, `Manrope`, `Plus Jakarta Sans`, `Roboto`, `Merriweather`, `Poppins`, `JetBrains Mono`) with English defaults and Vietnamese diacritic support (8 of 9 fonts; `Poppins` is Latin-only).
- **Strict Contracts:** Authoritative runtime Zod validators in [scripts/lib/schemas.ts](scripts/lib/schemas.ts) paired with Draft 2020-12 JSON Schemas in `schemas/` (`template`, `plan`, `assets`, `qa-report`, `layout-ir`). See [references/schemas.md](references/schemas.md).

---

## Repository Layout

```text
slide-generator/
├── SKILL.md                  # Agent Skill entrypoint (YAML frontmatter + 6-stage workflow)
├── assets/                   # Visual branding assets (SVG logo)
├── templates/                # Pluggable structural templates (clean-minimal, neo-tactile)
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
