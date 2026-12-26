---
task_id: "pdl-2026-12-26-01"
title: "Build SlideFlow AI landing page and interactive slide generator demo"
classification: 3
status: "completed"
playbook: "feature"
active_phase: "completed"
done_predicate: "Root npm run typecheck and npm test pass unchanged; web/ passes npm --prefix web run typecheck, lint, test, and production build; Playwright E2E + visual inspection against running production Next.js server passes across 1440x900, 768x1024, 390x844, and prefers-reduced-motion with zero console errors and zero horizontal overflow; sync-docs and read-only code-review pass with zero Critical/Important findings"
created_at: "2026-12-26T16:15:00+07:00"
updated_at: "2026-12-26T16:47:00+07:00"
---

# SlideFlow AI Landing Page Implementation Plan

> **Execution:** Implement this plan task-by-task in the current session on branch `feat/landing-page`. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a launch-ready, responsive Next.js landing page (`web/`) for the AI-powered Slide Generator skill (`SlideFlow AI`), adapting `myclaw.ai/features/ai-website-builder`'s product-led storytelling into a warm off-white, electric-indigo presentation SaaS experience with interactive mockups and a cleanly decoupled simulated generation engine.

**Architecture:** Isolate the web app in `web/` (ADR-0003) with three strict internal boundaries: pure marketing/showcase data in `web/src/content/`, pure TypeScript generation domain + state machine + `SlideGenerationProvider` contract in `web/src/lib/generation/`, and modular Server/Client React components in `web/src/components/`.

**Tech Stack:** Next.js (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Framer Motion, Lucide React, Node test runner + `tsx` for domain unit tests, Playwright for real-browser verification.

**Key Decisions:**
- Isolated `web/` workspace (ADR-0003) keeps root `package.json`, `tsconfig.json`, and `scripts/install-skill.ts` untouched.
- Token-driven HTML/CSS + SVG `SlideFrame16x9` previews enable live layout, palette, and font switching across Hero Studio, Feature 2, Feature 4, Showcase, and Interactive Demo.
- Pure reducer + `SlideGenerationProvider` interface make illegal demo states unrepresentable and keep real skill integration a drop-in provider swap.

**Spec:** [2026-12-26-slideflow-landing-page.md](../specs/2026-12-26-slideflow-landing-page.md)

## Global Constraints

- Warm off-white (`#FAF9F7`) / white (`#FFFFFF`) background, dark charcoal typography (`#141519`), single distinctive electric indigo accent (`#4F46E5`); no generic rainbow AI gradients or heavy glassmorphism.
- Zero lorem ipsum, zero fake testimonials, zero customer logos, zero fabricated usage metrics, zero pricing claims, and zero unsupported product claims.
- Interactive demo must explicitly disclose its front-end simulation mode and never claim live AI generation.
- Full keyboard accessibility, semantic HTML, responsive layout across desktop/tablet/mobile (`zero horizontal overflow`), and full `prefers-reduced-motion` support.
- Root skill suite (`npm run typecheck && npm test`) must remain 100% green.

## Throughput Checkpoint

- **Blocking first steps:** Task 1 (Spec/ADR/Plan) -> Task 2 (`web/` Next.js scaffold + design tokens + test harness) -> Task 3 (generation domain types, state machine, mock provider, and unit tests).
- **Independent workstreams:**
  1. Generation domain (`web/src/lib/generation/*`) and tests.
  2. Separated marketing/showcase content (`web/src/content/*`) + reusable `SlideFrame16x9` visual renderer (`web/src/components/ui/*`).
  3. Top-half interactive sections (`Navbar`, `HeroSection`, `HowItWorksSection`, `CapabilitiesSection`).
  4. Bottom-half interactive sections (`ShowcaseSection`, `InteractiveDemoSection`, `FaqSection`, `FinalCtaSection`, `Footer`, `LandingPageClient`, `page.tsx`).
- **Shared mutable state:** `web/package.json` and `web/src/app/page.tsx` are touched sequentially per slice on `feat/landing-page`.
- **Smallest safe decomposition:** 7 sequential verifiable slices, each checked and committed with Conventional Commits before advancing.

## Review Focus

1. **Empty/whitespace topic & rapid re-submit race in Interactive Demo:** Submitting empty text must fail validation inline without transitioning to `running`; launching a second run mid-flight must abort the previous `AbortSignal` so stale stage callbacks never mutate the active run.
2. **Hero-to-Demo handoff & focus management:** Clicking a Hero quick prompt + `Generate presentation` must transfer the prompt cleanly to `#demo`, infer matching presentation type, scroll smoothly, and start the simulated run without double-triggering.
3. **Simulation honesty & zero-fake-data invariant:** Automated content audit must verify zero lorem ipsum, zero fake metrics/testimonials/pricing, and explicit simulation disclosure in `MockSlideGenerationProvider` outputs and demo UI.
4. **Responsive overflow & reduced-motion safety:** Multi-pane Hero Studio, 4-step workflow, 4 capabilities, and 6-category showcase must preserve `scrollWidth <= innerWidth` at `1440px`, `768px`, and `390px`, and respect `prefers-reduced-motion: reduce`.
5. **Skill repository isolation:** Adding `web/` and `.gitignore` rules must not break root `npm run typecheck`, `npm test`, or `scripts/install-skill.ts` mirror parity.

---

## Tasks

### Task 1: Branch, Spec, ADR-0003 & Plan
**Files:**
- Create: `docs/paddlr/specs/2026-12-26-slideflow-landing-page.md`
- Create: `docs/paddlr/decisions/0003-isolated-nextjs-landing-page-workspace.md`
- Modify: `docs/paddlr/DECISIONS.md`
- Create: `docs/paddlr/plans/2026-12-26-slideflow-landing-page.md`

- [x] Step 1.1: Inspect `origin/main` (`bc2ebc9`), run baseline `npm run typecheck && npm test`, and inspect design reference `https://myclaw.ai/features/ai-website-builder`.
- [x] Step 1.2: Author Spec, ADR-0003, update `DECISIONS.md`, and save this plan; commit `docs(paddlr): add SlideFlow AI landing page spec, ADR-0003, and plan`.

### Task 2: Scaffold Isolated `web/` Next.js Workspace & Design Tokens
**Files:**
- Modify: `.gitignore`
- Create: `web/package.json`, `web/tsconfig.json`, `web/next.config.ts`, `web/postcss.config.mjs`, `web/eslint.config.mjs`
- Create: `web/src/app/globals.css`, `web/src/app/layout.tsx`, `web/src/app/page.tsx`

**Interfaces:**
- Produces: Buildable Next.js App Router scaffold with `Plus Jakarta Sans`, `Inter`, `JetBrains Mono` via `next/font/google`, Tailwind v4 theme variables (`--bg-canvas`, `--surface-card`, `--ink-primary`, `--accent-indigo`), and npm scripts (`dev`, `build`, `start`, `lint`, `typecheck`, `test`).

- [x] Step 2.1: Add `web/.next/`, `web/out/`, `web/node_modules/` to `.gitignore` and scaffold `web/` configuration files.
- [x] Step 2.2: Install minimal dependencies inside `web/` (`next`, `react`, `react-dom`, `framer-motion`, `lucide-react`, plus devDeps `typescript`, `@types/react`, `@types/react-dom`, `@types/node`, `tailwindcss`, `@tailwindcss/postcss`, `eslint`, `eslint-config-next`, `tsx`).
- [x] Step 2.3: Verify `npm --prefix web run typecheck && npm --prefix web run lint && npm --prefix web run build` and root `npm run typecheck && npm test` pass; commit Slice 2.

### Task 3: Generation Domain Model, State Machine & Mock Provider (TDD)
**Files:**
- Create: `web/src/lib/generation/types.ts`
- Create: `web/src/lib/generation/reducer.ts`
- Create: `web/src/lib/generation/provider.ts`
- Create: `web/src/lib/generation/mock-provider.ts`
- Test: `web/src/lib/generation/__tests__/generation.test.ts`

**Interfaces:**
- Produces:
  - `PresentationType`, `VisualStyleId`, `SlideCountOption`, `GenerationStageId` (`"brief" | "outline" | "design" | "prepare"`), `GenerationRequest`, `GeneratedSlide`, `GeneratedDeck` (`mode: "simulation" | "live"`), `GenerationState` (discriminated union), `GenerationAction`
  - `validateGenerationRequest(input: GenerationRequest)`
  - `generationReducer(state: GenerationState, action: GenerationAction): GenerationState`
  - `SlideGenerationProvider` interface & `MockSlideGenerationProvider` class + `inferPresentationTypeFromPrompt(prompt: string): PresentationType`

- [x] Step 3.1 (RED): Write failing tests in `web/src/lib/generation/__tests__/generation.test.ts` covering validation (empty/whitespace topic, boundary slide count, long topic clamping), state machine transitions (including stale `runId` rejection, cancellation, error recovery), `MockSlideGenerationProvider` 4-stage emission, `AbortSignal` abort handling, deterministic multi-slide synthesis with `mode: "simulation"`, and non-consecutive duplicate layout invariant.
- [x] Step 3.2: Run `npm --prefix web test` and confirm expected RED failure.
- [x] Step 3.3 (GREEN): Implement `types.ts`, `reducer.ts`, `provider.ts`, and `mock-provider.ts`.
- [x] Step 3.4: Run `npm --prefix web run typecheck && npm --prefix web test`; confirm PASS and commit Slice 3.

### Task 4: Separated Marketing Content & Reusable 16:9 Slide Primitives
**Files:**
- Create: `web/src/content/site.ts`, `web/src/content/workflow.ts`, `web/src/content/capabilities.ts`, `web/src/content/showcase.ts`, `web/src/content/faq.ts`
- Create: `web/src/components/ui/LogoMark.tsx`, `web/src/components/ui/MotionPrimitives.tsx`, `web/src/components/ui/SlideFrame16x9.tsx`
- Test: `web/src/content/__tests__/content.test.ts`

**Interfaces:**
- Consumes: `VisualStyleId`, `PresentationType`, `SlideModel` types from `web/src/lib/generation/types.ts`.
- Produces: Typed marketing/showcase/FAQ data modules + `SlideFrame16x9` rendering 5 distinct visual style grammars (`clean-minimal`, `neo-tactile`, `field-notes`, `mission-brief`, `pastel-pop`) and 7 rich slide archetypes (cover, metrics-chart, two-column, architecture-flow, timeline, comparison-table, takeaways) with crisp SVG data visuals.

- [x] Step 4.1: Author all 5 separated content modules (`site.ts`, `workflow.ts`, `capabilities.ts`, `showcase.ts`, `faq.ts`) with concise, human, truthful copy grounded in the real Slide Generator skill.
- [x] Step 4.2: Add content-integrity unit tests (`web/src/content/__tests__/content.test.ts`) verifying all 6 showcase categories, 4 workflow steps, 4 capabilities, 5 FAQ items, zero lorem ipsum, zero fake testimonials/pricing/vanity metrics, and truthful format claims (`.pptx` / Google Slides / HTML).
- [x] Step 4.3: Build `LogoMark.tsx`, `MotionPrimitives.tsx` (`MotionConfig reducedMotion="user"`), and `SlideFrame16x9.tsx`.
- [x] Step 4.4: Run `npm --prefix web run typecheck && npm --prefix web test`; confirm PASS and commit Slice 4.

### Task 5: Navigation, Hero Studio, How It Works & AI Capabilities
**Files:**
- Create: `web/src/components/sections/Navbar.tsx`
- Create: `web/src/components/sections/HeroSection.tsx`
- Create: `web/src/components/sections/HowItWorksSection.tsx`
- Create: `web/src/components/sections/CapabilitiesSection.tsx`

**Interfaces:**
- Consumes: `web/src/content/{site,workflow,capabilities}.ts`, `SlideFrame16x9`, `MotionPrimitives`, `LogoMark`.
- Produces: Sticky 3-zone navigation, Hero composer + live 3-pane SlideFlow AI Studio preview, 4-step interactive workflow section (`01`–`04` with 4 distinct interactive UI mockups), and 4 alternating interactive capability chapters (Research -> Slides, Layout Switcher on same content, Data Visualization dashboard slide, Live Brand Consistency studio).

- [x] Step 5.1: Implement `Navbar.tsx` and `HeroSection.tsx` (typewriter cycling placeholder, animated quick prompt suggestions, interactive studio preview with slide switcher + live template/palette controls).
- [x] Step 5.2: Implement `HowItWorksSection.tsx` (clickable hairline accordion + keyboard arrows + 4 realistic animated UI mockups) and `CapabilitiesSection.tsx` (4 alternating interactive chapters).
- [x] Step 5.3: Run `npm --prefix web run typecheck && npm --prefix web run lint`; confirm PASS and commit Slice 5.

### Task 6: Presentation Showcase, Interactive Demo, FAQ, Final CTA, Footer & Page Assembly
**Files:**
- Create: `web/src/components/sections/ShowcaseSection.tsx`
- Create: `web/src/components/sections/InteractiveDemoSection.tsx`
- Create: `web/src/components/sections/FaqSection.tsx`
- Create: `web/src/components/sections/FinalCtaSection.tsx`
- Create: `web/src/components/sections/Footer.tsx`
- Create: `web/src/components/LandingPageClient.tsx`
- Modify: `web/src/app/page.tsx`, `web/src/app/layout.tsx`, `web/src/app/globals.css`

**Interfaces:**
- Consumes: All content modules, `MockSlideGenerationProvider`, `generationReducer`, `SlideFrame16x9`, and sections from Task 5.
- Produces: Complete assembled landing page with Hero -> Demo handoff, 6-category filterable showcase with slide inspector modal, 4-stage interactive demo with cancellation and `plan.json` preview, accessible FAQ accordion, Final CTA, and minimal footer.

- [x] Step 6.1: Implement `ShowcaseSection.tsx`, `InteractiveDemoSection.tsx`, `FaqSection.tsx`, `FinalCtaSection.tsx`, `Footer.tsx`, and `LandingPageClient.tsx`.
- [x] Step 6.2: Wire `web/src/app/page.tsx` and `web/src/app/layout.tsx` with SEO metadata and semantic landmarks.
- [x] Step 6.3: Run `npm --prefix web run typecheck && npm --prefix web run lint && npm --prefix web test && npm --prefix web run build`; confirm PASS and commit Slice 6.

### Task 7: Real-Surface Playwright Verification, Visual Polish, Doc Sync, Code Review & PR
**Files:**
- Modify: Any UI polish fixes identified during visual inspection or review
- Modify: `docs/paddlr/plans/2026-12-26-slideflow-landing-page.md` (evidence & status)
- Modify: `docs/paddlr/specs/2026-12-26-slideflow-landing-page.md` (if sync-docs surfaces drift)

- [x] Step 7.1: Start production Next.js server (`npm --prefix web run start`) and run an end-to-end Playwright verification script testing desktop (`1440×900`), tablet (`768×1024`), mobile (`390×844`), and `prefers-reduced-motion: reduce` — verifying all interactive flows (Hero prompt -> Demo 4-stage run, Cancel/Validation, How It Works 01-04, Capability interactive controls, 6 Showcase filters + deck modal, FAQ accordion, zero console errors, zero horizontal overflow) and capturing full-page & section screenshots into scratch dir for visual inspection.
- [x] Step 7.2: Visually inspect screenshots with `read_file`, fix any visual polish/alignment/spacing issues found, and re-verify cleanly.
- [x] Step 7.3: Run root `npm run typecheck && npm test` and `web/` full checks (`typecheck`, `lint`, `test`, `build`).
- [x] Step 7.4: Run `sync-docs` and dispatch an independent read-only `code-review` subagent; fix any Critical/Important findings and re-verify.
- [x] Step 7.5: Update this plan to `completed` with verbatim verification evidence, commit, push `feat/landing-page`, and open a ready-for-review PR.

---

## Verification & Evidence

| Check | Command | Status | Evidence |
|---|---|---|---|
| Baseline root typecheck & tests (`origin/main` `bc2ebc9`) | `npm run typecheck && npm test` | **PASS** | Exit 0 (`tsc --noEmit`; `tests 25, pass 25, fail 0`, 18708.51ms) |
| Web final typecheck, lint & production build | `npm --prefix web run typecheck && npm --prefix web run lint && npm --prefix web run build` | **PASS** | Exit 0 (`tsc --noEmit`, `eslint src` 0 errors/0 warnings, Next.js 15.5.31 static prerender in 1792ms, `/` 84.4 kB / 187 kB First Load JS) |
| Generation domain & content unit tests | `npm --prefix web test` | **PASS** | Exit 0 (`tests 8, pass 8, fail 0`, 164.70ms — validation, terminal cancellation, stale runId guard, 5×4×5 plan contract + role parity, honesty scan) |
| Stage 1 `DeckPlanSchema` + template validation | `DeckPlanSchema.parse` + `validatePlanAgainstTemplate` across all 100 `(5 types × 5 styles × 4 counts)` outputs | **PASS** | Exit 0 (`ALL_100_PLANS_ZERO_ERRORS_ZERO_WARNINGS`) |
| Live production Playwright E2E + visual audit | `verify-landing.mjs` vs `http://127.0.0.1:3107` (1440×900, 768×1024, 390×844, `prefers-reduced-motion: reduce`) | **PASS** | Exit 0 (`PLAYWRIGHT_E2E_ALL_PASS` — zero console/page/network errors, zero horizontal overflow, ordered `h1->h2->h3` headings, keyboard focus & Escape checks; screenshots inspected visually and tablet navbar / editorial font toggle / thumbnail tracking fixed) |
| Root non-regression check | `npm run typecheck && npm test` | **PASS** | Exit 0 (`tsc --noEmit`; `tests 25, pass 25, fail 0`, 18877.12ms) |
| Doc sync | `git diff --stat origin/main...HEAD` vs Spec & ADR-0003 | **PASS** | Aligned (`web/`, `.gitignore`, `docs/paddlr/` only; zero drift from Spec/ADR-0003) |
| Independent code review | Read-only reviewer subagent (Round 1 `bc2ebc9..27ba067`, Round 2 `27ba067..5ccb9de`) | **PASS** | Round 1: `Request Changes` (0 Critical, 7 Important, 7 Nits) — all fixed in `5ccb9de`. Round 2: `Approve with Nits` (0 Critical, 0 Important, 5 Nits) — all 5 optional nits applied and re-verified |

## Decisions & Trade-offs

- **Warm off-white light canvas vs. MyClaw's dark default:** The user's explicit visual direction calls for a clean white or warm off-white background (`#FAF9F7`), dark charcoal typography, and one electric indigo accent (`#4F46E5`). We adapt MyClaw's product-led composition, sticky floating pill nav, hairline 01–04 workflow, asymmetric FAQ, and interactive app chrome directly into this warm-light palette.
- **No Pricing section:** Although MyClaw closes with a Pricing grid, the user explicitly prohibited pricing claims, fake testimonials, customer logos, and usage metrics. The page closes with the requested high-impact Final CTA and minimal Footer.
