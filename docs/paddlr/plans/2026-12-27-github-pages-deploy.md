---
task_id: "pdl-2026-12-27-03"
title: "Configure Next.js static export and GitHub Actions workflow for GitHub Pages deployment"
classification: 2
status: "in_progress"
playbook: "feature"
active_phase: "phase_4_implement"
done_predicate: "Next.js web/ app builds cleanly as a static export (web/out/) with dynamic NEXT_PUBLIC_BASE_PATH support, zero broken assets/404s under both root / and /slide-generator/ subpath, web/public/.nojekyll present, .github/workflows/deploy-pages.yml configured using official GitHub Pages Actions, unit tests + Playwright subpath E2E verification + root npm test (25/25) + read-only diff review all pass, and PR #12 is updated"
created_at: "2026-12-27T19:16:00+07:00"
updated_at: "2026-12-27T19:16:00+07:00"
---

# Implementation Plan: GitHub Actions & GitHub Pages Static Deployment

- **Date:** 2026-12-27
- **Specification:** [2026-12-26-slideflow-landing-page.md](../specs/2026-12-26-slideflow-landing-page.md) (Rev 4)
- **ADR:** [ADR-0003](../decisions/0003-isolated-nextjs-landing-page-workspace.md)
- **Status:** in_progress

## 1. Objective & Scope

Enable zero-cost, automated static hosting of the `web/` landing page directly on GitHub Pages (`https://thanhdt942.github.io/slide-generator/`) via GitHub Actions:
1. Configure `web/next.config.ts` with `output: "export"`, `trailingSlash: true`, `images: { unoptimized: true }`, and dynamic `basePath` driven by `NEXT_PUBLIC_BASE_PATH` (defaulting to `""` locally so `http://localhost:3000` is unchanged).
2. Add pure `web/src/lib/asset-path.ts` (`normalizeBasePath`, `withBasePath`) and wire it into `layout.tsx`, `LogoMark.tsx`, `HeroSection.tsx`, `HowToUseSection.tsx`, and `ShowcaseSection.tsx` so `/logo.svg` and all 39 `/slides/*.png` resolve cleanly under `/slide-generator/` as well as `/`.
3. Add `web/public/.nojekyll` so GitHub Pages serves `_next/` static assets cleanly.
4. Add `.github/workflows/deploy-pages.yml` using official `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`, and `actions/deploy-pages@v4`, reading `steps.pages.outputs.base_path` dynamically so custom domains and subpath deployments both work seamlessly.
5. Link the GitHub Pages landing page from `README.md`.

## 2. Tasks

### Task 1: Static Export & Asset Path Utility
- [x] Step 1.1: Audit all `<Image>` tags and static asset references across `web/src`.
- [ ] Step 1.2: Create `web/src/lib/asset-path.ts` + unit tests (`web/src/lib/__tests__/asset-path.test.ts`).
- [ ] Step 1.3: Update `web/next.config.ts`, `web/public/.nojekyll`, `layout.tsx`, `LogoMark.tsx`, `HeroSection.tsx`, `HowToUseSection.tsx`, and `ShowcaseSection.tsx`.

### Task 2: GitHub Actions Workflow & README Link
- [ ] Step 2.1: Create `.github/workflows/deploy-pages.yml` with least-privilege permissions, npm caching on `web/package-lock.json`, CI quality checks (`typecheck`, `lint`, `test`), static build with `NEXT_PUBLIC_BASE_PATH=${{ steps.pages.outputs.base_path }}`, and GitHub Pages deploy job.
- [ ] Step 2.2: Add a Landing Page badge in `README.md` pointing to `https://thanhdt942.github.io/slide-generator/`.

### Task 3: End-to-End Subpath Verification, Review & Push
- [ ] Step 3.1: Stop running dev server cleanly, build with `NEXT_PUBLIC_BASE_PATH=/slide-generator npm --prefix web run build`, and verify `web/out/` with Playwright served under `http://127.0.0.1:<port>/slide-generator/` (0 404s, all 39 PNGs + `logo.svg` + favicon loaded cleanly across Hero, How to Use, Showcase lightbox, Demo, Install, and Footer).
- [ ] Step 3.2: Verify default local build (`npm --prefix web run build` without `NEXT_PUBLIC_BASE_PATH`), web `typecheck` / `lint` / `test`, and root `npm run typecheck && npm test` (`25/25 PASS`).
- [ ] Step 3.3: Run independent read-only code review, fix any findings, mark this plan `completed`, push to `feat/landing-page` (PR #12), and restart clean dev server on `http://localhost:3000`.

## 4. Verification & Evidence

| Check | Command | Status | Evidence |
|---|---|---|---|
| Web typecheck, lint & unit tests | `npm --prefix web run typecheck && npm --prefix web run lint && npm --prefix web test` | *pending* | — |
| Static export build (`basePath=/slide-generator`) | `NEXT_PUBLIC_BASE_PATH=/slide-generator npm --prefix web run build` | *pending* | — |
| Playwright static subpath audit (`/slide-generator/`) | Playwright vs local static server mounting `web/out` at `/slide-generator/` | *pending* | — |
| Default local build (`basePath=""`) | `npm --prefix web run build` | *pending* | — |
| Root non-regression check | `npm run typecheck && npm test` | *pending* | — |
| Independent code review | Read-only reviewer subagent | *pending* | — |
