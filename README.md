# Slide Generator

<p align="center">
  <img src="assets/logo.svg" alt="Slide Generator Logo" width="128" height="128" />
</p>

<p align="center">
  <strong>Design in HTML/CSS. Verify in Playwright. Ship Editable Slides.</strong><br>
  <em>An Agent Skill that turns prompts or documents into visually verified 16:9 presentations — compiled into natively editable PowerPoint (<code>.pptx</code>) or Google Slides.</em>
</p>

<p align="center">
  <a href="https://thanhdt942.github.io/slide-generator/"><img src="https://img.shields.io/badge/Landing%20Page-Live%20Demo-4F46E5.svg" alt="Landing Page"></a>
  <a href="SKILL.md"><img src="https://img.shields.io/badge/Agent%20Skill-SKILL.md-blue.svg" alt="Agent Skill"></a>
  <a href="scripts/qa-screenshot.ts"><img src="https://img.shields.io/badge/Playwright-Visual%20QA-2EAD33.svg" alt="Playwright Visual QA"></a>
  <a href="scripts/compile-pptx.ts"><img src="https://img.shields.io/badge/Export-PPTX%20%26%20Google%20Slides-F59E0B.svg" alt="PPTX and Google Slides"></a>
</p>

---

## What It Does

Instead of emitting brittle raw XML or flattening slides into uneditable images, **Slide Generator** uses Chromium as a deterministic layout engine and compiles every verified element into native slide objects:

```text
Prompt / Doc ──► Plan & Template ──► 16:9 HTML/CSS ──► Playwright 2× QA ──► Editable .pptx / Google Slides
```

- **100% Natively Editable Output:** Every card, text run, table, chart bar, and SVG connector/arrow compiles into editable PowerPoint & Google Slides shapes, text boxes, tables, and vector lines — never baked into flat screenshots.
- **Automated Visual QA:** Renders every `1280×720px` slide at 2× Retina resolution in Playwright, flags text/layout overflow before export, and repairs clipping automatically.
- **Stage-Ready by Default:** Enforces clean visual hierarchy (40%–55% whitespace, one focal visual per slide, crisp titles) and includes slide numbers on non-cover slides automatically.
- **Decoupled Templates & Palettes:** Mix any of **5 built-in structural templates** (or your own private local templates) with **9 curated palettes** and multilingual Google Fonts (English, Vietnamese, and more).

---

## Quick Start & Installation

### Option 1: Ask Your AI Agent to Install (Fastest)

Send this repo link to your coding agent (Antigravity, Claude Code, Codex, Cursor, Gemini CLI, etc.):

```text
Install the slide-generator skill from https://github.com/thanhdt942/slide-generator into this workspace, install its dependencies (including Playwright Chromium), and run `npm run install:skill`.
```

Once installed, prompt your agent directly:

```text
Use slide-generator to create a 12-slide presentation from docs/brief.md using the neo-tactile template.
```

### Option 2: Manual Setup

Requires **Node.js `>= 20`**. PowerPoint (`.pptx`) export works **100% offline**.

```bash
git clone https://github.com/thanhdt942/slide-generator.git
cd slide-generator
npm install
npx playwright install chromium
npm run install:skill
```

> Use `npx tsx scripts/install-skill.ts --target <path> [--no-fonts]` to install into a custom workspace skill folder or skip installing bundled system fonts.

<details>
<summary><strong>Optional environment variables (<code>.env</code>)</strong> — for Unsplash photos, Google Slides export, or custom template folders</summary>

Copy `.env.example` to `.env` only if you need these integrations:

| Variable | Purpose |
|---|---|
| `UNSPLASH_ACCESS_KEY` | Auto-fetch verified photography in Stage 2 (gracefully skipped when unset) |
| `GOOGLE_CREDENTIALS_PATH` | Export directly to Google Slides via OAuth2 or Service Account JSON |
| `SLIDE_GENERATOR_TEMPLATES_DIR` | Custom directory (or path list) for private local templates |

</details>

---

## Templates & Palettes

Every template controls layout grammar, typography, and chrome independently from its color palette — pair any template with any of the **9 built-in palette presets** or your own 7-role palette. You can also store private reusable brand templates outside the skill folder ([Local Custom Templates Guide](references/local-templates.md)).

| Template | Visual Style | Layouts | Default Palette |
|---|---|---:|---|
| [**Neo-Tactile Blueprint**](templates/neo-tactile/GUIDE.md) | Dot-grid canvas, crisp borders, hard offset shadows, pill chrome | 27 | `indigo-orange` |
| [**Editorial Field Notes**](templates/field-notes/GUIDE.md) | Card-free warm paper, `<mark>` highlights, tilted tape tags, B&W photos | 13 | `acid-lime` |
| [**Mission Brief**](templates/mission-brief/GUIDE.md) | Photo-free Swiss-technical tonal blocks, dark top rail, radial-gauge SVGs | 13 | `midnight-signal` |
| [**Pastel Pop Studio**](templates/pastel-pop/GUIDE.md) | Warm cream + rotating full-bleed pastel washes, framed boxes, ringed pills | 13 | `pastel-confetti` |
| [**Clean Minimal**](templates/clean-minimal/GUIDE.md) | Flat `1px` hairline cards, generous whitespace, corporate clarity | 10 | `modern-tech-blue` |

### [Neo-Tactile Blueprint](templates/neo-tactile/GUIDE.md)

<p>
  <img src="assets/examples/observability-microservices-1.png" width="32.5%" alt="Neo-Tactile Blueprint — dark cover" />
  <img src="assets/examples/observability-microservices-3.png" width="32.5%" alt="Neo-Tactile Blueprint — architecture diagram" />
  <img src="assets/examples/observability-microservices-4.png" width="32.5%" alt="Neo-Tactile Blueprint — benchmark bar chart" />
</p>

> Technical talks, architecture deep-dives, and seminars. Full 18-slide example: [plan.json](workspace/observability-microservices/plan.json) · [deck.html](workspace/observability-microservices/deck.html) · [presentation.pptx](workspace/observability-microservices/presentation.pptx).

### [Editorial Field Notes](templates/field-notes/GUIDE.md)

<p>
  <img src="assets/templates/field-notes-1.png" width="32.5%" alt="Editorial Field Notes — monochrome photo cover" />
  <img src="assets/templates/field-notes-4.png" width="32.5%" alt="Editorial Field Notes — unboxed two-column contrast" />
  <img src="assets/templates/field-notes-5.png" width="32.5%" alt="Editorial Field Notes — dark interstitial statement" />
</p>

> User research readouts, interview guides, product discovery playbooks, and workshops.

### [Mission Brief](templates/mission-brief/GUIDE.md)

<p>
  <img src="assets/templates/mission-brief-1.png" width="32.5%" alt="Mission Brief — dark orbital dial cover" />
  <img src="assets/templates/mission-brief-3.png" width="32.5%" alt="Mission Brief — 2x2 tonal positioning matrix" />
  <img src="assets/templates/mission-brief-6.png" width="32.5%" alt="Mission Brief — dark HOLD/GO decision gate closing" />
</p>

> Go-to-market plans, launch reviews, quarterly rollouts, and executive readouts.

### [Pastel Pop Studio](templates/pastel-pop/GUIDE.md)

<p>
  <img src="assets/templates/pastel-pop-1.png" width="32.5%" alt="Pastel Pop Studio — warm cream corner-collage cover" />
  <img src="assets/templates/pastel-pop-4.png" width="32.5%" alt="Pastel Pop Studio — three rounded pastel pillar cards" />
  <img src="assets/templates/pastel-pop-6.png" width="32.5%" alt="Pastel Pop Studio — sky-blue wash framed table" />
</p>

> Sales growth strategies, retail & brand playbooks, and energetic team kickoffs.

<details>
<summary><strong>Clean Minimal — 5 Curated Palette Presets</strong> (Modern Tech Blue, Strategic Indigo, Cartesian, Broadside, Swiss Modern)</summary>

<br>

- [**Modern Tech Blue**](templates/modern-tech-blue.html) — Cool slate, electric blue & `Inter` for engineering and SaaS decks.
- [**Strategic Indigo**](templates/strategic-indigo.html) — Midnight navy, indigo & emerald for roadmaps and strategy narratives.
- [**Cartesian**](templates/cartesian.html) — Warm stone, charcoal ink & classical serifs for advisory memos.
- [**Broadside**](templates/broadside.html) — Ink-black, newsprint & fire-orange for launch keynotes.
- [**Swiss Modern**](templates/swiss-modern.html) — Pure white, stark black & vermilion red for technical specs and SLA reviews.

<p>
  <img src="assets/templates/modern-tech-blue-1.png" width="32.5%" alt="Modern Tech Blue preview" />
  <img src="assets/templates/strategic-indigo-2.png" width="32.5%" alt="Strategic Indigo preview" />
  <img src="assets/templates/broadside-1.png" width="32.5%" alt="Broadside preview" />
</p>

</details>

---

## Documentation & Verification

- **Skill Entrypoint:** [SKILL.md](SKILL.md)
- **Templates Overview:** [templates/README.md](templates/README.md) · [Local Custom Templates](references/local-templates.md)
- **Design & Contracts:** [Design System & Palettes](references/design-system.md) · [HTML/CSS Rules](references/html-css-rules.md) · [Data Schemas](references/schemas.md)

```bash
npm run typecheck
npm test
```
