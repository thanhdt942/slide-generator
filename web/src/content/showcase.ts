import type {
  PalettePresetId,
  PresentationType,
  VisualStyleId,
} from "../lib/generation/types";

export type ShowcaseCategory =
  | "All"
  | "Neo-Tactile"
  | "Field Notes"
  | "Mission Brief"
  | "Pastel Pop"
  | "Clean Minimal";

export const SHOWCASE_CATEGORIES: readonly ShowcaseCategory[] = [
  "All",
  "Neo-Tactile",
  "Field Notes",
  "Mission Brief",
  "Pastel Pop",
  "Clean Minimal",
] as const;

export interface ShowcaseSlideImage {
  readonly index: number;
  readonly src: string;
  readonly alt: string;
  readonly caption: string;
}

export interface ShowcaseDeckExample {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly category: Exclude<ShowcaseCategory, "All">;
  readonly templateId: VisualStyleId;
  readonly palettePreset: PalettePresetId;
  readonly presentationType: PresentationType;
  readonly demoPrompt: string;
  readonly cliInspectCommand: string;
  readonly layoutBadge: string;
  readonly styleLabel: string;
  readonly slides: readonly ShowcaseSlideImage[];
}

export const SHOWCASE_HEADER = {
  eyebrow: "REAL RENDERED GALLERY",
  headline: "Actual 2× Retina slides compiled by slide-generator.",
  subheadline:
    "Every preview below is an authentic PNG rendered through the skill's Playwright QA loop — covering all 5 structural templates and 9 curated cross-template palettes. Click any deck to inspect all slides.",
} as const;

export const SHOWCASE_DECKS: readonly ShowcaseDeckExample[] = [
  {
    id: "observability-neo-tactile",
    title: "Observability for Microservices",
    subtitle:
      "18-slide bilingual technical seminar featuring dot-grid canvas, hard offset shadows, architecture diagram, benchmark bars, and dark 2×2 takeaways.",
    category: "Neo-Tactile",
    templateId: "neo-tactile",
    palettePreset: "indigo-orange",
    presentationType: "educational",
    demoPrompt:
      "Design a 12-slide engineering seminar on OpenTelemetry tracing and tail-latency debugging using neo-tactile",
    cliInspectCommand: "npx tsx scripts/templates.ts inspect --template neo-tactile",
    layoutBadge: "27 layouts · 25 components",
    styleLabel: "neo-tactile · indigo-orange",
    slides: [
      {
        index: 1,
        src: "/slides/observability-microservices-1.png",
        alt: "Neo-Tactile dark cover for Observability for Microservices",
        caption: "Dark anchor cover",
      },
      {
        index: 2,
        src: "/slides/observability-microservices-2.png",
        alt: "Neo-Tactile five-column agenda slide",
        caption: "Five-column agenda",
      },
      {
        index: 3,
        src: "/slides/observability-microservices-3.png",
        alt: "Neo-Tactile OpenTelemetry dashed-boundary architecture diagram",
        caption: "Dashed-boundary architecture diagram",
      },
      {
        index: 4,
        src: "/slides/observability-microservices-4.png",
        alt: "Neo-Tactile sampling benchmark bar chart and KPIs",
        caption: "Benchmark bar chart & KPIs",
      },
      {
        index: 5,
        src: "/slides/observability-microservices-5.png",
        alt: "Neo-Tactile chaos test status matrix and progress sidebar",
        caption: "Status matrix & progress sidebar",
      },
      {
        index: 6,
        src: "/slides/observability-microservices-6.png",
        alt: "Neo-Tactile dark 2x2 key takeaways",
        caption: "Dark 2×2 key takeaways",
      },
    ],
  },
  {
    id: "field-notes-discovery",
    title: "Editorial Field Notes",
    subtitle:
      "Card-free warm matte paper handbook with inline acid-lime highlighter blocks, natively rotated -3deg tape tags, hairline rules, and B&W photography.",
    category: "Field Notes",
    templateId: "field-notes",
    palettePreset: "acid-lime",
    presentationType: "business-report",
    demoPrompt:
      "Summarize our enterprise UX discovery interviews into a 10-slide field-notes research readout",
    cliInspectCommand: "npx tsx scripts/templates.ts inspect --template field-notes",
    layoutBadge: "13 layouts · 15 components",
    styleLabel: "field-notes · acid-lime",
    slides: [
      {
        index: 1,
        src: "/slides/field-notes-1.png",
        alt: "Editorial Field Notes full-bleed monochrome photo cover",
        caption: "Full-bleed monochrome photo cover",
      },
      {
        index: 2,
        src: "/slides/field-notes-2.png",
        alt: "Editorial Field Notes asymmetric agenda with tilted tape tag",
        caption: "Asymmetric agenda & tilted tape tag",
      },
      {
        index: 3,
        src: "/slides/field-notes-3.png",
        alt: "Editorial Field Notes left full-bleed photo split",
        caption: "Left full-bleed photo split",
      },
      {
        index: 4,
        src: "/slides/field-notes-4.png",
        alt: "Editorial Field Notes unboxed two-column contrast",
        caption: "Unboxed two-column contrast",
      },
      {
        index: 5,
        src: "/slides/field-notes-5.png",
        alt: "Editorial Field Notes matte-charcoal interstitial statement",
        caption: "Matte-charcoal pause statement",
      },
      {
        index: 6,
        src: "/slides/field-notes-6.png",
        alt: "Editorial Field Notes top-banner photo closing with stamp CTA",
        caption: "Top-banner photo closing",
      },
    ],
  },
  {
    id: "mission-brief-launch",
    title: "Mission Brief — 2027 Field Launch",
    subtitle:
      "Photo-free Swiss-technical operational brief with midnight bookends, top navy rail, borderless tonal blocks, radial-gauge SVGs, and zebra tables.",
    category: "Mission Brief",
    templateId: "mission-brief",
    palettePreset: "midnight-signal",
    presentationType: "product-launch",
    demoPrompt:
      "Prepare a 12-slide product launch operational brief with staged rollout gates using mission-brief",
    cliInspectCommand: "npx tsx scripts/templates.ts inspect --template mission-brief",
    layoutBadge: "13 layouts · 15 components",
    styleLabel: "mission-brief · midnight-signal",
    slides: [
      {
        index: 1,
        src: "/slides/mission-brief-1.png",
        alt: "Mission Brief dark orbital dial cover",
        caption: "Dark orbital dial cover",
      },
      {
        index: 2,
        src: "/slides/mission-brief-2.png",
        alt: "Mission Brief dark anchor block and stacked KPIs",
        caption: "Dark anchor & stacked KPIs",
      },
      {
        index: 3,
        src: "/slides/mission-brief-3.png",
        alt: "Mission Brief 2x2 tonal positioning matrix",
        caption: "2×2 tonal positioning matrix",
      },
      {
        index: 4,
        src: "/slides/mission-brief-4.png",
        alt: "Mission Brief progressive quarter-dial timeline",
        caption: "Progressive quarter-dial timeline",
      },
      {
        index: 5,
        src: "/slides/mission-brief-5.png",
        alt: "Mission Brief grouped vertical bar chart and KPI spotlight",
        caption: "Grouped vertical bars & spotlight",
      },
      {
        index: 6,
        src: "/slides/mission-brief-6.png",
        alt: "Mission Brief dark HOLD/GO decision gate closing",
        caption: "HOLD / GO decision gate closing",
      },
    ],
  },
  {
    id: "pastel-pop-growth",
    title: "Pastel Pop Studio — Retail Growth",
    subtitle:
      "Warm cream canvas paired with rotating full-bleed pastel washes, sharp 1.5px-framed cream panels, 4px ringed capsule pills, and bordered semantic tables.",
    category: "Pastel Pop",
    templateId: "pastel-pop",
    palettePreset: "pastel-confetti",
    presentationType: "marketing-strategy",
    demoPrompt:
      "Build a 10-slide brand growth strategy and channel playbook using pastel-pop",
    cliInspectCommand: "npx tsx scripts/templates.ts inspect --template pastel-pop",
    layoutBadge: "13 layouts · 15 components",
    styleLabel: "pastel-pop · pastel-confetti",
    slides: [
      {
        index: 1,
        src: "/slides/pastel-pop-1.png",
        alt: "Pastel Pop warm cream corner-collage cover",
        caption: "Warm cream corner-collage cover",
      },
      {
        index: 2,
        src: "/slides/pastel-pop-2.png",
        alt: "Pastel Pop staggered pastel-ringed pill cloud agenda",
        caption: "Staggered pill cloud agenda",
      },
      {
        index: 3,
        src: "/slides/pastel-pop-3.png",
        alt: "Pastel Pop snapshot pill meters and horizontal bar chart",
        caption: "Pill meters & horizontal chart",
      },
      {
        index: 4,
        src: "/slides/pastel-pop-4.png",
        alt: "Pastel Pop three borderless rounded pastel pillar cards",
        caption: "Three rounded pastel pillars",
      },
      {
        index: 5,
        src: "/slides/pastel-pop-5.png",
        alt: "Pastel Pop blush wash divided cream strategy box",
        caption: "Blush wash divided strategy box",
      },
      {
        index: 6,
        src: "/slides/pastel-pop-6.png",
        alt: "Pastel Pop sky-blue wash framed semantic risk table",
        caption: "Framed semantic risk table",
      },
    ],
  },
  {
    id: "clean-minimal-indigo",
    title: "Clean Minimal — Strategic Indigo",
    subtitle:
      "Crisp 1px hairline corporate cards pairing off-white surfaces, midnight covers, electric indigo structure, emerald milestones, and Manrope headlines.",
    category: "Clean Minimal",
    templateId: "clean-minimal",
    palettePreset: "strategic-indigo",
    presentationType: "pitch-deck",
    demoPrompt:
      "Create a 10-slide Series A pitch deck for an AI platform using clean-minimal with strategic-indigo",
    cliInspectCommand:
      "npx tsx scripts/templates.ts css --template clean-minimal --palette strategic-indigo",
    layoutBadge: "10 layouts · hairline corporate",
    styleLabel: "clean-minimal · strategic-indigo",
    slides: [
      {
        index: 1,
        src: "/slides/strategic-indigo-1.png",
        alt: "Strategic Indigo cover slide",
        caption: "Midnight anchor cover",
      },
      {
        index: 2,
        src: "/slides/strategic-indigo-2.png",
        alt: "Strategic Indigo structured roadmap slide",
        caption: "Structured roadmap layout",
      },
      {
        index: 3,
        src: "/slides/strategic-indigo-3.png",
        alt: "Strategic Indigo pull quote and metrics slide",
        caption: "Executive narrative & metrics",
      },
    ],
  },
  {
    id: "clean-minimal-tech-blue",
    title: "Clean Minimal — Modern Tech Blue",
    subtitle:
      "Cool slate ground with deep navy covers, electric blue structure, and Inter + JetBrains Mono built for engineering and technical reviews.",
    category: "Clean Minimal",
    templateId: "clean-minimal",
    palettePreset: "modern-tech-blue",
    presentationType: "business-report",
    demoPrompt:
      "Create an 8-slide engineering architecture review using clean-minimal with modern-tech-blue",
    cliInspectCommand:
      "npx tsx scripts/templates.ts css --template clean-minimal --palette modern-tech-blue",
    layoutBadge: "10 layouts · engineering preset",
    styleLabel: "clean-minimal · modern-tech-blue",
    slides: [
      {
        index: 1,
        src: "/slides/modern-tech-blue-1.png",
        alt: "Modern Tech Blue cover slide",
        caption: "Deep navy technical cover",
      },
      {
        index: 2,
        src: "/slides/modern-tech-blue-2.png",
        alt: "Modern Tech Blue content grid slide",
        caption: "Hairline architecture cards",
      },
      {
        index: 3,
        src: "/slides/modern-tech-blue-3.png",
        alt: "Modern Tech Blue comparison and data slide",
        caption: "Metrics & structured comparison",
      },
    ],
  },
  {
    id: "clean-minimal-broadside",
    title: "Clean Minimal — Broadside Print",
    subtitle:
      "Ink-black covers and warm newsprint ground energized by fire-orange accents for bold product launches and keynote manifestos.",
    category: "Clean Minimal",
    templateId: "clean-minimal",
    palettePreset: "broadside",
    presentationType: "product-launch",
    demoPrompt:
      "Create an 8-slide keynote manifesto for a developer product launch using broadside palette",
    cliInspectCommand:
      "npx tsx scripts/templates.ts css --template clean-minimal --palette broadside",
    layoutBadge: "10 layouts · keynote print",
    styleLabel: "clean-minimal · broadside",
    slides: [
      {
        index: 1,
        src: "/slides/broadside-1.png",
        alt: "Broadside ink-black and fire-orange cover slide",
        caption: "Ink-black manifesto cover",
      },
      {
        index: 2,
        src: "/slides/broadside-2.png",
        alt: "Broadside warm newsprint content slide",
        caption: "Warm newsprint comparison",
      },
      {
        index: 3,
        src: "/slides/broadside-3.png",
        alt: "Broadside bold highlight slide",
        caption: "High-contrast data view",
      },
    ],
  },
  {
    id: "clean-minimal-cartesian",
    title: "Clean Minimal — Cartesian",
    subtitle:
      "Quiet warm stone, charcoal ink, and muted taupe paired with classical serif headlines for calm advisory memos and monographs.",
    category: "Clean Minimal",
    templateId: "clean-minimal",
    palettePreset: "cartesian",
    presentationType: "business-report",
    demoPrompt:
      "Create an 8-slide calm executive advisory memo using clean-minimal with cartesian palette",
    cliInspectCommand:
      "npx tsx scripts/templates.ts css --template clean-minimal --palette cartesian",
    layoutBadge: "10 layouts · advisory serif",
    styleLabel: "clean-minimal · cartesian",
    slides: [
      {
        index: 1,
        src: "/slides/cartesian-1.png",
        alt: "Cartesian warm stone and charcoal cover slide",
        caption: "Warm stone serif cover",
      },
      {
        index: 2,
        src: "/slides/cartesian-2.png",
        alt: "Cartesian editorial advisory content slide",
        caption: "Minimalist advisory brief",
      },
      {
        index: 3,
        src: "/slides/cartesian-3.png",
        alt: "Cartesian clean summary slide",
        caption: "Quiet structured closing",
      },
    ],
  },
  {
    id: "clean-minimal-swiss",
    title: "Clean Minimal — Swiss Modern",
    subtitle:
      "Bauhaus precision in pure white, stark black, and vermilion red for technical specifications, SLA reviews, and design critiques.",
    category: "Clean Minimal",
    templateId: "clean-minimal",
    palettePreset: "strategic-indigo",
    presentationType: "business-report",
    demoPrompt:
      "Create an 8-slide technical SLA review and specification deck in Swiss Modern style",
    cliInspectCommand:
      "npx tsx scripts/templates.ts css --template clean-minimal --palette swiss-modern",
    layoutBadge: "10 layouts · Bauhaus grid",
    styleLabel: "clean-minimal · swiss-modern",
    slides: [
      {
        index: 1,
        src: "/slides/swiss-modern-1.png",
        alt: "Swiss Modern pure white and vermilion red cover slide",
        caption: "Bauhaus precision cover",
      },
      {
        index: 2,
        src: "/slides/swiss-modern-2.png",
        alt: "Swiss Modern structured technical slide",
        caption: "Structured spec grid",
      },
      {
        index: 3,
        src: "/slides/swiss-modern-3.png",
        alt: "Swiss Modern vermilion highlight slide",
        caption: "High-contrast critique layout",
      },
    ],
  },
] as const;
