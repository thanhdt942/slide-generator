import type {
  PalettePresetId,
  SlideArchetype,
  SlideModel,
  VisualStyleId,
} from "../lib/generation/types";

export interface CapabilityChapter {
  readonly id: "native" | "decoupled" | "qa-data" | "brand-local";
  readonly eyebrow: string;
  readonly headline: string;
  readonly description: string;
  readonly highlights: readonly string[];
}

export const CAPABILITIES_HEADER = {
  eyebrow: "WHY SLIDE-GENERATOR",
  headline: "Engineered like a compiler, designed like a studio.",
  subheadline:
    "Progressive-disclosure Agent Skill architecture backed by strict Draft 2020-12 JSON Schemas, Zod validation, and 25 automated end-to-end OOXML pipeline tests.",
} as const;

export const CAPABILITY_CHAPTERS: readonly CapabilityChapter[] = [
  {
    id: "native",
    eyebrow: "01 · HTML/CSS FIRST, EDITABLE NATIVE OUTPUT",
    headline: "Every box, table cell, and chart bar stays editable.",
    description:
      "Instead of rasterizing entire slides into dead screenshots, extract-dom.ts walks the rendered Chromium paint tree into a typed LayoutIR and compiles native PowerPoint and Google Slides primitives.",
    highlights: [
      "Preserves inline rich-text runs, custom borders, rotations, and exact column widths",
      "Isolates inline <svg> visuals cleanly so overlaid HTML text remains selectable",
      "Works 100% offline for .pptx with zero cloud lock-in or vendor accounts",
    ],
  },
  {
    id: "decoupled",
    eyebrow: "02 · STRUCTURAL TEMPLATES DECOUPLED FROM PALETTES",
    headline: "Swap layout grammar without touching a single color.",
    description:
      "Per ADR-0001, each template package (template.json, style.css, GUIDE.md) controls surface grammar and layout catalog independently from color palettes. Never repeat the same layout back-to-back.",
    highlights: [
      "5 shipped structural grammars: clean-minimal, neo-tactile, field-notes, mission-brief, pastel-pop",
      "Switch layouts for the exact same argument — contrast split, process flow, matrix, or metrics",
      "CLI validates layout_type names and consecutive-repeat rules before HTML authoring begins",
    ],
  },
  {
    id: "qa-data",
    eyebrow: "03 · PLAYWRIGHT VISUAL QA & RICH DATA SLIDES",
    headline: "Catch text clipping automatically before anyone sees the deck.",
    description:
      "Every generated slide is screenshotted at 2× Retina in headless Chromium. DOM overflow checks catch crowded tables, tight charts, and wrapped headlines so the agent repairs them in place.",
    highlights: [
      "Renders real grouped bar charts, status matrices, and borderless zebra tables",
      "Verifies zero vertical or horizontal clipping inside the strict 1280×720 frame",
      "MCP-ready TypeScript scripts export pure async functions ready for tool wrappers",
    ],
  },
  {
    id: "brand-local",
    eyebrow: "04 · ROLE-BASED BRANDING & PRIVATE LOCAL TEMPLATES",
    headline: "Bring your company palette — or extract a template from .pptx.",
    description:
      "Supply 7 core color roles and resolvePalette() derives extended tints plus WCAG 2.1 contrast tokens automatically. Store private brand templates in ~/.slide-generator/templates/ safe across skill upgrades.",
    highlights: [
      "9 curated cross-template palette presets plus 9 multilingual Google Fonts (Latin + Vietnamese)",
      "Inspect any reference .pptx with scripts/templates.ts extract-pptx to bootstrap a local template",
      "Validate contrast, forbidden CSS, and local assets automatically with templates.ts check",
    ],
  },
] as const;

export const NATIVE_EXTRACTION_DEMO = {
  previewSrc: "/slides/observability-microservices-3.png",
  previewAlt: "Real rendered OpenTelemetry architecture slide from slide-generator",
  slideBadge: "Real slide-generator output · Slide 12",
  sourceSummary: "deck.html (1280×720 DOM) → layout_ir.json → presentation.pptx",
  extractedNodes: [
    { type: "shape", detail: "Dashed-boundary cards + 6px offset shadow rects behind host elements" },
    { type: "text", detail: "Editable title, pill eyebrows, inline styled runs & bottom takeaway banner" },
    { type: "image", detail: "Isolated SVG connector graphics rasterized without baking overlaid labels" },
    { type: "background", detail: "24px dot-grid locked to slide master background (non-draggable in PPTX)" },
  ] as const,
} as const;

export interface LayoutVariantDemo {
  readonly id: SlideArchetype;
  readonly label: string;
  readonly rationale: string;
  readonly slide: SlideModel;
}

export const LAYOUT_SWITCHER_VARIANTS: readonly LayoutVariantDemo[] = [
  {
    id: "problem-split",
    label: "two_col_comparison",
    rationale: "Contrasts two operational states side by side with equal visual weight.",
    slide: {
      index: 1,
      role: "content",
      layoutType: "problem-split",
      eyebrow: "CLEAN-MINIMAL · SAME ARGUMENT",
      title: "Browser-rendered DOM geometry beats raw XML and flat PNG exports",
      columns: [
        {
          heading: "Flattened AI image decks",
          tag: "Before",
          points: [
            "Text locked inside static PNG bitmaps",
            "Last-minute copy edits force full regeneration",
          ],
        },
        {
          heading: "slide-generator LayoutIR",
          tag: "Native output",
          points: [
            "Every box, run, and table compiles to native OOXML",
            "Playwright QA repairs overflow before compilation",
          ],
        },
      ],
      takeaway: "Edit every slide naturally in PowerPoint or Google Slides.",
      notes: "Before/after framing.",
    },
  },
  {
    id: "architecture-flow",
    label: "architecture_diagram",
    rationale: "Maps an ordered multi-stage pipeline with clear input/output handoffs.",
    slide: {
      index: 1,
      role: "content",
      layoutType: "architecture-flow",
      eyebrow: "CLEAN-MINIMAL · SAME ARGUMENT",
      title: "Browser-rendered DOM geometry beats raw XML and flat PNG exports",
      steps: [
        { code: "01", title: "plan.json", detail: "Validate narrative, template & layout variety" },
        { code: "02", title: "deck.html", detail: "Compose fixed 1280×720 HTML with --sg-* tokens" },
        { code: "03", title: "qa-screenshot", detail: "Detect clipping at 2× Retina in Chromium" },
        { code: "04", title: "compile-pptx", detail: "Emit editable shapes, tables, text & images" },
      ],
      takeaway: "Every stage is inspectable, reproducible, and scriptable.",
      notes: "Pipeline architecture view.",
    },
  },
  {
    id: "comparison-table",
    label: "structured_table",
    rationale: "Compares concrete technical criteria inside a native editable table.",
    slide: {
      index: 1,
      role: "content",
      layoutType: "comparison-table",
      eyebrow: "CLEAN-MINIMAL · SAME ARGUMENT",
      title: "Browser-rendered DOM geometry beats raw XML and flat PNG exports",
      table: {
        headers: ["Criterion", "Flat PNG Tools", "slide-generator"],
        rows: [
          ["Layout engine", "Image diffusion", "Deterministic Chromium CSS"],
          ["Overflow check", "Manual review", "Automated Playwright QA"],
          ["Post-export edits", "Re-generate image", "Native .pptx & Google Slides"],
        ],
      },
      takeaway: "Tables preserve exact column widths, padding, and borders.",
      notes: "Comparison matrix.",
    },
  },
  {
    id: "metrics-chart",
    label: "data_bar_chart",
    rationale: "Highlights quantitative measurements and layout balance cleanly.",
    slide: {
      index: 1,
      role: "content",
      layoutType: "metrics-chart",
      eyebrow: "CLEAN-MINIMAL · SAME ARGUMENT",
      title: "Shipped structural layout catalogs across the 5 built-in templates",
      kpis: [
        { label: "Built-in Templates", value: "5", delta: "+ private local" },
        { label: "Palette Presets", value: "9", delta: "Cross-template" },
        { label: "Pipeline Tests", value: "25 / 25", delta: "Passing" },
      ],
      bars: [
        { label: "minimal", value: 10, unit: "" },
        { label: "field", value: 13, unit: "" },
        { label: "mission", value: 13, unit: "" },
        { label: "pastel", value: 13, unit: "" },
        { label: "tactile", value: 27, unit: "", highlight: true },
      ],
      takeaway: "76 built-in layout recipes across 5 distinct structural grammars.",
      notes: "Real repository counts.",
    },
  },
] as const;

export interface RealDataSlideShowcase {
  readonly id: string;
  readonly label: string;
  readonly src: string;
  readonly alt: string;
  readonly templateTag: string;
  readonly caption: string;
}

export const REAL_DATA_SLIDE_SHOWCASES: readonly RealDataSlideShowcase[] = [
  {
    id: "mission-bars",
    label: "Grouped Bars",
    src: "/slides/mission-brief-5.png",
    alt: "Real Mission Brief grouped vertical bar chart and KPI spotlight rendered by slide-generator",
    templateTag: "mission-brief · grouped_bar_spotlight",
    caption: "Flush-paired native bar shapes + spotlight KPI block verified at 2× Retina.",
  },
  {
    id: "tactile-benchmark",
    label: "Benchmark Chart",
    src: "/slides/observability-microservices-4.png",
    alt: "Real Neo-Tactile sampling benchmark bar chart and KPI cards rendered by slide-generator",
    templateTag: "neo-tactile · data_bar_chart",
    caption: "Multi-metric benchmark chart paired with takeaway banner and hard-offset cards.",
  },
  {
    id: "pastel-table",
    label: "Semantic Table",
    src: "/slides/pastel-pop-6.png",
    alt: "Real Pastel Pop framed semantic risk table rendered by slide-generator",
    templateTag: "pastel-pop · pastel_data_table",
    caption: "Native editable table preserving exact column widths, semantic washes, and borders.",
  },
  {
    id: "tactile-matrix",
    label: "Status Matrix",
    src: "/slides/observability-microservices-5.png",
    alt: "Real Neo-Tactile chaos test status matrix and progress sidebar rendered by slide-generator",
    templateTag: "neo-tactile · status_matrix_bars",
    caption: "Dense technical status matrix verified for zero text overflow before .pptx export.",
  },
] as const;

export interface BrandThemeOption {
  readonly id: string;
  readonly name: string;
  readonly template: VisualStyleId;
  readonly palettePreset: PalettePresetId;
  readonly fontLabel: string;
  readonly swatches: readonly [string, string, string];
  readonly descriptor: string;
}

export const BRAND_THEME_OPTIONS: readonly BrandThemeOption[] = [
  {
    id: "strategic-indigo",
    name: "Strategic Indigo",
    template: "clean-minimal",
    palettePreset: "strategic-indigo",
    fontLabel: "Plus Jakarta Sans + Inter",
    swatches: ["#F8FAFC", "#4F46E5", "#0F172A"],
    descriptor: "clean-minimal · 10 layouts",
  },
  {
    id: "midnight-signal",
    name: "Midnight & Signal",
    template: "mission-brief",
    palettePreset: "midnight-signal",
    fontLabel: "Be Vietnam Pro + Mono",
    swatches: ["#F4F6FA", "#E84B1C", "#0E1626"],
    descriptor: "mission-brief · 13 layouts",
  },
  {
    id: "acid-lime",
    name: "Paper & Acid Lime",
    template: "field-notes",
    palettePreset: "acid-lime",
    fontLabel: "Inter Editorial",
    swatches: ["#F5F4EE", "#D8FF3E", "#1A1E19"],
    descriptor: "field-notes · 13 layouts",
  },
  {
    id: "indigo-orange",
    name: "Neo-Tactile",
    template: "neo-tactile",
    palettePreset: "indigo-orange",
    fontLabel: "Montserrat + Mono",
    swatches: ["#FAF9FC", "#EE7621", "#1B144B"],
    descriptor: "neo-tactile · 27 layouts",
  },
  {
    id: "pastel-confetti",
    name: "Pastel Studio",
    template: "pastel-pop",
    palettePreset: "pastel-confetti",
    fontLabel: "Be Vietnam Pro",
    swatches: ["#FFFAF1", "#266DA8", "#F5C7E2"],
    descriptor: "pastel-pop · 13 layouts",
  },
] as const;

export const BRAND_PREVIEW_SLIDE: SlideModel = {
  index: 3,
  role: "content",
  layoutType: "metrics-chart",
  eyebrow: "DECOUPLED --SG-* DESIGN TOKENS",
  title: "One 7-role palette drives every template with WCAG contrast",
  kpis: [
    { label: "Core Roles", value: "7", delta: "mixHex() tints" },
    { label: "Contrast Floor", value: "WCAG AA", delta: "Auto ink" },
    { label: "Local Store", value: "Upgrade-safe", delta: "~/.slide-generator" },
  ],
  bars: [
    { label: "minimal", value: 10, unit: "" },
    { label: "field", value: 13, unit: "" },
    { label: "mission", value: 13, unit: "" },
    { label: "pastel", value: 13, unit: "" },
    { label: "tactile", value: 27, unit: "", highlight: true },
  ],
  takeaway: "Bootstrap your own private brand template via scripts/templates.ts extract-pptx.",
  notes: "Live brand adaptation demonstration.",
};
