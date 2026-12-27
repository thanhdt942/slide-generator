import type { PalettePresetId, VisualStyleId } from "../lib/generation/types";

export type HowToUseWorkflowId =
  | "choose-template"
  | "copy-pptx"
  | "local-template";

export interface HowToUseWorkflow {
  readonly id: HowToUseWorkflowId;
  readonly number: string;
  readonly badge: string;
  readonly shortTitle: string;
  readonly shortSummary: string;
  readonly headline: string;
  readonly description: string;
  readonly steps: readonly string[];
  readonly examplePromptLabel: string;
  readonly examplePrompt: string;
  readonly copyAriaLabel: string;
  readonly cliHint: string;
}

export interface Way1TemplatePick {
  readonly id: VisualStyleId;
  readonly name: string;
  readonly palettePreset: PalettePresetId;
  readonly accentColor: string;
  readonly previewSrc: string;
  readonly previewAlt: string;
  readonly samplePrompt: string;
}

export const HOW_TO_USE_HEADER = {
  eyebrow: "HOW TO USE",
  headline: "Three practical ways to create slides with your agent.",
  subheadline:
    "Pick a built-in template for speed, hand over an existing .pptx file to mirror its visual style, or convert any .pptx into a private local template you can reuse on every future deck.",
} as const;

export const WAY1_TEMPLATE_PICKS: readonly Way1TemplatePick[] = [
  {
    id: "mission-brief",
    name: "Mission Brief",
    palettePreset: "midnight-signal",
    accentColor: "#E84B1C",
    previewSrc: "/slides/mission-brief-4.png",
    previewAlt: "Mission Brief quarter-dial timeline slide rendered by slide-generator",
    samplePrompt:
      "Use slide-generator with mission-brief (midnight-signal palette) to turn docs/q3-launch.md into a 10-slide editable .pptx presentation.",
  },
  {
    id: "neo-tactile",
    name: "Neo-Tactile",
    palettePreset: "indigo-orange",
    accentColor: "#EE7621",
    previewSrc: "/slides/observability-microservices-3.png",
    previewAlt: "Neo-Tactile architecture diagram slide rendered by slide-generator",
    samplePrompt:
      "Use slide-generator with neo-tactile to create a 12-slide engineering architecture seminar from this repository and export .pptx.",
  },
  {
    id: "field-notes",
    name: "Field Notes",
    palettePreset: "acid-lime",
    accentColor: "#84CC16",
    previewSrc: "/slides/field-notes-4.png",
    previewAlt: "Field Notes two-column editorial contrast slide rendered by slide-generator",
    samplePrompt:
      "Use slide-generator with field-notes to turn our user interview notes into a 10-slide editable research readout .pptx.",
  },
  {
    id: "pastel-pop",
    name: "Pastel Pop",
    palettePreset: "pastel-confetti",
    accentColor: "#266DA8",
    previewSrc: "/slides/pastel-pop-4.png",
    previewAlt: "Pastel Pop three rounded pillar cards slide rendered by slide-generator",
    samplePrompt:
      "Use slide-generator with pastel-pop to build a 10-slide retail growth strategy and channel playbook .pptx.",
  },
  {
    id: "clean-minimal",
    name: "Clean Minimal",
    palettePreset: "strategic-indigo",
    accentColor: "#4F46E5",
    previewSrc: "/slides/strategic-indigo-2.png",
    previewAlt: "Clean Minimal Strategic Indigo structured roadmap slide rendered by slide-generator",
    samplePrompt:
      "Use slide-generator with clean-minimal (strategic-indigo palette) to turn docs/board-memo.md into an 8-slide executive deck .pptx.",
  },
] as const;

export const PPTX_MATCH_PREVIEW = {
  sourceFile: "decks/company-deck.pptx",
  sourceMeta: "Reference PowerPoint deck in your workspace",
  extractCommand: "scripts/templates.ts extract-pptx --pptx decks/company-deck.pptx",
  extractedTokens: [
    "16:9 (1280×720)",
    "7 theme color roles",
    "Heading & body fonts",
    "Embedded logo PNG",
  ] as const,
  swatches: ["#0F172A", "#2563EB", "#38BDF8", "#F8FAFC"] as const,
  resultSrc: "/slides/modern-tech-blue-2.png",
  resultAlt:
    "Generated 16:9 slide matching an extracted corporate color palette and clean grid layout",
  resultFile: "q4-product-review.pptx",
  resultBadge: "New content · Matched style · Editable .pptx",
} as const;

export const LOCAL_TEMPLATE_PREVIEW = {
  sourceFile: "decks/company-deck.pptx",
  folderPath: "~/.slide-generator/templates/acme-brand/",
  upgradeBadge: "Upgrade-safe across skill updates",
  files: [
    {
      name: "template.json",
      desc: "Manifest, 7 brand palette roles & layout catalog",
    },
    {
      name: "style.css",
      desc: "Token-driven --sg-* rules locked to 1280×720",
    },
    {
      name: "GUIDE.md",
      desc: "Layout recipes, spacing cadence & logo placement rules",
    },
    {
      name: "assets/logo.png",
      desc: "Extracted brand logo rewritten to safe file:// URIs",
    },
  ] as const,
  checkCommand: "npx tsx scripts/templates.ts check --template acme-brand",
  checkResult: "PASS · Manifest, contrast & CSS verified",
  reusePrompt:
    "Use slide-generator with acme-brand to create a 10-slide Q1 board update .pptx.",
} as const;

export const HOW_TO_USE_WORKFLOWS: readonly HowToUseWorkflow[] = [
  {
    id: "choose-template",
    number: "01",
    badge: "Fastest start",
    shortTitle: "Pick a built-in template",
    shortSummary:
      "Name any of the 5 built-in templates and turn your prompt or document straight into slides.",
    headline: "Specify a built-in template and generate your deck.",
    description:
      "Choose one of the 5 shipped structural templates — optionally paired with any of the 9 palette presets — and give your agent a topic or markdown file. It plans the narrative, checks every slide in Playwright, and exports an editable .pptx or Google Slides deck.",
    steps: [
      "Pick a built-in style: mission-brief, neo-tactile, field-notes, pastel-pop, or clean-minimal.",
      "Optionally specify a palette preset (such as midnight-signal or strategic-indigo) or custom hex colors.",
      "Share your prompt or workspace file — your agent authors, visually checks, and compiles editable .pptx.",
    ],
    examplePromptLabel: "Example prompt · Built-in template",
    examplePrompt: WAY1_TEMPLATE_PICKS[0].samplePrompt,
    copyAriaLabel: "Copy prompt for creating slides with a built-in template",
    cliHint: "npx tsx scripts/templates.ts list",
  },
  {
    id: "copy-pptx",
    number: "02",
    badge: "Brand match",
    shortTitle: "Match an existing .pptx",
    shortSummary:
      "Provide a reference .pptx file so your agent copies its visual style for a brand-new deck.",
    headline: "Drop a reference .pptx to mirror its style for new content.",
    description:
      "Already have a company deck, pitch template, or client PowerPoint you want to match? Point your agent to the .pptx file. It inspects theme colors, typography, slide structure, and embedded brand logos with extract-pptx, then builds your new deck in that look.",
    steps: [
      "Place your reference .pptx file in the workspace (for example, decks/company-deck.pptx).",
      "Your agent runs scripts/templates.ts extract-pptx to inspect colors, fonts, layouts, and embedded logos.",
      "Your new topic is designed in that matched visual language and compiled into a clean, editable .pptx.",
    ],
    examplePromptLabel: "Example prompt · Match style from .pptx",
    examplePrompt:
      "Use slide-generator to inspect decks/company-deck.pptx, copy its visual style, color palette, and typography, and build a new 10-slide Q4 Product Review .pptx from docs/q4-notes.md.",
    copyAriaLabel: "Copy prompt for matching an existing .pptx style",
    cliHint:
      "npx tsx scripts/templates.ts extract-pptx --pptx decks/company-deck.pptx --out-assets ./workspace/tmp-extract/media --out ./workspace/tmp-extract/report.json",
  },
  {
    id: "local-template",
    number: "03",
    badge: "Reusable",
    shortTitle: "Save .pptx as a local template",
    shortSummary:
      "Convert a .pptx once into a private template in ~/.slide-generator/templates/ to reuse anytime.",
    headline: "Turn a .pptx into a reusable local template for every future deck.",
    description:
      "When you reuse the same company or personal deck style repeatedly, ask your agent to extract the .pptx and save it as a local template under ~/.slide-generator/templates/<slug>/. It validates contrast and CSS automatically and stays untouched whenever you update slide-generator.",
    steps: [
      "Your agent extracts colors, fonts, and logos from the .pptx and runs scripts/templates.ts init --id <slug>.",
      "It authors template.json, style.css, and GUIDE.md, then verifies WCAG contrast and CSS rules via templates.ts check.",
      "Reuse your saved template by name in any workspace (\"with acme-brand\") without re-uploading the original .pptx.",
    ],
    examplePromptLabel: "Example prompt · Convert .pptx to local template",
    examplePrompt:
      "Convert decks/company-deck.pptx into a reusable local slide-generator template called acme-brand under ~/.slide-generator/templates/, validate it with scripts/templates.ts check, and smoke-test a 3-slide .pptx.",
    copyAriaLabel: "Copy prompt for converting a .pptx into a reusable local template",
    cliHint:
      "npx tsx scripts/templates.ts init --id acme-brand && npx tsx scripts/templates.ts check --template acme-brand",
  },
] as const;
