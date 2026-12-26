export interface InstallStep {
  readonly number: "01" | "02" | "03";
  readonly title: string;
  readonly description: string;
  readonly command: string;
  readonly hint: string;
}

export interface EnvVarRow {
  readonly name: string;
  readonly requiredFor: string;
  readonly note: string;
}

export const INSTALL_HEADER = {
  eyebrow: "QUICK START & INSTALLATION",
  headline: "Install slide-generator in your workspace in three commands.",
  subheadline:
    "Requires Node.js >= 20 and Chromium (installed via Playwright). PowerPoint (.pptx) compilation runs 100% offline with zero API keys.",
} as const;

export const INSTALL_STEPS: readonly InstallStep[] = [
  {
    number: "01",
    title: "Clone & install Chromium",
    description:
      "Fetch the repository, install Node dependencies, and download Playwright's headless Chromium used for Stage 4 Visual QA and Stage 5 DOM extraction.",
    command: `git clone https://github.com/thanhdt942/slide-generator.git
cd slide-generator
npm install
npx playwright install chromium`,
    hint: "Node.js >= 20",
  },
  {
    number: "02",
    title: "Install as a Workspace Agent Skill",
    description:
      "Copies the lean runtime bundle (SKILL.md, references/, schemas/, templates/, scripts/) into .agents/skills/slide-generator and installs bundled Google Fonts.",
    command: `npm run install:skill

# Or install into another project workspace:
npx tsx scripts/install-skill.ts --target /path/to/repo/.agents/skills/slide-generator`,
    hint: "Progressive disclosure bundle",
  },
  {
    number: "03",
    title: "Prompt your agent or run CLI directly",
    description:
      "Ask your coding agent to build a deck, test the bundled fixture end-to-end, or scaffold a private custom brand template under ~/.slide-generator/templates/.",
    command: `# Smoke-test Stages 4 -> 6A on the bundled sample fixture
npx tsx scripts/qa-screenshot.ts --html fixtures/sample_deck.html --out workspace/smoke/qa
npx tsx scripts/extract-dom.ts --html fixtures/sample_deck.html --out workspace/smoke/layout_ir.json --raster-dir workspace/smoke/raster
npx tsx scripts/compile-pptx.ts --ir workspace/smoke/layout_ir.json --out workspace/smoke/sample.pptx

# Bootstrap a private local brand template from an existing .pptx
npx tsx scripts/templates.ts extract-pptx --pptx ./reference.pptx --out-assets ./tmp/media
npx tsx scripts/templates.ts init --id my-brand --from clean-minimal --scope user`,
    hint: "Offline .pptx · Upgrade-safe custom templates",
  },
] as const;

export const OPTIONAL_ENV_VARS: readonly EnvVarRow[] = [
  {
    name: "UNSPLASH_ACCESS_KEY",
    requiredFor: "Stage 2 (fetch-assets.ts)",
    note: "Optional. Degrades cleanly (status: \"failed\") so Stage 3 switches to non-image layouts when unset.",
  },
  {
    name: "GOOGLE_CREDENTIALS_PATH",
    requiredFor: "Stage 6B (compile-gslides.ts)",
    note: "Optional. Path to Google Service Account or OAuth2 JSON for direct Google Slides export.",
  },
  {
    name: "SLIDE_GENERATOR_TEMPLATES_DIR",
    requiredFor: "Stages 1 & 3 (templates.ts)",
    note: "Optional. Extra directory path(s) for shared or cloud-synced custom templates.",
  },
] as const;
