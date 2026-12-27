export type InstallMethodId = "agent-prompt" | "claude-code" | "codex";

export interface InstallScopeOption {
  readonly id: string;
  readonly label: string;
  readonly note: string;
  readonly code: string;
}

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
  readonly scopes?: readonly InstallScopeOption[];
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
    "Paste the repository link into any coding agent for automatic setup, or copy a runnable install script for Claude Code or Codex. Requires Node.js >= 20; PowerPoint (.pptx) export works 100% offline.",
} as const;

const CLAUDE_GLOBAL_SCRIPT = `TARGET="$HOME/.claude/skills/slide-generator"
TMP_DIR="$(mktemp -d)"
git clone --depth 1 https://github.com/thanhdt942/slide-generator.git "$TMP_DIR"
(cd "$TMP_DIR" && npx -y tsx scripts/install-skill.ts --target "$TARGET")
(cd "$TARGET" && npm install && npx playwright install chromium)
rm -rf "$TMP_DIR"`;

const CLAUDE_PROJECT_SCRIPT = `# Run from your project root directory
TARGET="$PWD/.claude/skills/slide-generator"
TMP_DIR="$(mktemp -d)"
git clone --depth 1 https://github.com/thanhdt942/slide-generator.git "$TMP_DIR"
(cd "$TMP_DIR" && npx -y tsx scripts/install-skill.ts --target "$TARGET")
(cd "$TARGET" && npm install && npx playwright install chromium)
rm -rf "$TMP_DIR"`;

const CODEX_GLOBAL_SCRIPT = `TARGET="$HOME/.agents/skills/slide-generator"
TMP_DIR="$(mktemp -d)"
git clone --depth 1 https://github.com/thanhdt942/slide-generator.git "$TMP_DIR"
(cd "$TMP_DIR" && npx -y tsx scripts/install-skill.ts --target "$TARGET")
(cd "$TARGET" && npm install && npx playwright install chromium)
rm -rf "$TMP_DIR"`;

const CODEX_PROJECT_SCRIPT = `# Run from your Codex project root directory
TARGET="$PWD/.agents/skills/slide-generator"
TMP_DIR="$(mktemp -d)"
git clone --depth 1 https://github.com/thanhdt942/slide-generator.git "$TMP_DIR"
(cd "$TMP_DIR" && npx -y tsx scripts/install-skill.ts --target "$TARGET")
(cd "$TARGET" && npm install && npx playwright install chromium)
rm -rf "$TMP_DIR"`;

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
    primaryCode: `Install the slide-generator Agent Skill from https://github.com/thanhdt942/slide-generator for my coding agent.
1. Shallow-clone the repo into a temporary folder and run \`npx -y tsx scripts/install-skill.ts --target <skills-dir>/slide-generator\` targeting my agent's skills path (such as \`.claude/skills/slide-generator\`, \`~/.claude/skills/slide-generator\`, \`.agents/skills/slide-generator\`, or \`~/.agents/skills/slide-generator\`).
2. Inside \`<skills-dir>/slide-generator\`, run \`npm install\` and \`npx playwright install chromium\`, then remove the temporary clone.
3. Verify the installation by running \`npx tsx scripts/templates.ts list\` inside \`<skills-dir>/slide-generator\` and let me know when it is ready.`,
    primaryCopyAriaLabel: "Copy automatic agent installation prompt",
    steps: [
      "Copy the prompt containing the GitHub repository link",
      "Paste it into Claude Code, Codex, Cursor, or Antigravity",
      "Your agent installs bundled fonts, runtime packages, Playwright Chromium, and verifies the skill",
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
      "Installs SKILL.md, templates, bundled fonts, runtime packages, and Playwright Chromium into ~/.claude/skills/slide-generator (all sessions) or your current project's .claude/skills/slide-generator.",
    primaryBlockTitle: "Runnable setup for Claude Code",
    primaryBlockLang: "bash",
    primaryCode: CLAUDE_GLOBAL_SCRIPT,
    primaryCopyAriaLabel: "Copy Claude Code installation commands",
    scopes: [
      {
        id: "claude-global",
        label: "Global (~/.claude/skills)",
        note: "Available across every Claude Code session on your machine.",
        code: CLAUDE_GLOBAL_SCRIPT,
      },
      {
        id: "claude-project",
        label: "Project (.claude/skills)",
        note: "Run from your project root to scope the skill to one repository.",
        code: CLAUDE_PROJECT_SCRIPT,
      },
    ],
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
      "Codex discovers Agent Skills automatically under ~/.agents/skills/ (user-wide) or .agents/skills/ (project root). Inside a local clone of slide-generator itself, you can also run npm run install:skill directly.",
    primaryBlockTitle: "Runnable setup for Codex",
    primaryBlockLang: "bash",
    primaryCode: CODEX_GLOBAL_SCRIPT,
    primaryCopyAriaLabel: "Copy Codex installation commands",
    scopes: [
      {
        id: "codex-global",
        label: "User-wide (~/.agents/skills)",
        note: "Available across every Codex workspace on your machine.",
        code: CODEX_GLOBAL_SCRIPT,
      },
      {
        id: "codex-project",
        label: "Project (.agents/skills)",
        note: "Run from your Codex project root to install into ./.agents/skills/slide-generator.",
        code: CODEX_PROJECT_SCRIPT,
      },
    ],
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
