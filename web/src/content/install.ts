export type InstallMethodId = "agent-prompt" | "claude-code" | "codex";

export interface InstallMethodTab {
  readonly id: InstallMethodId;
  readonly label: string;
  readonly badge?: string;
  readonly headline: string;
  readonly summary: string;
  readonly primaryBlockTitle: string;
  readonly primaryBlockLang: "prompt" | "bash";
  readonly primaryCode: string;
  readonly primaryCopyAriaLabel: string;
  readonly steps?: readonly string[];
  readonly followUpTitle: string;
  readonly followUpPrompt: string;
  readonly followUpCopyAriaLabel: string;
}

export interface EnvVarRow {
  readonly name: string;
  readonly requiredFor: string;
  readonly note: string;
}

export const INSTALL_HEADER = {
  eyebrow: "INSTALLATION",
  headline: "Install slide-generator in the way you work.",
  subheadline:
    "Paste the repository link into any coding agent for automatic setup, or install directly for Claude Code or Codex. Requires Node.js >= 20; PowerPoint (.pptx) export works 100% offline.",
} as const;

export const INSTALL_METHODS: readonly InstallMethodTab[] = [
  {
    id: "agent-prompt",
    label: "Ask a Coding Agent",
    badge: "Easiest",
    headline: "Paste the link and let your coding agent install it for you.",
    summary:
      "Works with Claude Code, Codex, Cursor, Antigravity, or any agent with terminal access. Copy the prompt below and send it straight to your agent.",
    primaryBlockTitle: "Auto-install prompt (includes repository link)",
    primaryBlockLang: "prompt",
    primaryCode: `Install the slide-generator Agent Skill from https://github.com/thanhdt942/slide-generator into my workspace.
1. Clone the repository and run \`npm install\` plus \`npx playwright install chromium\`.
2. Run \`npx tsx scripts/install-skill.ts --target <my-agent-skills-dir>/slide-generator\` (or \`npm run install:skill\` for .agents/skills/slide-generator).
3. Confirm SKILL.md and templates are installed cleanly, then let me know when it is ready to create slides.`,
    primaryCopyAriaLabel: "Copy automatic agent installation prompt",
    steps: [
      "Copy the prompt containing the GitHub repository link",
      "Paste it into Claude Code, Codex, Cursor, or Antigravity",
      "Your agent clones the repo, sets up Playwright Chromium, and installs the skill",
    ],
    followUpTitle: "Once installed, create your first deck with a prompt like:",
    followUpPrompt:
      "Use the slide-generator skill with mission-brief to turn docs/product-brief.md into a 10-slide editable .pptx presentation.",
    followUpCopyAriaLabel: "Copy example first deck prompt",
  },
  {
    id: "claude-code",
    label: "Claude Code",
    headline: "Install directly into Claude Code's skills directory.",
    summary:
      "Clone once, install Playwright Chromium for visual layout checks, then install into your project's .claude/skills/ folder or globally into ~/.claude/skills/.",
    primaryBlockTitle: "Terminal commands for Claude Code",
    primaryBlockLang: "bash",
    primaryCode: `git clone https://github.com/thanhdt942/slide-generator.git
cd slide-generator
npm install
npx playwright install chromium

# Option A — Install globally for all Claude Code sessions
npx tsx scripts/install-skill.ts --target ~/.claude/skills/slide-generator

# Option B — Install inside a specific project workspace
npx tsx scripts/install-skill.ts --target /path/to/your-project/.claude/skills/slide-generator`,
    primaryCopyAriaLabel: "Copy Claude Code installation commands",
    followUpTitle: "Then ask Claude Code in any session:",
    followUpPrompt:
      "Use slide-generator with neo-tactile to create a 12-slide technical architecture walkthrough from this repository and export .pptx.",
    followUpCopyAriaLabel: "Copy Claude Code usage prompt",
  },
  {
    id: "codex",
    label: "Codex",
    headline: "Install into Codex's standard .agents/skills directory.",
    summary:
      "Codex discovers Agent Skills automatically under .agents/skills/ (workspace) or ~/.agents/skills/ (user-wide). npm run install:skill targets .agents/skills/slide-generator by default.",
    primaryBlockTitle: "Terminal commands for Codex",
    primaryBlockLang: "bash",
    primaryCode: `git clone https://github.com/thanhdt942/slide-generator.git
cd slide-generator
npm install
npx playwright install chromium

# Option A — Install into current workspace (.agents/skills/slide-generator)
npm run install:skill

# Option B — Install user-wide for all Codex workspaces
npx tsx scripts/install-skill.ts --target ~/.agents/skills/slide-generator`,
    primaryCopyAriaLabel: "Copy Codex installation commands",
    followUpTitle: "Then ask Codex in your workspace:",
    followUpPrompt:
      "Use slide-generator with field-notes to turn our research notes into an editable 10-slide PowerPoint deck.",
    followUpCopyAriaLabel: "Copy Codex usage prompt",
  },
] as const;

export const OPTIONAL_ENV_VARS: readonly EnvVarRow[] = [
  {
    name: "UNSPLASH_ACCESS_KEY",
    requiredFor: "Image fetching (fetch-assets.ts)",
    note: "Optional. Degrades cleanly to non-image layouts when unset.",
  },
  {
    name: "GOOGLE_CREDENTIALS_PATH",
    requiredFor: "Google Slides export (compile-gslides.ts)",
    note: "Optional. Service Account or OAuth2 JSON path for direct Google Slides creation.",
  },
  {
    name: "SLIDE_GENERATOR_TEMPLATES_DIR",
    requiredFor: "Private custom templates (templates.ts)",
    note: "Optional. Extra folder path(s) for custom brand templates outside the skill directory.",
  },
] as const;
