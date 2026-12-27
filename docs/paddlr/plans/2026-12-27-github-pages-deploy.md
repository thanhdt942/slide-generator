---
task_id: "pdl-2026-12-27-03"
title: "Configure Next.js static export and GitHub Actions workflow for GitHub Pages deployment"
classification: 2
status: "completed"
playbook: "feature"
active_phase: "completed"
done_predicate: "Next.js web/ app builds cleanly as a static export (web/out/) with dynamic NEXT_PUBLIC_BASE_PATH support, zero broken assets/404s under both root / and /slide-generator/ subpath, web/public/.nojekyll present, .github/workflows/deploy-pages.yml configured using official node24-native GitHub Pages Actions, unit tests + Playwright subpath E2E verification + root npm test (25/25) + read-only diff review all pass, and PR #12 is updated"
created_at: "2026-12-27T19:16:00+07:00"
updated_at: "2026-12-27T19:31:00+07:00"
---

# Implementation Plan: GitHub Actions & GitHub Pages Static Deployment

- **Date:** 2026-12-27
- **Specification:** [2026-12-26-slideflow-landing-page.md](../specs/2026-12-26-slideflow-landing-page.md) (Rev 4)
- **ADR:** [ADR-0003](../decisions/0003-isolated-nextjs-landing-page-workspace.md)
- **Status:** completed

## 1. Objective & Scope

Enable zero-cost, automated static hosting of the `web/` landing page directly on GitHub Pages (`https://thanhdt942.github.io/slide-generator/`) via GitHub Actions:
1. Configure `web/next.config.ts` with `output: "export"`, `trailingSlash: true`, `images: { unoptimized: true }`, and dynamic `basePath` driven by `NEXT_PUBLIC_BASE_PATH` (defaulting to `""` locally so `http://localhost:3000` is unchanged).
2. Add pure `web/src/lib/asset-path.ts` (`normalizeBasePath`, `withBasePath`) imported cleanly by both `next.config.ts` and UI/layout components (`layout.tsx`, `LogoMark.tsx`, `HeroSection.tsx`, `HowToUseSection.tsx`, `ShowcaseSection.tsx`) so `/logo.svg` and all 39 `/slides/*.png` resolve cleanly under `/slide-generator/` as well as `/`.
3. Add `web/public/.nojekyll` as a defensive static-export marker.
4. Add `.github/workflows/deploy-pages.yml` using official `node24`-native GitHub Actions (`actions/checkout@v7`, `actions/setup-node@v7`, `actions/configure-pages@v6`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5`), reading `steps.pages.outputs.base_path` dynamically so custom domains and subpath deployments both work seamlessly.
5. Link the GitHub Pages landing page from `README.md`.

## 2. Tasks

### Task 1: Static Export & Asset Path Utility
- [x] Step 1.1: Audit all `<Image>` tags and static asset references across `web/src`.
- [x] Step 1.2: Create `web/src/lib/asset-path.ts` + unit tests (`web/src/lib/__tests__/asset-path.test.ts`).
- [x] Step 1.3: Update `web/next.config.ts`, `web/public/.nojekyll`, `web/package.json`, `layout.tsx`, `LogoMark.tsx`, `HeroSection.tsx`, `HowToUseSection.tsx`, and `ShowcaseSection.tsx`.

### Task 2: GitHub Actions Workflow & README Link
- [x] Step 2.1: Create `.github/workflows/deploy-pages.yml` with least-privilege permissions, npm caching on `web/package-lock.json`, CI quality checks (`typecheck`, `lint`, `test`), static build with `NEXT_PUBLIC_BASE_PATH=${{ steps.pages.outputs.base_path }}`, and GitHub Pages deploy job.
- [x] Step 2.2: Add a Landing Page badge in `README.md` pointing to `https://thanhdt942.github.io/slide-generator/`.

### Task 3: End-to-End Subpath Verification, Review & Push
- [x] Step 3.1: Stop running dev server cleanly, build with `NEXT_PUBLIC_BASE_PATH=/slide-generator npm --prefix web run build`, and verify `web/out/` with Playwright served strictly under `http://127.0.0.1:<port>/slide-generator/` (0 404s, all rendered PNGs + `logo.svg` + favicon loaded cleanly across Hero, How to Use, Showcase lightbox, Demo, Install, and Footer).
- [x] Step 3.2: Verify YAML validity, default local build (`npm --prefix web run build` without `NEXT_PUBLIC_BASE_PATH`), web `typecheck` / `lint` / `test` (`11/11 PASS`), and root `npm run typecheck && npm test` (`25/25 PASS`).
- [x] Step 3.3: Run independent read-only code review (`5dea85a7-8f13-4f31-a909-0286d3925e01`), upgrade all 5 Actions to `node24`-native major tags (`v7`/`v7`/`v6`/`v5`/`v5`) and polish asset-path deduplication/tests, re-verify full suite, mark this plan `completed`, push to `feat/landing-page` (PR #12), and restart clean dev server on `http://localhost:3000`.

## 4. Verification & Evidence

| Check | Command | Status | Evidence |
|---|---|---|---|
| Workflow YAML validation | `python3 -c 'import yaml; yaml.safe_load(open(".github/workflows/deploy-pages.yml"))'` | `PASS` | `YAML_VALID` |
| Web typecheck, lint & unit tests | `npm --prefix web run typecheck && npm --prefix web run lint && npm --prefix web test` | `PASS` | `tsc --noEmit` & `eslint src` exited 0; `tests 11, pass 11, fail 0` (`127.09ms`) |
| Static export build (`basePath=/slide-generator`) | `NEXT_PUBLIC_BASE_PATH=/slide-generator npm --prefix web run build` | `PASS` | `✓ Exporting (2/2)` into `web/out/` (Route `/` `85.9 kB`, First Load JS `189 kB`) |
| Playwright static subpath audit (`/slide-generator/`) | `node .../verify-github-pages.mjs` (strict `/slide-generator/` static server) | `PASS` | `PLAYWRIGHT_GITHUB_PAGES_SUBPATH_PASS (17 imgs verified, 0 404s)` — favicon `/slide-generator/logo.svg`, Hero, How to Use, Showcase lightbox, Interactive Demo & Footer verified |
| Default local build (`basePath=""`) | `rm -rf web/.next && npm --prefix web run build` | `PASS` | `✓ Exporting (2/2)` into `web/out/` (Route `/` `86 kB`, First Load JS `189 kB`) |
| Root non-regression check | `npm run typecheck && npm test` | `PASS` | `tsc --noEmit` PASS; `tests 25, pass 25, fail 0` (`18904.94ms`) |
| Independent code review | Read-only reviewer subagent (`5dea85a7-8f13-4f31-a909-0286d3925e01`) | `PASS` | Reported 0 Critical, 1 Important (`node20` -> `node24` Actions versions), 4 Optional/Nits — all addressed and re-verified |
