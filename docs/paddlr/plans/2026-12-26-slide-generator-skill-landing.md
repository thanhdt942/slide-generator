---
task_id: "pdl-2026-12-26-02"
title: "Refocus landing page directly on the open slide-generator Agent Skill with real rendered slide previews and quick-start install"
classification: 2
status: "completed"
playbook: "feature"
active_phase: "completed"
done_predicate: "Landing page introduces the real slide-generator Agent Skill (official logo, real rendered slide PNG gallery from assets/, 6-stage HTML->Playwright->LayoutIR->PPTX/Slides workflow, copyable Quick Start install commands, interactive layout/brand/demo playgrounds, truthful FAQ); web typecheck, lint, unit tests, production build, live Playwright E2E + screenshot inspection (1440/768/390/reduced-motion), root npm test (25/25), and independent code review all pass with zero Critical/Important findings"
created_at: "2026-12-26T16:55:00+07:00"
updated_at: "2026-12-26T17:12:00+07:00"
---

# Implementation Plan: `slide-generator` Agent Skill Landing Page Reposition

- **Date:** 2026-12-26
- **Specification:** [2026-12-26-slideflow-landing-page.md](../specs/2026-12-26-slideflow-landing-page.md) (updated for real `slide-generator` Agent Skill positioning)
- **ADR:** [ADR-0003](../decisions/0003-isolated-nextjs-landing-page-workspace.md) (unchanged — isolated `web/` workspace)
- **Status:** completed

## 1. Objective & Scope

Transform the `web/` landing page from the placeholder `"SlideFlow AI"` SaaS framing into an authentic, product-led showcase for the actual **`slide-generator` Agent Skill**:
- Replace placeholder branding/logo/contact email with **Slide Generator** (`slide-generator`), its official `assets/logo.svg`, real tagline (*"Design in HTML/CSS. Verify in Playwright. Ship Editable Slides."*), and real GitHub repository documentation links.
- Copy the repository's 39 real 2× Retina rendered slide PNGs (`assets/templates/*.png` and `assets/examples/observability-microservices-*.png`) into `web/public/slides/` so the Hero Studio preview, Capabilities data-viz previews, and Template Showcase Gallery display **actual presentations produced by the skill**.
- Keep interactive live `SlideFrame16x9` previews where real-time dynamic switching adds value (Layout Switcher, Brand Theme Studio, and Interactive Demo) alongside the real PNG gallery.
- Add a dedicated copyable **Quick Start & Install** section (`#install`) documenting `git clone`, `npm run install:skill`, `scripts/templates.ts` local custom template commands, and optional `.env` variables.

## 2. Throughput Checkpoint

- **Blocking first steps:** Copy real assets (`web/public/logo.svg`, `web/public/slides/*.png`) and update `web/src/content/*` + honesty tests before updating UI sections.
- **Independent workstreams:**
  1. Assets + content data layer (`web/public/`, `web/src/content/*`, `web/src/content/__tests__/content.test.ts`, `web/src/app/layout.tsx`).
  2. Top sections (`LogoMark.tsx`, `Navbar.tsx`, `HeroSection.tsx`, `HowItWorksSection.tsx`, `CapabilitiesSection.tsx`).
  3. Bottom sections (`ShowcaseSection.tsx` real PNG gallery + lightbox, `InteractiveDemoSection.tsx`, new `InstallSection.tsx`, `FaqSection.tsx`, `FinalCtaSection.tsx`, `Footer.tsx`, `LandingPageClient.tsx`).
- **Shared mutable state:** `web/src/content/site.ts` and `web/src/components/LandingPageClient.tsx` edited sequentially.
- **Smallest safe decomposition:** 4 verified commits on `feat/landing-page` updating PR #12.

## 3. Tasks

### Task 1: Spec Update, Fresh Plan & Real Asset Sync
- [x] Step 1.1: Inspect `assets/logo.svg`, all 39 rendered slide PNGs in `assets/templates/` and `assets/examples/`, and updated `README.md`.
- [x] Step 1.2: Copy `assets/logo.svg` and 39 real PNGs into `web/public/`, update spec & save this fresh plan.

### Task 2: Skill-Authentic Content Modules & Honesty Tests
- [x] Step 2.1: Rewrite `web/src/content/{site,workflow,capabilities,showcase,faq}.ts` + add `web/src/content/install.ts` grounded 100% in `slide-generator` (`SKILL.md`, 6-stage pipeline, 5 built-in templates, 9 palettes, local custom templates, offline `.pptx` + Google Slides, real `web/public/slides/*.png` asset paths).
- [x] Step 2.2: Update `web/src/content/__tests__/content.test.ts` to assert every referenced `/slides/*.png` and `/logo.svg` file physically exists on disk in `web/public/`, zero placeholder `SlideFlow AI` / `slideflow-ai.example` leaks, and zero fake claims.
- [x] Step 2.3: Run `npm --prefix web test` and confirm PASS.

### Task 3: Update Sections & Add Quick-Start Install Experience
- [x] Step 3.1: Update `LogoMark.tsx`, `layout.tsx`, `Navbar.tsx`, `HeroSection.tsx` (real rendered PNG slides in Hero Agent Studio + 1-line copyable install snippet + quick skill prompts), `HowItWorksSection.tsx` (6-stage CLI/artifact workflow mapped into 4 clear steps), and `CapabilitiesSection.tsx` (real rendered PNG showcase inside Data Viz + interactive HTML/CSS Layout Switcher + Brand & Local Custom Template Studio).
- [x] Step 3.2: Upgrade `ShowcaseSection.tsx` to display all real rendered `slide-generator` template & example decks (`next/image` with multi-slide 3–6 slide lightbox + CLI inspect command copy), add `InstallSection.tsx` (`#install` with copyable bash commands & env table), and align `InteractiveDemoSection.tsx`, `FaqSection.tsx`, `FinalCtaSection.tsx`, `Footer.tsx`, and `LandingPageClient.tsx`.
- [x] Step 3.3: Run `npm --prefix web run typecheck && npm --prefix web run lint && npm --prefix web test && npm --prefix web run build` and commit.

### Task 4: Live Playwright QA, Visual Inspection, Code Review & PR Update
- [x] Step 4.1: Update and run Playwright E2E script against `npm --prefix web run start` across `1440×900`, `768×1024`, `390×844`, and `prefers-reduced-motion: reduce` (verifying all `<img>` assets load with `naturalWidth > 0`, copy buttons, modal navigation, demo 4-stage run + `plan.json`, zero console errors, zero horizontal overflow).
- [x] Step 4.2: Visually inspect rendered desktop, tablet, and mobile screenshots via `read_file` and fix any visual issues.
- [x] Step 4.3: Run root `npm run typecheck && npm test` (`25/25 PASS`) and dispatch independent read-only code review on the new commit range; address any Critical/Important findings.
- [x] Step 4.4: Mark this plan `completed` with verbatim verification evidence, push to `feat/landing-page`, and verify the live dev server is running cleanly at `http://localhost:3000`.

## 4. Verification & Evidence

| Check | Command | Status | Evidence |
|---|---|---|---|
| Web typecheck, lint & build | `npm --prefix web run typecheck && npm --prefix web run lint && npm --prefix web run build` | **PASS** | Exit 0 (`tsc --noEmit`, `eslint src` 0 errors/0 warnings, Next.js 15.5.31 static prerender in 2.0s, `/` 90.7 kB / 194 kB First Load JS) |
| Web unit, asset-existence & contract tests | `npm --prefix web test` | **PASS** | Exit 0 (`tests 9, pass 9, fail 0`, 128.66ms — zero orphaned PNGs across all 39 slides, every layout ID / 9 palette presets / `qa_report.json` / `extract-dom.ts` CLI flags verified against real `templates/*/template.json` manifests, zero placeholder brand/lorem/fake claims) |
| Live Playwright E2E + visual audit | `verify-landing-v2.mjs` vs `npm --prefix web run start` (`1440×900`, `768×1024`, `390×844`, `prefers-reduced-motion: reduce`) | **PASS** | Exit 0 (`PLAYWRIGHT_V2_E2E_ALL_PASS` — all hero & showcase PNGs `naturalWidth > 0`, zero console/page/network errors, zero horizontal overflow, tablet `headerClip <= 0`, zero `SlideFlow` leaks; screenshots inspected visually across all viewports) |
| Root non-regression check | `npm run typecheck && npm test` | **PASS** | Exit 0 (`tsc --noEmit`; `tests 25, pass 25, fail 0`, 18764.84ms) |
| Independent code review | Read-only reviewer subagent (`88d54c8..a4e0df1`) | **PASS** | 0 Critical, 6 Important findings + optional nits — all 6 Important findings (Chromium install step, factual `agentSummary`, `clean-minimal` `horizontal_timeline`, real `QaReportSchema` + `extract-dom` flags, 9th `swiss-modern` preset, `lg:` tablet navbar breakpoint, `CopyButton` timer/fallback/live region, Hero `tabpanel` ARIA, reverse-orphan & manifest parity tests) and optional nits fixed and re-verified green |
