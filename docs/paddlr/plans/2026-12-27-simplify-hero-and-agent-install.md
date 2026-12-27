---
task_id: "pdl-2026-12-27-01"
title: "Simplify Hero into clean 5-template overview, remove complex pipeline section, and add Claude/Codex/Auto-Agent install guides"
classification: 2
status: "in_progress"
playbook: "feature"
active_phase: "phase_4_implement"
done_predicate: "Hero removes prompt composer, preset chips, and scrollable 1-line install bar, presenting a clean 5-template visual overview directly beneath the headline/CTAs; HowItWorksSection (6-stage pipeline) is removed; InstallSection provides interactive tabs for Auto-Install via any Coding Agent prompt (with repo link), Claude Code, and Codex; web typecheck, lint, unit tests, production build, Playwright E2E + visual screenshot check (1440/768/390/reduced-motion), root npm test (25/25), and read-only diff review all pass"
created_at: "2026-12-27T18:36:00+07:00"
updated_at: "2026-12-27T18:36:00+07:00"
---

# Implementation Plan: Hero Template Overview Simplification & Multi-Agent Install Guide

- **Date:** 2026-12-27
- **Specification:** [2026-12-26-slideflow-landing-page.md](../specs/2026-12-26-slideflow-landing-page.md) (Rev 3)
- **ADR:** [ADR-0003](../decisions/0003-isolated-nextjs-landing-page-workspace.md)
- **Status:** in_progress

## 1. Objective & Scope

Apply direct user feedback to simplify the `slide-generator` landing page and make onboarding effortless across AI coding agents:
1. Remove the Hero prompt composer, quick-prompt chips, and horizontal-scrolling 1-line install bar shown in the user's screenshot.
2. Redesign the visual area immediately beneath the Hero headline and clean CTAs into a simple, scannable **5-template overview** (`Mission Brief`, `Neo-Tactile`, `Field Notes`, `Pastel Pop`, `Clean Minimal`) so visitors immediately grasp the visual breadth of the skill without technical clutter.
3. Remove the `6-STAGE DETERMINISTIC PIPELINE` section (`HowItWorksSection.tsx`, `content/workflow.ts`, and its nav/footer links) so the page stays approachable.
4. Upgrade `InstallSection.tsx` (`#install`) with interactive tabbed guides for **Ask a Coding Agent** (paste repo link + prompt for automatic installation), **Claude Code** (`.claude/skills/slide-generator` / `~/.claude/skills/slide-generator`), and **Codex** (`.agents/skills/slide-generator` / `~/.agents/skills/slide-generator`).

## 2. Throughput Checkpoint

- **Blocking first steps:** Remove `HowItWorksSection.tsx` & `workflow.ts` first (`principle-subtract-before-you-add`), then update `content/site.ts` & `content/install.ts` + tests.
- **Independent workstreams:**
  1. Hero template overview redesign (`HeroSection.tsx`, `content/site.ts`).
  2. Multi-agent Install tabs (`InstallSection.tsx`, `content/install.ts`).
  3. Navigation/page wiring & test updates (`Navbar.tsx`, `Footer.tsx`, `LandingPageClient.tsx`, `content.test.ts`).
- **Smallest safe decomposition:** Single clean feature commit verified end-to-end before review and push to PR #12.

## 3. Tasks

### Task 1: Subtract Pipeline Section & Update Spec/Plan
- [x] Step 1.1: Delete `web/src/components/sections/HowItWorksSection.tsx` and `web/src/content/workflow.ts`.
- [ ] Step 1.2: Update spec to Rev 3 and save this canonical plan.

### Task 2: Redesign Hero Template Overview & Multi-Agent Install Guide
- [ ] Step 2.1: Simplify `web/src/content/site.ts` (clean Hero CTAs, 5-template overview data using real PNGs, updated `NAV_ITEMS` and `FOOTER_CONTENT` without Pipeline link).
- [ ] Step 2.2: Rewrite `web/src/content/install.ts` with 3 interactive install methods (`Ask any Coding Agent` auto-install prompt with GitHub URL, `Claude Code`, and `Codex`) plus concise optional `.env` table.
- [ ] Step 2.3: Redesign `web/src/components/sections/HeroSection.tsx` (headline + subheadline + primary/secondary CTAs + clean 5-template visual overview with spotlight 16:9 PNG & clickable 5-template overview strip).
- [ ] Step 2.4: Upgrade `web/src/components/sections/InstallSection.tsx` with accessible roving-focus `role="tablist"` / `role="tabpanel"` tabs for `Ask a Coding Agent`, `Claude Code`, and `Codex` + 1-click Copy buttons.
- [ ] Step 2.5: Update `LandingPageClient.tsx` (remove `HowItWorksSection`) and `web/src/content/__tests__/content.test.ts`.

### Task 3: Verification, Visual QA, Review & Push
- [ ] Step 3.1: Run `npm --prefix web run typecheck && npm --prefix web run lint && npm --prefix web test && npm --prefix web run build`.
- [ ] Step 3.2: Run Playwright E2E + screenshot capture across `1440×900`, `768×1024`, `390×844`, and `prefers-reduced-motion: reduce`, visually inspect rendered Hero and Install screenshots via `read_file`, and confirm root `npm run typecheck && npm test` (`25/25 PASS`).
- [ ] Step 3.3: Run independent read-only code review, fix any Critical/Important findings, mark this plan `completed`, push to `feat/landing-page` (PR #12), and confirm clean dev server on `http://localhost:3000`.

## 4. Verification & Evidence

| Check | Command | Status | Evidence |
|---|---|---|---|
| Web typecheck, lint & build | `npm --prefix web run typecheck && npm --prefix web run lint && npm --prefix web run build` | *pending* | — |
| Web unit & asset tests | `npm --prefix web test` | *pending* | — |
| Live Playwright E2E + visual audit | Playwright vs `npm --prefix web run start` (`1440/768/390/reduced-motion`) | *pending* | — |
| Root non-regression check | `npm run typecheck && npm test` | *pending* | — |
| Independent code review | Read-only reviewer subagent | *pending* | — |
