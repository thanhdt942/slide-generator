---
task_id: "pdl-2026-12-27-02"
title: "Remove WHY SLIDE-GENERATOR section and add practical 3-workflow How to Use guide"
classification: 2
status: "in_progress"
playbook: "feature"
active_phase: "phase_4_implement"
done_predicate: "CapabilitiesSection (WHY SLIDE-GENERATOR) and content/capabilities.ts are deleted; HowToUseSection (#how-to-use) replaces it in page flow, nav, and footer with 3 interactive workflows (1: choose built-in template, 2: match an existing .pptx style for a new deck, 3: convert a .pptx into a reusable local template under ~/.slide-generator/templates/); web typecheck, lint, unit tests, production build, Playwright E2E + screenshot inspection (1440/768/390/reduced-motion), root npm test (25/25), and read-only diff review all pass"
created_at: "2026-12-27T18:58:00+07:00"
updated_at: "2026-12-27T18:58:00+07:00"
---

# Implementation Plan: Replace Capabilities with Practical 3-Workflow How to Use Guide

- **Date:** 2026-12-27
- **Specification:** [2026-12-26-slideflow-landing-page.md](../specs/2026-12-26-slideflow-landing-page.md) (Rev 4)
- **ADR:** [ADR-0003](../decisions/0003-isolated-nextjs-landing-page-workspace.md)
- **Status:** in_progress

## 1. Objective & Scope

Simplify the landing page narrative by removing the compiler/architecture-heavy `WHY SLIDE-GENERATOR` (`CapabilitiesSection`) block and replacing it with a crisp, user-centric **`How to use`** (`#how-to-use`) guide built around the 3 workflows users rely on day to day:
1. **Way 01 — Generate slides with a built-in template:** Specify one of the 5 built-in structural templates (`mission-brief`, `neo-tactile`, `field-notes`, `pastel-pop`, `clean-minimal`) and optional palette preset to turn any prompt or document into an editable `.pptx` / Google Slides deck.
2. **Way 02 — Match an existing `.pptx` file's style:** Drop a reference `.pptx` deck into the workspace so the agent extracts its colors, fonts, structure, and media via `scripts/templates.ts extract-pptx` and builds a brand-new deck matching that style.
3. **Way 03 — Turn a `.pptx` into a reusable local template:** Extract a `.pptx` once, scaffold an upgrade-safe local template under `~/.slide-generator/templates/<kebab-id>/` (`template.json`, `style.css`, `GUIDE.md`, `assets/`) via `scripts/templates.ts init` and `check`, then reuse it by name across every future deck.

## 2. Throughput Checkpoint

- **Blocking first steps:** Subtract `CapabilitiesSection.tsx` and `web/src/content/capabilities.ts` first (`principle-subtract-before-you-add`).
- **Independent workstreams:**
  1. Pure content module `web/src/content/how-to-use.ts` + updated `web/src/content/site.ts` nav/footer links.
  2. Accessible interactive `web/src/components/sections/HowToUseSection.tsx` with roving-focus `role="tablist"`, stable `aria-controls="how-to-use-panel"`, copyable agent prompts (`whitespace-pre-wrap`), and tailored visual mockups for all 3 workflows.
  3. Wiring in `LandingPageClient.tsx` + updated unit tests (`content.test.ts`) + Playwright verification script.

## 3. Tasks

### Task 1: Subtract Capabilities & Update Spec/Plan
- [x] Step 1.1: Update spec to Rev 4 and author this canonical plan.
- [ ] Step 1.2: Delete `web/src/components/sections/CapabilitiesSection.tsx` and `web/src/content/capabilities.ts`.

### Task 2: Build Practical 3-Workflow How to Use Section
- [ ] Step 2.1: Author `web/src/content/how-to-use.ts` with truthful prompts, CLI references (`extract-pptx`, `init`, `check`), local template folder structure (`~/.slide-generator/templates/<slug>/`), and real PNG preview paths.
- [ ] Step 2.2: Build `web/src/components/sections/HowToUseSection.tsx` with 3-card interactive workflow selector, keyboard navigation, copyable prompts, and bespoke visual previews for Ways 01, 02, and 03.
- [ ] Step 2.3: Update `web/src/content/site.ts` (`NAV_ITEMS` & `FOOTER_CONTENT.navigation` -> `How to use` `#how-to-use`), `web/src/components/LandingPageClient.tsx`, and `web/src/content/__tests__/content.test.ts`.

### Task 3: Verify, Inspect Screenshots, Review & Ship
- [ ] Step 3.1: Stop running dev server cleanly before production build, then run `npm --prefix web run typecheck && npm --prefix web run lint && npm --prefix web test && npm --prefix web run build`.
- [ ] Step 3.2: Run Playwright E2E + screenshot audit across `1440×900`, `768×1024`, `390×844`, and `prefers-reduced-motion: reduce`, visually inspect rendered screenshots for all 3 How to Use workflows, and verify root `npm run typecheck && npm test` (`25/25 PASS`).
- [ ] Step 3.3: Run independent read-only code review, fix any findings, mark this plan `completed`, push to `feat/landing-page` (PR #12), and restart clean dev server on `http://localhost:3000`.

## 4. Verification & Evidence

| Check | Command | Status | Evidence |
|---|---|---|---|
| Web typecheck & lint | `npm --prefix web run typecheck && npm --prefix web run lint` | *pending* | — |
| Web unit & asset tests | `npm --prefix web test` | *pending* | — |
| Web production build | `npm --prefix web run build` | *pending* | — |
| Live Playwright E2E + visual audit | Playwright vs `npm --prefix web run start` (`1440/768/390/reduced-motion`) | *pending* | — |
| Root non-regression check | `npm run typecheck && npm test` | *pending* | — |
| Independent code review | Read-only reviewer subagent | *pending* | — |
