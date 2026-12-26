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
- **FR-001 (Sticky Navigation):** Must render a sticky top navigation bar with the official `Slide Generator` logo (`/logo.svg`), `Agent Skill` badge, links to `Pipeline`, `Capabilities`, `Templates`, `Demo`, `Install`, `FAQ`, GitHub link, and a primary `Install skill` CTA that scrolls to `#install`; must provide an accessible mobile/tablet drawer below `lg`.
- **FR-002 (Hero Composer, Presets & Quick Install):** Must render the headline `Design in HTML/CSS. Ship editable slides.`, concise Agent Skill subheadline, an interactive prompt composer with cycling skill prompts and `Preview workflow` CTA, 4 real template quick presets (`Mission Brief · Launch`, `Neo-Tactile · Seminar`, `Field Notes · Research`, `Pastel Pop · Strategy`), and a 1-line copyable install snippet including `npx playwright install chromium`.
- **FR-003 (Interactive Hero Skill Studio):** Must render a 3-pane workspace preview beneath the hero composer containing an agent execution summary with 6-stage verification status, a main 16:9 canvas displaying real rendered PNG outputs from `web/public/slides/` with clickable thumbnail tabs, and template switcher + CLI emitter readout.
- **FR-004 (4-Step Interactive Pipeline):** Must present the 6-stage `SKILL.md` pipeline across 4 interactive steps (`01 Plan outline & verify assets`, `02 Author fixed 16:9 HTML/CSS`, `03 Run Playwright 2× Visual QA`, `04 Extract LayoutIR & compile natively`) with clickable/roving-focus tabs switching between 4 synchronized CLI/artifact previews.
- **FR-005 (4 Alternating Capabilities):** Must render 4 alternating text-and-visual chapters covering (1) HTML/CSS first, editable native output with real rendered slide & LayoutIR summary, (2) decoupled templates vs. palettes with live 4-layout switcher using real `clean-minimal` layout IDs, (3) Playwright Visual QA & real rendered data charts/tables, and (4) role-based branding & private local custom templates with live palette/typography switching.
- **FR-006 (Real Rendered Template & Deck Showcase):** Must display all 39 real rendered slide PNGs grouped across 9 decks and filterable by all 5 built-in templates (`All`, `Neo-Tactile`, `Field Notes`, `Mission Brief`, `Pastel Pop`, `Clean Minimal`), with an accessible multi-slide lightbox inspector and copyable CLI inspect command.
- **FR-007 (Interactive Workflow Simulator):** Must allow users to enter a topic, pick a presentation type, pick a shipped structural template, choose an approximate slide count, and click `Generate`, stepping through the 4 stages with explicit front-end simulation disclosure, cancellation/reset support, keyboard-navigable 16:9 slide preview, and a copyable Stage 1 `DeckPlanSchema`-valid `plan.json` tab.
- **FR-008 (Quick Start, Installation & Truthful FAQ):** Must provide a copyable 3-step `#install` section (`git clone`, `npm run install:skill`, smoke-test + `extract-pptx` custom templates), an optional `.env` variables table, and an accessible 5-question FAQ aligned with `README.md` and `SKILL.md`.
- **FR-009 (Closing CTA & Minimal Footer):** Must render a high-contrast closing CTA (`Install the skill` + `View repository on GitHub`) and a minimal footer linking directly to the repository and skill documentation files.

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

1. Given a visitor loads `/` on desktop (`1440×900`), tablet (`768×1024`), or mobile (`390×844`), when the page finishes rendering, then all sections render with zero console/page/network errors, zero horizontal overflow, header right edge within viewport width, and all real PNG images loaded (`naturalWidth > 0`). (FR-001..FR-009, NFR-002)
2. Given a visitor selects a Hero template preset and submits the prompt, when `#demo` runs, then it steps through all 4 stages, displays explicit simulation disclosure, renders a keyboard-navigable 16:9 preview, and emits a Stage 1 `DeckPlanSchema`-valid `plan.json` passing `validatePlanAgainstTemplate()` with zero errors and zero warnings. (FR-002, FR-007, BR-002)
3. Given a visitor navigates `How it works` Steps `01`–`04` with keyboard `ArrowDown`/`ArrowUp`/`Home`/`End`, when each step activates, then focus tracks the active tab and the stage panel displays matching verified CLI/artifact output (`plan.json`, `template.css`, `qa_report.json` + PNG, `LayoutIR` + `.pptx`/Google Slides). (FR-004)
4. Given a visitor switches layout variants in `Capabilities` (`clean-minimal` layout IDs), real rendered data slides, or brand themes/fonts, when activated, then each visual preview updates cleanly. (FR-005)
5. Given a visitor filters the real PNG `Showcase` across all 5 template categories and opens the lightbox modal, when navigating slides and pressing `Escape`, then focus is trapped inside the dialog while open and restored cleanly on close. (FR-006)
6. Given automated content tests run, then every PNG in `web/public/slides/` is referenced (zero orphans), every advertised `layout_type` and `palettePreset` exists in `templates/*/template.json`, and zero placeholder brand names, lorem ipsum, fake testimonials, pricing tiers, or unsupported formats exist. (BR-001, FR-008)
7. Given `prefers-reduced-motion: reduce` is emulated in Playwright, when interactive controls run, then animations disable gracefully while all interactive controls remain functional. (NFR-003)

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

- **Assumption (updated per user direction):** The landing page introduces the open **`slide-generator` Agent Skill** (**Slide Generator**) directly using its official `assets/logo.svg`, real rendered slide outputs from `assets/templates/` & `assets/examples/`, real Quick Start CLI commands, and repository documentation links, authored in English to match the skill repository.
- **Assumption:** Tailwind CSS v4 (`@tailwindcss/postcss`) with Next.js 15 App Router, React 19, `framer-motion`, and `lucide-react` are installed inside `web/` with zero extraneous UI kits or heavy charting libraries.
- **Dependency:** Existing Playwright installation in the root repository is used for real-surface browser verification against the production Next.js server.
