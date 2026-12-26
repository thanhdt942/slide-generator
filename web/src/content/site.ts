import type {
  PalettePresetId,
  PresentationType,
  VisualStyleId,
} from "../lib/generation/types";

export interface NavItem {
  readonly label: string;
  readonly href: string;
}

export interface HeroRealSlide {
  readonly index: number;
  readonly src: string;
  readonly alt: string;
  readonly caption: string;
  readonly layoutTag: string;
}

export interface HeroSkillPreset {
  readonly id: string;
  readonly label: string;
  readonly prompt: string;
  readonly presentationType: PresentationType;
  readonly templateId: VisualStyleId;
  readonly palettePreset: PalettePresetId;
  readonly deckTitle: string;
  readonly slideTotal: number;
  readonly layoutCountLabel: string;
  readonly cliPreview: string;
  readonly agentSummary: string;
  readonly slides: readonly HeroRealSlide[];
}

export const SITE_BRAND = {
  name: "Slide Generator",
  skillSlug: "slide-generator",
  badge: "Agent Skill",
  logoSrc: "/logo.svg",
  copyrightYear: 2026,
  tagline: "Design in HTML/CSS. Verify in Playwright. Ship Editable Slides.",
  description:
    "An open Agent Skill that turns ideas, prompts, and workspace documents into visually verified 16:9 HTML/CSS decks and compiles every element into natively editable PowerPoint (.pptx) or Google Slides.",
  repositoryUrl: "https://github.com/thanhdt942/slide-generator",
  quickInstallCommand:
    "git clone https://github.com/thanhdt942/slide-generator.git && cd slide-generator && npm install && npx playwright install chromium && npm run install:skill",
} as const;

export const NAV_ITEMS: readonly NavItem[] = [
  { label: "Pipeline", href: "#how-it-works" },
  { label: "Capabilities", href: "#capabilities" },
  { label: "Templates", href: "#showcase" },
  { label: "Demo", href: "#demo" },
  { label: "Install", href: "#install" },
  { label: "FAQ", href: "#faq" },
] as const;

export const HERO_CONTENT = {
  eyebrow: "Open Agent Skill · 6-stage deterministic pipeline",
  headlineLead: "Design in HTML/CSS.",
  headlineAccent: "Ship editable slides.",
  subheadline:
    "Give your AI coding agent the slide-generator skill. Turn any prompt or workspace document into a visually verified 16:9 presentation compiled into native PowerPoint (.pptx) or Google Slides.",
  primaryPlaceholder:
    "Use slide-generator to build a 12-slide field launch brief with mission-brief...",
  cyclingPlaceholders: [
    "Use slide-generator to build a 12-slide field launch brief with mission-brief...",
    "Create an 18-slide microservices observability seminar using neo-tactile...",
    "Turn docs/research-notes.md into an editorial field-notes readout and export .pptx...",
    "Build a 13-slide retail growth strategy with pastel-pop and export to Google Slides...",
  ] as readonly string[],
  ctaLabel: "Preview workflow",
  navCtaLabel: "Install skill",
} as const;

export const HERO_SKILL_PRESETS: readonly HeroSkillPreset[] = [
  {
    id: "mission-brief-launch",
    label: "Mission Brief · Launch",
    prompt:
      "Use slide-generator with mission-brief to build a 12-slide 2027 Field Launch Plan and compile editable .pptx",
    presentationType: "product-launch",
    templateId: "mission-brief",
    palettePreset: "midnight-signal",
    deckTitle: "NORTHSTAR — 2027 Field Launch Plan",
    slideTotal: 12,
    layoutCountLabel: "13 layouts · borderless zebra tables & radial dials",
    cliPreview: "npx tsx scripts/templates.ts css --template mission-brief",
    agentSummary:
      "Validated 12-slide plan.json, rendered 1280×720 HTML with midnight-signal tokens, passed Playwright visual QA (0 overflows), and compiled native OOXML shapes, tables, and text boxes.",
    slides: [
      {
        index: 1,
        src: "/slides/mission-brief-1.png",
        alt: "Mission Brief cover slide with midnight orbital dial",
        caption: "Dark orbital cover",
        layoutTag: "orbital_cover",
      },
      {
        index: 2,
        src: "/slides/mission-brief-2.png",
        alt: "Mission Brief dark anchor block and stacked KPIs",
        caption: "Anchor KPI stack",
        layoutTag: "anchor_kpi_stack",
      },
      {
        index: 3,
        src: "/slides/mission-brief-4.png",
        alt: "Mission Brief progressive quarter-dial timeline",
        caption: "Quarter-dial timeline",
        layoutTag: "dial_timeline",
      },
      {
        index: 4,
        src: "/slides/mission-brief-5.png",
        alt: "Mission Brief grouped vertical bar chart and KPI spotlight",
        caption: "Grouped bar chart",
        layoutTag: "grouped_bar_spotlight",
      },
    ],
  },
  {
    id: "neo-tactile-seminar",
    label: "Neo-Tactile · Seminar",
    prompt:
      "Use slide-generator with neo-tactile to create an 18-slide technical seminar on Observability for Microservices",
    presentationType: "educational",
    templateId: "neo-tactile",
    palettePreset: "indigo-orange",
    deckTitle: "Observability for Microservices",
    slideTotal: 18,
    layoutCountLabel: "27 layouts · dot grid, hard shadows & takeaway strips",
    cliPreview: "npx tsx scripts/templates.ts css --template neo-tactile",
    agentSummary:
      "Generated 18 bilingual seminar slides with question-led titles, dashed-boundary OpenTelemetry diagram, benchmark bar chart, and native hard-offset cards.",
    slides: [
      {
        index: 1,
        src: "/slides/observability-microservices-1.png",
        alt: "Neo-Tactile dark cover for Observability for Microservices",
        caption: "Dark anchor cover",
        layoutTag: "hero_cover",
      },
      {
        index: 2,
        src: "/slides/observability-microservices-3.png",
        alt: "Neo-Tactile OpenTelemetry dashed-boundary architecture diagram",
        caption: "Architecture diagram",
        layoutTag: "architecture_diagram",
      },
      {
        index: 3,
        src: "/slides/observability-microservices-4.png",
        alt: "Neo-Tactile benchmark bar chart and KPI cards",
        caption: "Benchmark bar chart",
        layoutTag: "data_bar_chart",
      },
      {
        index: 4,
        src: "/slides/observability-microservices-6.png",
        alt: "Neo-Tactile dark 2x2 key takeaways grid",
        caption: "Dark 2×2 takeaways",
        layoutTag: "dark_takeaways_grid",
      },
    ],
  },
  {
    id: "field-notes-research",
    label: "Field Notes · Research",
    prompt:
      "Use slide-generator with field-notes to turn our usability interview notes into an 11-slide discovery readout",
    presentationType: "business-report",
    templateId: "field-notes",
    palettePreset: "acid-lime",
    deckTitle: "Field Discovery — Usability Readout",
    slideTotal: 11,
    layoutCountLabel: "13 layouts · warm paper, acid-lime marks & B&W photos",
    cliPreview: "npx tsx scripts/templates.ts css --template field-notes",
    agentSummary:
      "Composed card-free editorial handbook on #F5F4EE matte paper with native inline <mark> highlights, -3deg rotated tape tags, and grayscale photography.",
    slides: [
      {
        index: 1,
        src: "/slides/field-notes-1.png",
        alt: "Field Notes full-bleed monochrome photo cover with acid-lime mark",
        caption: "Monochrome photo cover",
        layoutTag: "photo_hero_cover",
      },
      {
        index: 2,
        src: "/slides/field-notes-2.png",
        alt: "Field Notes asymmetric agenda with tilted tape tag",
        caption: "Asymmetric agenda",
        layoutTag: "asymmetric_agenda",
      },
      {
        index: 3,
        src: "/slides/field-notes-4.png",
        alt: "Field Notes unboxed two-column contrast slide",
        caption: "Two-column contrast",
        layoutTag: "two_col_contrast",
      },
      {
        index: 4,
        src: "/slides/field-notes-5.png",
        alt: "Field Notes single matte-charcoal interstitial statement",
        caption: "Dark pause statement",
        layoutTag: "dark_statement",
      },
    ],
  },
  {
    id: "pastel-pop-strategy",
    label: "Pastel Pop · Strategy",
    prompt:
      "Use slide-generator with pastel-pop to design a 13-slide Retail Growth Strategy deck for our Q3 kickoff",
    presentationType: "marketing-strategy",
    templateId: "pastel-pop",
    palettePreset: "pastel-confetti",
    deckTitle: "Sunbeam Roasters — Retail Growth Strategy",
    slideTotal: 13,
    layoutCountLabel: "13 layouts · pastel washes, pill meters & framed boxes",
    cliPreview: "npx tsx scripts/templates.ts css --template pastel-pop",
    agentSummary:
      "Authored 13 color-blocked strategy slides with rotating full-bleed pastel washes, thick 4px ringed pills, horizontal pill meters, and bordered semantic risk table.",
    slides: [
      {
        index: 1,
        src: "/slides/pastel-pop-1.png",
        alt: "Pastel Pop warm cream corner-collage cover",
        caption: "Corner-collage cover",
        layoutTag: "collage_cover",
      },
      {
        index: 2,
        src: "/slides/pastel-pop-3.png",
        alt: "Pastel Pop snapshot pill meters and horizontal bar chart",
        caption: "Pill meters & chart",
        layoutTag: "snapshot_meters_chart",
      },
      {
        index: 3,
        src: "/slides/pastel-pop-4.png",
        alt: "Pastel Pop three borderless rounded pastel pillar cards",
        caption: "Three pastel pillars",
        layoutTag: "three_pastel_cards",
      },
      {
        index: 4,
        src: "/slides/pastel-pop-6.png",
        alt: "Pastel Pop sky-blue wash framed semantic risk table",
        caption: "Framed risk table",
        layoutTag: "pastel_data_table",
      },
    ],
  },
] as const;

export const FINAL_CTA_CONTENT = {
  headline: "Give your coding agent deterministic slide craft.",
  supportingCopy:
    "Install slide-generator in under a minute. Design in 16:9 HTML/CSS, verify in Playwright, and export editable .pptx or Google Slides.",
  primaryCtaLabel: "Install the skill",
  secondaryCtaLabel: "View repository on GitHub",
} as const;

export const FOOTER_CONTENT = {
  navigation: [
    { label: "6-Stage Pipeline", href: "#how-it-works" },
    { label: "Capabilities", href: "#capabilities" },
    { label: "Templates", href: "#showcase" },
    { label: "Interactive Demo", href: "#demo" },
    { label: "Install", href: "#install" },
    { label: "FAQ", href: "#faq" },
  ] as readonly NavItem[],
  docsLinks: [
    {
      label: "GitHub Repository",
      href: SITE_BRAND.repositoryUrl,
    },
    {
      label: "SKILL.md Workflow",
      href: `${SITE_BRAND.repositoryUrl}/blob/main/SKILL.md`,
    },
    {
      label: "Template Architecture",
      href: `${SITE_BRAND.repositoryUrl}/blob/main/templates/README.md`,
    },
    {
      label: "Design System & Palettes",
      href: `${SITE_BRAND.repositoryUrl}/blob/main/references/design-system.md`,
    },
    {
      label: "Local Custom Templates",
      href: `${SITE_BRAND.repositoryUrl}/blob/main/references/local-templates.md`,
    },
  ] as const,
} as const;
