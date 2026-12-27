import type { PalettePresetId, VisualStyleId } from "../lib/generation/types";

export interface NavItem {
  readonly label: string;
  readonly href: string;
}

export interface HeroTemplateSlide {
  readonly src: string;
  readonly alt: string;
  readonly caption: string;
}

export interface HeroTemplateOverviewItem {
  readonly id: VisualStyleId;
  readonly name: string;
  readonly bestFor: string;
  readonly summary: string;
  readonly layoutCount: number;
  readonly palettePreset: PalettePresetId;
  readonly accentColor: string;
  readonly coverSrc: string;
  readonly coverAlt: string;
  readonly previewSlides: readonly HeroTemplateSlide[];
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
} as const;

export const NAV_ITEMS: readonly NavItem[] = [
  { label: "Capabilities", href: "#capabilities" },
  { label: "Templates", href: "#showcase" },
  { label: "Demo", href: "#demo" },
  { label: "Install", href: "#install" },
  { label: "FAQ", href: "#faq" },
] as const;

export const HERO_CONTENT = {
  eyebrow: "Open Agent Skill · .pptx & Google Slides",
  headlineLead: "Design in HTML/CSS.",
  headlineAccent: "Ship editable slides.",
  subheadline:
    "Give your AI coding agent the slide-generator skill. Turn any prompt or workspace document into a visually verified 16:9 presentation compiled into native PowerPoint (.pptx) or Google Slides.",
  primaryCtaLabel: "Install the skill",
  secondaryCtaLabel: "Browse all templates",
  navCtaLabel: "Install skill",
} as const;

export const HERO_TEMPLATE_OVERVIEW: readonly HeroTemplateOverviewItem[] = [
  {
    id: "mission-brief",
    name: "Mission Brief",
    bestFor: "Product launches & GTM plans",
    summary:
      "Swiss-technical operational style with midnight covers, borderless tonal blocks, radial dials, and clean zebra tables.",
    layoutCount: 13,
    palettePreset: "midnight-signal",
    accentColor: "#E84B1C",
    coverSrc: "/slides/mission-brief-1.png",
    coverAlt: "Mission Brief dark orbital dial cover slide",
    previewSlides: [
      {
        src: "/slides/mission-brief-1.png",
        alt: "Mission Brief dark orbital dial cover slide",
        caption: "Orbital cover",
      },
      {
        src: "/slides/mission-brief-4.png",
        alt: "Mission Brief progressive quarter-dial timeline slide",
        caption: "Quarter timeline",
      },
      {
        src: "/slides/mission-brief-5.png",
        alt: "Mission Brief grouped vertical bar chart and KPI spotlight",
        caption: "Grouped bar chart",
      },
    ],
  },
  {
    id: "neo-tactile",
    name: "Neo-Tactile",
    bestFor: "Technical seminars & workshops",
    summary:
      "Dot-grid canvas with crisp ink borders, offset shadow cards, architecture diagrams, and bottom takeaway strips.",
    layoutCount: 27,
    palettePreset: "indigo-orange",
    accentColor: "#EE7621",
    coverSrc: "/slides/observability-microservices-1.png",
    coverAlt: "Neo-Tactile dark cover for Observability for Microservices",
    previewSlides: [
      {
        src: "/slides/observability-microservices-1.png",
        alt: "Neo-Tactile dark cover for Observability for Microservices",
        caption: "Dark anchor cover",
      },
      {
        src: "/slides/observability-microservices-3.png",
        alt: "Neo-Tactile OpenTelemetry dashed-boundary architecture diagram",
        caption: "Architecture diagram",
      },
      {
        src: "/slides/observability-microservices-4.png",
        alt: "Neo-Tactile benchmark bar chart and KPIs",
        caption: "Benchmark bars",
      },
    ],
  },
  {
    id: "field-notes",
    name: "Field Notes",
    bestFor: "Research readouts & handbooks",
    summary:
      "Card-free warm matte paper with inline highlighter marks, rotated tape labels, hairline rules, and monochrome photos.",
    layoutCount: 13,
    palettePreset: "acid-lime",
    accentColor: "#84CC16",
    coverSrc: "/slides/field-notes-1.png",
    coverAlt: "Editorial Field Notes monochrome photo cover with acid-lime mark",
    previewSlides: [
      {
        src: "/slides/field-notes-1.png",
        alt: "Editorial Field Notes monochrome photo cover with acid-lime mark",
        caption: "Monochrome photo cover",
      },
      {
        src: "/slides/field-notes-2.png",
        alt: "Editorial Field Notes asymmetric agenda with tilted tape tag",
        caption: "Asymmetric agenda",
      },
      {
        src: "/slides/field-notes-4.png",
        alt: "Editorial Field Notes unboxed two-column contrast slide",
        caption: "Two-column contrast",
      },
    ],
  },
  {
    id: "pastel-pop",
    name: "Pastel Pop",
    bestFor: "Growth strategies & brand playbooks",
    summary:
      "Warm cream canvas paired with rotating pastel washes, crisp framed panels, rounded pillar cards, and pill meters.",
    layoutCount: 13,
    palettePreset: "pastel-confetti",
    accentColor: "#266DA8",
    coverSrc: "/slides/pastel-pop-1.png",
    coverAlt: "Pastel Pop Studio warm cream corner-collage cover slide",
    previewSlides: [
      {
        src: "/slides/pastel-pop-1.png",
        alt: "Pastel Pop Studio warm cream corner-collage cover slide",
        caption: "Collage cover",
      },
      {
        src: "/slides/pastel-pop-3.png",
        alt: "Pastel Pop Studio snapshot pill meters and horizontal bar chart",
        caption: "Pill meters & chart",
      },
      {
        src: "/slides/pastel-pop-4.png",
        alt: "Pastel Pop Studio three rounded pastel pillar cards",
        caption: "Three pastel pillars",
      },
    ],
  },
  {
    id: "clean-minimal",
    name: "Clean Minimal",
    bestFor: "Executive updates & pitch decks",
    summary:
      "Refined corporate style with 1px hairline cards, midnight bookends, and 5 swappable editorial and tech palettes.",
    layoutCount: 10,
    palettePreset: "strategic-indigo",
    accentColor: "#4F46E5",
    coverSrc: "/slides/strategic-indigo-1.png",
    coverAlt: "Clean Minimal Strategic Indigo midnight cover slide",
    previewSlides: [
      {
        src: "/slides/strategic-indigo-1.png",
        alt: "Clean Minimal Strategic Indigo midnight cover slide",
        caption: "Strategic Indigo cover",
      },
      {
        src: "/slides/modern-tech-blue-2.png",
        alt: "Clean Minimal Modern Tech Blue architecture grid slide",
        caption: "Tech Blue grid",
      },
      {
        src: "/slides/broadside-1.png",
        alt: "Clean Minimal Broadside ink-black and fire-orange keynote cover",
        caption: "Broadside print cover",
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
