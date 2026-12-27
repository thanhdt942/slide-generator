# ADR-0003: Isolated Next.js Workspace (`web/`) for the SlideFlow AI Landing Page

- **Date:** 2026-12-26
- **Status:** Proposed
- **Deciders:** Repository maintainer (pending PR review)
- **Tags:** `web`, `nextjs`, `architecture`, `monorepo-isolation`

## 1. Context & Problem Statement

The `slide-generator` repository is a Node.js (`type: "module"`, `moduleResolution: "NodeNext"`) TypeScript Agent Skill whose root `package.json`, `tsconfig.json`, `SKILL.md`, `references/`, `schemas/`, `templates/`, and `scripts/` are copied directly into user workspaces by `scripts/install-skill.ts` and validated by `scripts/__tests__/pipeline.test.ts`.

We now need to add a full React + Next.js + Tailwind CSS + Framer Motion marketing landing page with an interactive front-end demo designed to integrate cleanly with the Slide Generator skill later. Placing Next.js dependencies or JSX compiler settings directly at the repository root would couple web application build concerns into the runtime Agent Skill package.

## 2. Considered Alternatives

1. **Option A — Isolated `web/` Next.js application (Selected):**
   - Place the Next.js App Router app in `web/` with its own `web/package.json`, `web/tsconfig.json`, `web/next.config.ts`, `web/src/content/`, `web/src/lib/generation/`, and `web/src/components/`.
   - Keep root `package.json`, `tsconfig.json`, and `scripts/install-skill.ts` completely clean (add only `web/.next/`, `web/out/`, and `web/node_modules/` entries to `.gitignore`).
   - *Trade-offs:* Requires running web commands via `npm --prefix web ...` (or installing inside `web/`), but guarantees zero impact on `install-skill.ts`, `tsc --noEmit`, or existing skill tests, and allows deploying `web/` directly as a Vercel Root Directory.

2. **Option B — Merge Next.js into root `package.json` and `tsconfig.json`:**
   - Add `next`, `react`, `react-dom`, `tailwindcss`, and `framer-motion` to root `package.json`.
   - *Trade-offs:* Pollutes every workspace that installs the skill via `npm run install:skill` (which copies root `package.json`), conflicts with `tsconfig.json` `NodeNext` settings, and increases root `npm install` weight for CLI-only users.

3. **Option C — Static Vite/HTML bundle without Next.js:**
   - Build a client-only Vite SPA.
   - *Trade-offs:* Contradicts the explicit Next.js technical requirement, sacrifices built-in SSR/static SEO metadata and `next/font` optimization, and removes a straightforward Next.js Route Handler seam for wiring the real Node-based Slide Generator pipeline later.

## 3. Decision Outcome

Choose **Option A: Isolated `web/` Next.js App Router workspace**.

- **Positive consequences:**
  - Root skill CLI (`npm run typecheck`, `npm test`, `npm run install:skill`) remains 100% untouched and fast.
  - `web/` deploys cleanly with `Root Directory = web` on Vercel or any Node host.
  - `web/src/lib/generation/` exposes a framework-agnostic `SlideGenerationProvider` interface so a future `web/src/app/api/generate/route.ts` can invoke the existing skill scripts (`scripts/templates.ts`, `qa-screenshot.ts`, `extract-dom.ts`, `compile-pptx.ts`) without changing UI components.
- **Negative consequences:**
  - Contributors run `npm --prefix web install` separately from root `npm install`.

## 4. Links & References

- Feature Specification: [2026-12-26-slideflow-landing-page.md](../specs/2026-12-26-slideflow-landing-page.md)
- Implementation Plan: [2026-12-26-slideflow-landing-page.md](../plans/2026-12-26-slideflow-landing-page.md)
- Prior ADRs: [ADR-0001](0001-separate-templates-from-palettes.md), [ADR-0002](0002-layered-local-template-registry.md)
