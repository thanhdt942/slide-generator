# Slide Generator Agent Skill Landing Page Specification

**Status:** Draft (Rev 2 — Refocused directly on the open `slide-generator` Agent Skill)
**Last updated:** 2026-12-26
**Related:** [ADR-0001](../decisions/0001-separate-templates-from-palettes.md), [ADR-0002](../decisions/0002-layered-local-template-registry.md), [ADR-0003](../decisions/0003-isolated-nextjs-landing-page-workspace.md), [SKILL.md](../../../SKILL.md), [README.md](../../../README.md)

## 1. Overview

Build a modern, product-led landing page introducing the open **`slide-generator` Agent Skill** (**Slide Generator** — *"Design in HTML/CSS. Verify in Playwright. Ship Editable Slides."*). Adapts the visual rhythm, spacing, typography discipline, and interactive product storytelling of `https://myclaw.ai/features/ai-website-builder` into a warm off-white, dark charcoal, and electric-indigo showcase featuring the skill's real logo, real 2× Retina rendered slide PNG outputs, copyable Quick Start installation commands, interactive template/brand playgrounds, and a cleanly decoupled simulated workflow demo.

## 2. Problem & Context

The `slide-generator` repository currently exposes its 6-stage pipeline (`plan.json` -> `fetch-assets` -> `deck.html` -> `qa-screenshot` -> `extract-dom` -> `compile-pptx` / `compile-gslides`), 5 structural templates, and 9 role-based palettes solely through `README.md`, `SKILL.md`, and CLI scripts. Founders, consultants, marketers, students, educators, and business professionals evaluating the skill have no interactive web surface to experience how the workflow structures stories, designs distinct slide layouts, enforces brand consistency, or previews generated decks.

## 3. Goals & Success Metrics

- Communicate the core positioning immediately: AI helps you transform an idea into a clear story and a beautifully designed presentation — not generic static templates.
- Demonstrate the product visually across every major section via realistic, interactive 16:9 application mockups rather than static buzzword cards.
- Provide a responsive, accessible, SEO-ready front-end interactive demo whose generation engine is cleanly isolated behind a typed `SlideGenerationProvider` interface so the live Slide Generator skill or API can replace the mock provider without UI rewrites.
- Preserve 100% factual honesty: never fabricate testimonials, customer logos, usage metrics, pricing claims, unsupported export formats, or live backend AI generation claims.

## 4. Scope

### In Scope
- Isolated Next.js (App Router), React, TypeScript, Tailwind CSS, and Framer Motion web application under `web/`.
- Complete landing page dedicated to the `slide-generator` Agent Skill:
  1. Sticky minimal navigation bar (`Slide Generator` with official `assets/logo.svg`, `Pipeline`, `Capabilities`, `Templates`, `Install`, `FAQ`, GitHub link, and primary CTA `Install skill`) with accessible mobile menu.
  2. Hero section (*"Design in HTML/CSS. Ship editable slides."*, concise Agent Skill value proposition, interactive agent prompt composer, 4 quick skill prompts, 1-line copyable install snippet, and a live 3-pane Agent Studio preview displaying real rendered PNG slides from `web/public/slides/` paired with live CLI stage telemetry).
  3. Interactive 4-step `How it works` section mapping the real 6-stage `SKILL.md` pipeline (`01 Plan & fetch assets`, `02 Author 16:9 HTML/CSS`, `03 Playwright 2× Visual QA`, `04 Extract IR & export natively`).
  4. Four alternating `Capabilities` chapters (`HTML/CSS first, editable native output`, `Decoupled templates & palettes`, `Visual QA & native charts/tables` using real rendered PNGs, `Brand consistency & local custom templates` with live interactive theme studio + `extract-pptx` workflow).
  5. Filterable `Template & Deck Showcase` gallery displaying the real 2× Retina rendered slide PNGs across all shipped styles (`Neo-Tactile`, `Field Notes`, `Mission Brief`, `Pastel Pop`, and `Clean Minimal` presets) with multi-slide lightbox inspection and copyable CLI inspect command.
  6. Front-end `Interactive Demo` simulating the skill's planning and visual composition stages with explicit simulation disclosure, cancellation/reset support, navigable 16:9 preview, and real `DeckPlanSchema`-valid `plan.json` + CLI run command inspector.
  7. `Quick Start & Installation` section (`#install`) with copyable setup commands (`git clone`, `npm run install:skill`, `templates.ts` local custom templates) and optional `.env` configuration table.
  8. Asymmetric 2-column `FAQ` accordion covering 5 truthful questions about `slide-generator`.
  9. High-impact `Final CTA` and minimal `Footer` linking directly to the repository, `SKILL.md`, `templates/README.md`, and guides (zero fictional emails or placeholder brand names).
- Strict separation of marketing copy/content (`web/src/content/`) from generation logic (`web/src/lib/generation/`) and React UI components (`web/src/components/`).
- Automated unit tests for generation domain contracts, state machine, mock provider, and content honesty invariants, plus Playwright live browser verification across desktop, tablet, mobile, and `prefers-reduced-motion`.

### Non-goals
- Connecting a live LLM backend, server-side file upload storage, user authentication, billing/pricing tiers, or live server-side `.pptx` / Google Slides compilation in this iteration.
- Modifying the existing `slide-generator` CLI scripts, JSON schemas, templates, or `.agents/skills/slide-generator` installation payload.
- Copying any branding, copy, illustrations, or assets from `myclaw.ai`.

## 5. Users & Scenarios

- **Founder evaluating a pitch workflow:** Clicks the `Startup pitch deck` suggestion in the hero, previews the live studio canvas and swaps palettes, then submits the prompt to run the interactive 4-stage demo and inspect a multi-slide pitch preview.
- **Consultant or business analyst inspecting design quality:** Walks through Steps `01`–`04` in `How it works`, switches layout variants on the same slide copy in `Intelligent slide design`, tests brand theme swaps in `Brand consistency`, and filters the `Presentation showcase` to `Reports` and `Business presentations`.
- **Educator or marketer checking product capabilities:** Expands the 5 FAQ items to confirm real input workflows, editability of generated `.pptx` / Google Slides output, supported formats, and brand-style customization.
- **Engineer integrating the real skill later:** Inspects `web/src/lib/generation/provider.ts` and replaces `MockSlideGenerationProvider` with an API route wrapping `scripts/templates.ts`, `qa-screenshot.ts`, `extract-dom.ts`, and `compile-pptx.ts`.

## 6. Requirements

### Functional Requirements
- **FR-001 (Sticky Navigation):** Must render a sticky top navigation bar with the `SlideFlow AI` logo, links to `Product`, `How it works`, `Templates`, `FAQ`, and a primary `Create a presentation` CTA that navigates to `#demo` and focuses the topic input; must provide an accessible mobile drawer on narrow viewports.
- **FR-002 (Hero Composer & Quick Prompts):** Must render the headline `Turn your ideas into stunning slides.`, concise subheadline, an interactive prompt input with placeholder `"Create a 10-slide pitch deck for my AI startup..."` (plus subtle cycling suggestions when empty and unfocused), a `Generate presentation` button, and 4 quick prompt chips (`Startup pitch deck`, `Marketing strategy`, `Business report`, `Educational presentation`). Clicking a chip populates the prompt and updates the hero studio preview; submitting hands the prompt to `#demo` and starts a simulated preview run.
- **FR-003 (Interactive Hero Product Preview):** Must render a realistic studio preview beneath the hero prompt composer containing an AI generation panel, clickable slide thumbnails, a 16:9 main slide canvas, stage progress indicators, and live design controls (structural template + palette toggles that visibly restyle the slide canvas).
- **FR-004 (4-Step Interactive Workflow):** Must present Steps `01`–`04` (`Describe your idea`, `Build the story`, `Design every slide`, `Refine and export`) with clickable tab/accordion controls and keyboard navigation, switching between 4 distinct, realistic UI mockups.
- **FR-005 (4 Alternating AI Capabilities):** Must render 4 alternating text-and-mockup sections covering (1) AI research and content generation, (2) Intelligent slide design with interactive layout switching on identical content, (3) Data visualization with charts, comparisons, and KPI metrics, and (4) Brand consistency with live color palette and typography switching.
- **FR-006 (6-Category Presentation Showcase):** Must display realistic 16:9 slide previews filterable across `All` plus all 6 categories (`Pitch decks`, `Business presentations`, `Marketing strategies`, `Educational slides`, `Reports`, `Product launches`), with distinct visual styles and an interactive deck slide flipper/modal for inspecting individual examples.
- **FR-007 (Interactive Demo & Generation Interface):** Must allow users to enter a topic, pick a presentation type, pick a visual style, choose an approximate slide count, and click `Generate`. Must execute a typed state machine stepping through `Understanding your brief`, `Creating the outline`, `Designing slides`, and `Preparing your presentation`, clearly disclose that the preview is a front-end simulation (not live AI backend generation), support cancellation and re-generation, and render a multi-slide navigable preview plus a inspectable `plan.json` preview payload.
- **FR-008 (Truthful FAQ):** Must render an accessible accordion answering the 5 required questions accurately against the real Slide Generator skill (`1280×720` HTML/CSS -> Playwright Visual QA -> `LayoutIR` -> editable `.pptx` and Google Slides, 5 structural templates + 9 palettes + custom local brand templates).
- **FR-009 (Closing CTA & Minimal Footer):** Must render `Your next great presentation starts here.`, supporting copy `Go from a rough idea to a clear, compelling story.`, primary CTA `Create my presentation`, and a minimal footer with navigation, product info, and contact/repository links.

### Business Rules & Content Constraints
- **BR-001 (Zero Fabricated Claims):** Must contain zero lorem ipsum, zero fake testimonials, zero third-party customer logos, zero fabricated usage metrics, zero pricing tiers or pricing claims, and zero unsupported product claims.
- **BR-002 (Honest Simulation Disclosure):** Whenever the mock provider is active in the interactive demo, the UI must explicitly label the run and preview as a simulated front-end preview rather than claiming a live AI model generated or exported the deck.
- **BR-003 (Separation of Concerns):** Marketing copy, showcase fixtures, and FAQ data must live under `web/src/content/` with zero React/DOM dependencies; generation types, reducer, and provider contracts must live under `web/src/lib/generation/` with zero React/DOM dependencies.

### Non-Functional Requirements
- **NFR-001 (Visual Design System):** Clean warm off-white canvas (`#FAF9F7`) with `#FFFFFF` surfaces, dark charcoal ink (`#141519`), single distinctive electric indigo accent (`#4F46E5`), tightly tracked display typography (`Plus Jakarta Sans` + `Inter` + `JetBrains Mono`), soft layered shadows, thin borders, and generous spacing. No generic multi-color rainbow AI gradients or heavy glassmorphism clutter.
- **NFR-002 (Responsive & Zero Horizontal Overflow):** Must render cleanly without horizontal overflow (`scrollWidth <= innerWidth`) across desktop (`1440×900`), tablet (`768×1024`), and mobile (`390×844`).
- **NFR-003 (Accessibility & Reduced Motion):** Must use semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`), single `<h1>` with ordered headings, accessible tablist/accordion ARIA roles, visible keyboard focus rings, WCAG AA text contrast, and full respect for `prefers-reduced-motion: reduce` (Framer Motion `MotionConfig reducedMotion="user"` plus CSS media query).
- **NFR-004 (SEO & Performance):** Must provide Next.js App Router `metadata` (title, description, OpenGraph, robots), self-hosted optimized Google Fonts via `next/font/google`, and zero unnecessary third-party runtime dependencies.
- **NFR-005 (Skill Repo Non-Regression):** Root `npm run typecheck`, `npm test`, and `scripts/install-skill.ts` must continue passing unchanged.

## 7. UX & Expected Behavior

- **Initial state:** Page opens on the Hero with the cycling placeholder active when the prompt textarea is empty and unfocused; the Hero Studio preview defaults to a 4-slide `Startup pitch deck` in `Clean Minimal` (`Strategic Indigo`) with interactive thumbnails and style controls ready immediately.
- **Hero-to-Demo handoff:** Clicking a quick prompt chip fills the hero prompt and switches the hero studio preview to a matching deck preset. Clicking `Generate presentation` (or pressing `Cmd/Ctrl+Enter`) populates the Interactive Demo with the prompt and inferred presentation type, smoothly scrolls to `#demo`, and triggers a simulated generation run.
- **Demo states:**
  - `idle`: Ready with sensible defaults and clear `Front-end preview simulation` indicator.
  - `validation_error`: Inline accessible message when the user submits an empty or whitespace-only topic (kept concise, clears immediately on edit).
  - `running`: Shows active stage `1..4` with elapsed progress bar, stage status checkmarks, and a `Cancel` button that aborts via `AbortController`.
  - `cancelled`: Cleanly returns to editable form with non-alarmist confirmation and instant re-run capability.
  - `ready`: Displays multi-slide 16:9 deck canvas, slide thumbnails, Prev/Next + keyboard navigation, layout/template metadata, collapsible `plan.json` preview tab, and explicit simulation notice.
  - `error`: Recoverable alert with `Try again` button if a future real provider throws.

## 8. Acceptance Criteria

1. Given a visitor loads `/` on desktop (`1440×900`), tablet (`768×1024`), or mobile (`390×844`), when the page finishes rendering, then all 9 sections appear in order with zero console/page errors and zero horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`). (FR-001..FR-009, NFR-002)
2. Given a visitor clicks `Marketing strategy` in the Hero quick suggestions and clicks `Generate presentation`, when the action completes, then `#demo` receives that prompt, steps visibly through all 4 stages (`Understanding your brief`, `Creating the outline`, `Designing slides`, `Preparing your presentation`), displays an explicit simulation disclosure, and renders a navigable multi-slide 16:9 preview. (FR-002, FR-007, BR-002)
3. Given a visitor clicks Steps `01`, `02`, `03`, and `04` in `How it works`, when each step activates, then its description expands, previous step collapses, and the right-hand product mockup updates to the matching interactive view. (FR-004)
4. Given a visitor switches layout cards in `Intelligent slide design` or switches brand themes/fonts in `Brand consistency`, when a control is activated, then the corresponding 16:9 slide preview updates visually without page reload. (FR-005)
5. Given a visitor selects each of the 6 category filters in `Presentation showcase`, when clicked, then only matching realistic 16:9 presentation previews appear and clicking a card lets the visitor inspect multiple slides of that deck. (FR-006)
6. Given a visitor submits an empty topic in `#demo` or cancels mid-generation, when triggered, then empty input shows inline validation without starting a run, and cancelling aborts the active run cleanly without stale state updates arriving later. (FR-007)
7. Given automated checks inspect rendered page text and `web/src/content/*`, then zero lorem ipsum strings, fake customer logos, testimonials, pricing claims, or unsupported export format claims appear. (BR-001, FR-008)
8. Given `prefers-reduced-motion: reduce` is emulated in Playwright, when interactive sections render and transition, then animations disable gracefully while all interactive controls remain fully functional. (NFR-003)

## 9. Edge Cases & Error Handling

- **Empty/whitespace prompt:** Submitting an empty prompt in the Hero uses the currently highlighted placeholder example or prompts focus gracefully; submitting an empty topic in `#demo` displays an inline error without calling the provider.
- **Rapid re-submission / mid-flight cancel:** Starting a new generation while one is running aborts the prior `AbortController` so stale stage events cannot corrupt the new run's state.
- **Long topics (> 200 chars):** Truncated cleanly in generated cover headlines and badges while preserved in full inside the prompt brief metadata.
- **Small mobile screens (`390px`):** Multi-pane mockups stack cleanly; filter rails scroll smoothly within their own container without pushing page width; interactive slide previews preserve `aspect-video` proportions cleanly.

## 10. Confirmed Technical Decisions & Design Choices

- **Decision (Escalated to ADR-0003):** Host the Next.js landing page in an isolated `web/` directory with its own `package.json` and `tsconfig.json`.
  - **Rationale:** Keeps root `package.json` and `install-skill.ts` untouched and avoids mixing Next.js JSX/bundler resolution with the skill's strict `NodeNext` CLI scripts.
  - **Declined Alternatives:** Mixing Next.js dependencies into root `package.json`; building a static Vite SPA without Next.js App Router SEO and future Route Handler support.
- **Decision:** Render 16:9 presentation previews as crisp, token-driven HTML/CSS + SVG slide components (`SlideFrame16x9`) rather than static bitmap screenshots alone.
  - **Rationale:** Enables real-time palette, typography, and layout-grammar switching in the Hero Studio, Feature 2, Feature 4, and Interactive Demo while maintaining Retina sharpness at every viewport width.
  - **Declined Alternatives:** Static PNG mockups (cannot dynamically adapt to user prompts, brand presets, or layout switches).
- **Decision:** Model interactive generation via a pure reducer (`web/src/lib/generation/reducer.ts`) + async `SlideGenerationProvider` interface (`web/src/lib/generation/provider.ts`).
  - **Rationale:** Makes illegal UI states unrepresentable (`principle-model-the-domain`), guarantees deterministic unit testability without DOM mocks, and keeps future integration with the real Slide Generator skill a single provider swap.

## 11. Assumptions, Dependencies & Open Questions

- **Assumption (recorded per `pauseOnAmbiguity=false`):** `SlideFlow AI` is used as the placeholder product brand per the prompt, while truthfully crediting the underlying open `slide-generator` skill pipeline (`deck.html` -> Playwright QA -> editable `.pptx` & Google Slides) in technical/FAQ copy.
- **Assumption:** Tailwind CSS v4 (`@tailwindcss/postcss`) with Next.js 15/16 App Router, React 19, `framer-motion`, and `lucide-react` are installed inside `web/` with zero extraneous UI kits or heavy charting libraries (charts inside 16:9 slide mockups are clean, responsive SVG components).
- **Dependency:** Existing Playwright installation in the root repository (or `web/`) is used for real-surface browser verification against the production Next.js server.
