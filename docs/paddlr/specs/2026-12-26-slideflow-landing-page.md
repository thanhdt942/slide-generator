# Slide Generator Agent Skill Landing Page Specification

**Status:** Draft (Rev 4 — Replaced technical Capabilities section with practical 3-workflow How to Use guide)
**Last updated:** 2026-12-27
**Related:** [ADR-0001](../decisions/0001-separate-templates-from-palettes.md), [ADR-0002](../decisions/0002-layered-local-template-registry.md), [ADR-0003](../decisions/0003-isolated-nextjs-landing-page-workspace.md), [SKILL.md](../../../SKILL.md), [README.md](../../../README.md)

## 1. Overview

Build a modern, product-led landing page introducing the open **`slide-generator` Agent Skill** (**Slide Generator** — *"Design in HTML/CSS. Verify in Playwright. Ship Editable Slides."*). Adapts the visual rhythm, spacing, typography discipline, and interactive product storytelling of `https://myclaw.ai/features/ai-website-builder` into a warm off-white, dark charcoal, and electric-indigo showcase featuring the skill's real logo, real 2× Retina rendered slide PNG outputs, a practical 3-workflow usage guide, copyable multi-agent installation scripts, and a cleanly decoupled simulated workflow demo.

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
  1. Sticky minimal navigation bar (`Slide Generator` with official `assets/logo.svg`, `How to use`, `Templates`, `Demo`, `Install`, `FAQ`, GitHub link, and primary CTA `Install skill`) with accessible mobile/tablet drawer below `lg`.
  2. Clean Hero section (*"Design in HTML/CSS. Ship editable slides."*, concise subheadline, primary `Install the skill` and secondary `Browse all templates` anchor CTAs, and a simple, uncluttered **5-template visual overview** showcasing real rendered PNG previews for `Mission Brief`, `Neo-Tactile`, `Field Notes`, `Pastel Pop`, and `Clean Minimal`).
  3. Practical 3-workflow `How to use` section (`#how-to-use`) replacing the technical Capabilities chapters, demonstrating the 3 core real-world workflows with copyable prompts and interactive previews: (1) generate slides with a chosen built-in template, (2) supply an existing `.pptx` file to match its style for a new deck, and (3) convert a `.pptx` file into a reusable local template under `~/.slide-generator/templates/` validated via `templates.ts check`.
  4. Filterable `Template & Deck Showcase` gallery displaying all 39 real rendered slide PNGs across all shipped templates (`Neo-Tactile`, `Field Notes`, `Mission Brief`, `Pastel Pop`, and `Clean Minimal` presets) with multi-slide lightbox inspection and copyable CLI inspect command.
  5. Front-end `Interactive Demo` simulating outline and slide preview generation with explicit simulation disclosure, cancellation/reset support, keyboard-navigable 16:9 preview, and real `DeckPlanSchema`-valid `plan.json` inspector.
  6. Tabbed `Quick Start & Installation` section (`#install`) supporting three installation paths: **Ask a Coding Agent** (paste GitHub URL + prompt so any agent installs automatically), **Claude Code**, and **Codex**, plus an optional `.env` variables table.
  7. Asymmetric 2-column `FAQ` accordion covering 5 truthful questions about `slide-generator`.
  8. High-impact `Final CTA` and minimal `Footer` linking directly to the repository and skill documentation files.
- Strict separation of marketing copy/content (`web/src/content/`) from generation logic (`web/src/lib/generation/`) and React UI components (`web/src/components/`).
- Automated unit tests for generation domain contracts, state machine, mock provider, and content honesty invariants, plus Playwright live browser verification across desktop, tablet, mobile, and `prefers-reduced-motion`.

### Non-goals
- Connecting a live LLM backend, server-side file upload storage, user authentication, billing/pricing tiers, or live server-side `.pptx` / Google Slides compilation in this iteration.
- Modifying the existing `slide-generator` CLI scripts, JSON schemas, templates, or `.agents/skills/slide-generator` installation payload.
- Copying any branding, copy, illustrations, or assets from `myclaw.ai`.

## 5. Users & Scenarios

- **Developer or founder evaluating the skill:** Scans all 5 built-in templates directly beneath the Hero headline (`Mission Brief`, `Neo-Tactile`, `Field Notes`, `Pastel Pop`, `Clean Minimal`), clicks through 3 real rendered sample slides per style, then jumps to `#install` to paste the auto-install prompt into their coding agent.
- **Consultant or product lead choosing a workflow:** Opens `#how-to-use` to compare the 3 practical usage modes (picking a built-in template, copying an existing `.pptx` deck's style for a one-off deck, or converting a `.pptx` into a permanent local template under `~/.slide-generator/templates/`), copies the ready-to-use prompt, and filters the 39-slide PNG `Showcase` gallery across all 5 template categories.
- **Team onboarding Claude Code or Codex:** Opens `#install`, switches between `Ask a Coding Agent`, `Claude Code` (`Global` / `Project`), and `Codex` (`User-wide` / `Project`), and copies a 100% runnable script or prompt with zero placeholder paths.
- **Engineer integrating the real skill later:** Inspects `web/src/lib/generation/provider.ts` and replaces `MockSlideGenerationProvider` with an API route wrapping `scripts/templates.ts`, `qa-screenshot.ts`, `extract-dom.ts`, and `compile-pptx.ts`.

## 6. Requirements

### Functional Requirements
- **FR-001 (Sticky Navigation):** Must render a sticky top navigation bar with the official `Slide Generator` logo (`/logo.svg`), `Agent Skill` badge, links to `How to use`, `Templates`, `Demo`, `Install`, `FAQ`, GitHub link, and a primary `Install skill` CTA scrolling to `#install`; must provide an accessible drawer below `lg`.
- **FR-002 (Clean Hero & CTAs):** Must render the headline `Design in HTML/CSS. Ship editable slides.`, concise Agent Skill subheadline, and semantic primary (`Install the skill` -> `#install`) + secondary (`Browse all templates` -> `#showcase`) links without a prompt input box or scrollable CLI bar cluttering the hero.
- **FR-003 (Simple 5-Template Overview):** Must render a clean, scannable overview of all 5 built-in templates (`Mission Brief`, `Neo-Tactile`, `Field Notes`, `Pastel Pop`, `Clean Minimal`) directly below the Hero CTAs using real rendered slide PNGs, allowing visitors to inspect each template's visual style and sample slides with a single click and jump to the full gallery.
- **FR-004 (3-Workflow How to Use Guide):** Must render an interactive `#how-to-use` section presenting the 3 primary user workflows with copyable agent prompts and purpose-built visual diagrams: (1) generate slides by specifying a built-in template, (2) supply a reference `.pptx` file so the agent matches its style to build a new deck (`extract-pptx`), and (3) convert a `.pptx` file into an upgrade-safe reusable local template (`~/.slide-generator/templates/<slug>/`, `templates.ts init` + `check`). Must NOT render the removed technical `WHY SLIDE-GENERATOR` (`CapabilitiesSection`) chapters.
- **FR-005 (Real Rendered Template & Deck Showcase):** Must display all 39 real rendered slide PNGs grouped across 9 decks and filterable by all 5 built-in templates (`All`, `Neo-Tactile`, `Field Notes`, `Mission Brief`, `Pastel Pop`, `Clean Minimal`), with an accessible multi-slide lightbox inspector and copyable CLI inspect command.
- **FR-006 (Interactive Workflow Simulator):** Must allow users to enter a topic, pick a presentation type, pick a shipped structural template, choose an approximate slide count, and click `Generate`, stepping through the 4 stages with explicit front-end simulation disclosure, cancellation/reset support, keyboard-navigable 16:9 slide preview, and a copyable Stage 1 `DeckPlanSchema`-valid `plan.json` tab.
- **FR-007 (Multi-Agent Install Guide & Truthful FAQ):** Must provide an accessible tabbed `#install` section with copyable, runnable guides for (1) **Ask a Coding Agent** (paste GitHub URL + prompt so any coding agent installs automatically), (2) **Claude Code** (`Global` & `Project` scopes), and (3) **Codex** (`User-wide` & `Project` scopes) including target dependency setup and Playwright Chromium, plus an optional `.env` variables table and a 5-question FAQ aligned with `README.md` and `SKILL.md`.
- **FR-008 (Closing CTA & Minimal Footer):** Must render a high-contrast closing CTA (`Install the skill` + `View repository on GitHub`) and a minimal footer linking directly to the repository and skill documentation files.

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

- **Initial state:** Page opens on the clean Hero headline, two primary/secondary anchor CTAs (`Install the skill` and `Browse all templates`), and the 5-template visual thumbnail strip visible above the fold on desktop, with the spotlight preview defaulting to `Mission Brief` (`midnight-signal`) and 3 clickable real rendered sample slides.
- **Showcase-to-Demo handoff:** Clicking `Simulate this style in demo` inside the `Showcase` deck lightbox populates `#demo` with a matching topic, presentation type, and structural template, smoothly scrolls to `#demo`, and starts a simulated generation run.
- **Demo states:**
  - `idle`: Ready with sensible defaults and clear `Front-end preview simulation` indicator.
  - `validation_error`: Inline accessible message when the user submits an empty or whitespace-only topic (kept concise, clears immediately on edit).
  - `running`: Shows active stage `1..4` with elapsed progress bar, stage status checkmarks, and a `Cancel` button that aborts via `AbortController`.
  - `cancelled`: Cleanly returns to editable form with non-alarmist confirmation and instant re-run capability.
  - `ready`: Displays multi-slide 16:9 deck canvas, slide thumbnails, Prev/Next + keyboard navigation, layout/template metadata, collapsible `plan.json` preview tab, and explicit simulation notice.
  - `error`: Recoverable alert with `Try again` button if a future real provider throws.

## 8. Acceptance Criteria

1. Given a visitor loads `/` on desktop (`1440×900`), tablet (`768×1024`), or mobile (`390×844`), when the page finishes rendering, then all sections render with zero console/page/network errors, zero horizontal overflow, header right edge within viewport width, zero dangling `aria-controls` IDREFs, and all real PNG images loaded (`naturalWidth > 0`). (FR-001..FR-008, NFR-002)
2. Given a visitor views the Hero section, then no prompt composer box or horizontal-scrolling CLI bar appears; all 5 template overview cards (`Mission Brief`, `Neo-Tactile`, `Field Notes`, `Pastel Pop`, `Clean Minimal`) are immediately scannable and update the spotlight preview smoothly on click or keyboard navigation. (FR-002, FR-003)
3. Given a visitor navigates to `#install`, when switching between `Ask a Coding Agent`, `Claude Code` (`Global` / `Project`), and `Codex` (`User-wide` / `Project`), then each tab renders 100% runnable, placeholder-free installation commands or prompts including target dependency installation and Playwright Chromium setup. (FR-007)
4. Given a visitor navigates to `#how-to-use`, when switching between all 3 workflows (`Pick a built-in template`, `Match an existing .pptx`, `Save .pptx as a local template`) via click or ArrowLeft/ArrowRight, then each panel displays truthful CLI/path references (`extract-pptx`, `init`, `check`, `~/.slide-generator/templates/`), a copyable prompt with zero horizontal overflow, and an accurate visual preview, while `#capabilities` / `WHY SLIDE-GENERATOR` is absent from the DOM. (FR-004)
5. Given a visitor filters the real PNG `Showcase` across all 5 template categories and opens the lightbox modal, when navigating slides and pressing `Escape`, then focus is trapped inside the dialog while open and restored cleanly on close. (FR-005)
6. Given automated content tests run, then every PNG in `web/public/slides/` is referenced (zero orphans), every advertised `layout_type` and `palettePreset` exists in `templates/*/template.json`, and zero placeholder brand names, lorem ipsum, fake testimonials, pricing tiers, or unsupported formats exist. (BR-001, FR-007)
7. Given `prefers-reduced-motion: reduce` is emulated in Playwright, when interactive controls run, then animations disable gracefully while all interactive controls remain functional. (NFR-003)

## 9. Edge Cases & Error Handling

- **Empty/whitespace topic:** Submitting an empty or whitespace-only topic in `#demo` displays an inline accessible alert without calling the provider and clears immediately on edit.
- **Rapid re-submission / mid-flight cancel:** Starting a new generation while one is running aborts the prior `AbortController` so stale stage events cannot corrupt the new run's state.
- **Long topics (> 200 chars):** Truncated cleanly in generated cover headlines and badges while preserved in full inside the prompt brief metadata.
- **Small mobile screens (`390px`):** Multi-pane mockups stack cleanly; filter rails scroll smoothly within their own container without pushing page width; interactive slide previews preserve `aspect-video` proportions cleanly.

## 10. Confirmed Technical Decisions & Design Choices

- **Decision (Escalated to ADR-0003):** Host the Next.js landing page in an isolated `web/` directory with its own `package.json` and `tsconfig.json`.
  - **Rationale:** Keeps root `package.json` and `install-skill.ts` untouched and avoids mixing Next.js JSX/bundler resolution with the skill's strict `NodeNext` CLI scripts.
  - **Declined Alternatives:** Mixing Next.js dependencies into root `package.json`; building a static Vite SPA without Next.js App Router SEO and future Route Handler support.
- **Decision:** Pair real 2× Retina rendered PNG outputs (`next/image` in Hero template overview, How to Use workflows, and Showcase gallery) with token-driven `SlideFrame16x9` HTML/CSS + SVG previews for dynamic simulation rendering (Interactive Demo).
  - **Rationale:** Visitors see authentic compiled slide aesthetics immediately across the Hero, How to Use workflows, and Showcase while still being able to explore interactive simulated deck previews in `#demo`.
  - **Declined Alternatives:** Pure mockups everywhere (less authentic than real compiled PNGs) or static PNGs everywhere (cannot dynamically adapt to user demo prompts, palette switches, or layout swaps).
- **Decision:** Model interactive generation via a pure reducer (`web/src/lib/generation/reducer.ts`) + async `SlideGenerationProvider` interface (`web/src/lib/generation/provider.ts`).
  - **Rationale:** Makes illegal UI states unrepresentable (`principle-model-the-domain`), guarantees deterministic unit testability without DOM mocks, and keeps future integration with the real Slide Generator skill a single provider swap.

## 11. Assumptions, Dependencies & Open Questions

- **Assumption (updated per user direction):** The landing page introduces the open **`slide-generator` Agent Skill** (**Slide Generator**) directly using its official `assets/logo.svg`, real rendered slide outputs from `assets/templates/` & `assets/examples/`, real Quick Start CLI commands, and repository documentation links, authored in English to match the skill repository.
- **Assumption:** Tailwind CSS v4 (`@tailwindcss/postcss`) with Next.js 15 App Router, React 19, `framer-motion`, and `lucide-react` are installed inside `web/` with zero extraneous UI kits or heavy charting libraries.
- **Dependency:** Existing Playwright installation in the root repository is used for real-surface browser verification against the production Next.js server.
