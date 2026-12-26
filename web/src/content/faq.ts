export interface FaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

export const FAQ_HEADER = {
  eyebrow: "FAQ",
  headline: "Common questions",
  subheadline:
    "Clear answers about how the Slide Generator workflow builds, verifies, and exports presentations.",
} as const;

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: "how-it-works",
    question: "How does AI Slide Generator work?",
    answer:
      "Instead of pouring bullet text into one rigid slide template, the workflow runs in structured stages: it builds a narrative outline (plan.json), pairs a structural template with a role-based color palette, composes fixed 16:9 HTML/CSS slides, runs automated visual overflow checks via headless Chromium, and compiles the verified layout geometry into editable native presentation elements.",
  },
  {
    id: "upload-documents",
    question: "Can I upload my own documents?",
    answer:
      "When running the Slide Generator skill inside your workspace or connected AI agent, you can feed in source notes, Markdown documents, briefs, or existing reference files as input for Stage 1 planning. The interactive preview on this landing page currently runs as a front-end simulation without server file uploads.",
  },
  {
    id: "edit-slides",
    question: "Can I edit the generated slides?",
    answer:
      "Yes. Unlike tools that flatten slides into static images, Slide Generator extracts DOM paint order and compiles native text boxes, vector shapes, structured tables, and images. You can edit every slide directly in PowerPoint or Google Slides, or refine the intermediate HTML deck and plan before re-compiling.",
  },
  {
    id: "supported-formats",
    question: "What presentation formats are supported?",
    answer:
      "The pipeline exports natively editable 16:9 PowerPoint (.pptx) files 100% offline as its default output, and supports direct Google Slides export when Google OAuth2 or Service Account credentials are configured. It also produces the visually verified 16:9 HTML/CSS source deck.",
  },
  {
    id: "brand-style",
    question: "Can I use my own brand style?",
    answer:
      "Yes. Structural layout templates (such as Clean Minimal, Neo-Tactile, Field Notes, Mission Brief, and Pastel Pop) are decoupled from color palettes and typography. You can supply custom 7-role brand hex colors, select from curated Google Fonts pairings, or create private local custom templates — including extracting palette and typography hints from an existing .pptx reference.",
  },
] as const;
