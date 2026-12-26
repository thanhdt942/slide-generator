export interface FaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

export const FAQ_HEADER = {
  eyebrow: "FAQ",
  headline: "Common questions",
  subheadline:
    "Straight answers on how the slide-generator Agent Skill installs, runs visual QA, handles custom brand templates, and exports editable decks.",
} as const;

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: "how-it-works",
    question: "How does the slide-generator Agent Skill work?",
    answer:
      "slide-generator uses a progressive-disclosure SKILL.md workflow across 6 stages: the agent builds and validates a structured plan.json (enforcing non-repeating layouts), verifies optional image slots, authors a fixed 1280×720px HTML/CSS deck with resolved --sg-* tokens, runs 2× Retina Playwright visual QA to catch and repair overflow, extracts paint-order DOM geometry into LayoutIR, and compiles natively editable PowerPoint (.pptx) or Google Slides.",
  },
  {
    id: "agents-and-documents",
    question: "Which AI agents and source documents can I use with it?",
    answer:
      "Run npm run install:skill to install the self-contained skill bundle into .agents/skills/slide-generator (or pass --target for any agent workspace). Because it runs directly in your workspace, your AI agent can read local Markdown specs, research notes, CSVs, or codebases as source material. Every CLI script under scripts/ also exports pure async functions ready to wrap as MCP tools.",
  },
  {
    id: "edit-slides",
    question: "Can I edit the generated slides after export?",
    answer:
      "Yes. Unlike tools that export flattened images, extract-dom.ts extracts exact bounding boxes, text runs, shapes, offset shadows, border/padding table geometry, and isolated SVG visuals into Zod-validated LayoutIR. Every text box, shape, and table remains natively editable in PowerPoint and Google Slides, and you can also tweak deck.html or plan.json and re-compile deterministically.",
  },
  {
    id: "supported-formats",
    question: "What export formats are supported, and does it work offline?",
    answer:
      "PowerPoint (.pptx, LAYOUT_WIDE 16:9) is the default export and runs 100% offline with zero external API keys. Direct Google Slides export is also supported via compile-gslides.ts (EMU-scaled batch API with automatic temporary Drive cleanup) when GOOGLE_CREDENTIALS_PATH is configured. The pipeline also outputs the verified 16:9 HTML/CSS deck.html.",
  },
  {
    id: "brand-style",
    question: "Can I use my own brand colors or existing PowerPoint template?",
    answer:
      "Yes. Structural templates (clean-minimal, neo-tactile, field-notes, mission-brief, pastel-pop) are decoupled from 7-role color palettes and 9 curated Google Fonts (including full Vietnamese diacritic support on 8 fonts). You can override any palette token or store private upgrade-safe custom templates in ~/.slide-generator/templates/ — including inspecting an existing .pptx with scripts/templates.ts extract-pptx.",
  },
] as const;
