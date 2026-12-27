---
task_id: "pdl-2026-12-27-01"
title: "Simplify Hero into clean 5-template overview, remove complex pipeline section, and add Claude/Codex/Auto-Agent install guides"
classification: 2
status: "completed"
playbook: "feature"
active_phase: "completed"
done_predicate: "Hero removes prompt composer, preset chips, and scrollable 1-line install bar, presenting a clean 5-template visual overview directly beneath the headline/CTAs; HowItWorksSection (6-stage pipeline) is removed; InstallSection provides interactive tabs for Auto-Install via any Coding Agent prompt (with repo link), Claude Code, and Codex; web typecheck, lint, unit tests, production build, Playwright E2E + visual screenshot check (1440/768/390/reduced-motion), root npm test (25/25), and read-only diff review all pass"
created_at: "2026-12-27T18:36:00+07:00"
updated_at: "2026-12-27T18:52:00+07:00"
---

# Implementation Plan: Hero Template Overview Simplification & Multi-Agent Install Guide

- **Date:** 2026-12-27
- **Specification:** [2026-12-26-slideflow-landing-page.md](../specs/2026-12-26-slideflow-landing-page.md) (Rev 3)
- **ADR:** [ADR-0003](../decisions/0003-isolated-nextjs-landing-page-workspace.md)
- **Status:** completed

## 1. Objective & Scope

Apply direct user feedback to simplify the `slide-generator` landing page and make onboarding effortless across AI coding agents:
1. Remove the Hero prompt composer, quick-prompt chips, and horizontal-scrolling 1-line install bar shown in the user's screenshot.
2. Redesign the visual area immediately beneath the Hero headline and clean CTAs into a simple, scannable **5-template overview** (`Mission Brief`, `Neo-Tactile`, `Field Notes`, `Pastel Pop`, `Clean Minimal`) visible above the fold on desktop with a two-column spotlight preview directly below the strip.
3. Remove the `6-STAGE DETERMINISTIC PIPELINE` section (`HowItWorksSection.tsx`, `content/workflow.ts`, and its nav/footer links) so the page stays approachable.
4. Upgrade `InstallSection.tsx` (`#install`) with interactive tabbed guides for **Ask a Coding Agent** (paste repo link + prompt for automatic installation), **Claude Code** (`Global` / `Project` scope toggle), and **Codex** (`User-wide` / `Project` scope toggle), ensuring every copyable script is 100% runnable with zero placeholder paths and installs runtime packages + Playwright Chromium inside the target skill directory.

## 2. Throughput Checkpoint

- **Blocking first steps:** Remove `HowItWorksSection.tsx` & `workflow.ts` first (`principle-subtract-before-you-add`), then update `content/site.ts` & `content/install.ts` + tests.
- **Independent workstreams:**
  1. Hero template overview redesign (`HeroSection.tsx`, `content/site.ts`).
  2. Multi-agent Install tabs with Global/Project scope switches (`InstallSection.tsx`, `content/install.ts`).
  3. Navigation/page wiring, ARIA IDREF fixes, dead-code cleanup, spec sync & test updates (`Navbar.tsx`, `FaqSection.tsx`, `InteractiveDemoSection.tsx`, `LandingPageClient.tsx`, `globals.css`, `content.test.ts`).
- **Smallest safe decomposition:** Shipped cleanly on `feat/landing-page` (PR #12), independently reviewed, all Critical/Important/Optional review findings resolved and re-verified.

## 3. Tasks

### Task 1: Subtract Pipeline Section & Update Spec/Plan
- [x] Step 1.1: Delete `web/src/components/sections/HowItWorksSection.tsx` and `web/src/content/workflow.ts`.
- [x] Step 1.2: Update spec to Rev 3 and save this canonical plan.

### Task 2: Redesign Hero Template Overview & Multi-Agent Install Guide
- [x] Step 2.1: Simplify `web/src/content/site.ts` (clean Hero CTAs, 5-template overview data using real PNGs, updated `NAV_ITEMS` and `FOOTER_CONTENT` without Pipeline link).
- [x] Step 2.2: Rewrite `web/src/content/install.ts` with 3 interactive install methods (`Ask a Coding Agent` auto-install prompt with GitHub URL, `Claude Code` Global/Project, and `Codex` User-wide/Project) plus concise optional `.env` table.
- [x] Step 2.3: Redesign `web/src/components/sections/HeroSection.tsx` (headline + subheadline + semantic `#install`/`#showcase` links + top 5-template thumbnail strip visible above the fold + two-column 16:9 spotlight preview with clickable sample slides).
- [x] Step 2.4: Upgrade `web/src/components/sections/InstallSection.tsx` with accessible roving-focus `role="tablist"` / stable `role="tabpanel"` tabs for `Ask a Coding Agent`, `Claude Code`, and `Codex`, Global/Project scope switchers, and 1-click Copy buttons.
- [x] Step 2.5: Update `LandingPageClient.tsx` (remove `HowItWorksSection`), clean up `Navbar.tsx` / `FaqSection.tsx` `aria-controls`, remove unused props/CSS, and strengthen `web/src/content/__tests__/content.test.ts`.

### Task 3: Verification, Visual QA, Review & Push
- [x] Step 3.1: Run `npm --prefix web run typecheck && npm --prefix web run lint && npm --prefix web test && npm --prefix web run build`.
- [x] Step 3.2: Run Playwright E2E + screenshot capture across `1440×900`, `768×1024`, `390×844`, and `prefers-reduced-motion: reduce`, visually inspect all rendered Hero and Install screenshots via `read_file`, verify standalone `npx -y tsx scripts/install-skill.ts --target ...`, and confirm root `npm run typecheck && npm test` (`25/25 PASS`).
- [x] Step 3.3: Run independent read-only code review (`84392129-ff9d-4cb6-bde1-1a976a99b37a`), fix 1 Critical + 2 Important + 4 Optional findings, re-run full verification suite, mark this plan `completed`, push to `feat/landing-page` (PR #12), and confirm clean dev server on `http://localhost:3000`.

## 4. Verification & Evidence

| Check | Command | Status | Evidence |
|---|---|---|---|
| Web typecheck & lint | `npm --prefix web run typecheck && npm --prefix web run lint` | `PASS` | `tsc --noEmit` & `eslint src` exited 0 with zero errors/warnings |
| Web unit & asset tests | `npm --prefix web test` | `PASS` | `tests 9, pass 9, fail 0` (`119.46ms`) — zero orphan PNGs across all 39 slides, manifest layout parity, zero placeholder paths in install scripts |
| Web production build | `npm --prefix web run build` | `PASS` | Next.js 15.5.31 static build succeeded in `1791ms` (Route `/` `86.4 kB`, First Load JS `190 kB`, 0 warnings) |
| Standalone `install-skill.ts` check | `git archive HEAD -> TMP_SRC && npx -y tsx scripts/install-skill.ts --target TMP_TGT/slide-generator --no-fonts` | `PASS` | Copied 42 runtime files (`SKILL.md`, `package.json`, templates, scripts) with zero `node_modules` in temp clone |
| Live Playwright E2E + visual audit | `node .../verify-landing-v3.mjs` vs `npm --prefix web run start` (`1440×900`, `768×1024`, `390×844`, `reducedMotion: reduce`) | `PASS` | `PLAYWRIGHT_V3_E2E_ALL_PASS` — 0 console/page/network errors, 0 overflow, 0 dangling `aria-controls` IDREFs, Global/Project scope switches & 5-template Hero tabs verified + all screenshots visually inspected |
| Root non-regression check | `npm run typecheck && npm test` | `PASS` | `tsc --noEmit` PASS; `tests 25, pass 25, fail 0` (`18396.72ms`) |
| Independent code review | Read-only reviewer subagent (`84392129-ff9d-4cb6-bde1-1a976a99b37a`) | `PASS` | Reported 1 Critical (uncommented dual options + missing target `npm install`), 2 Important (dangling `aria-controls` IDREFs, stale spec sections), 4 Optional/Nits — all resolved and re-verified |
