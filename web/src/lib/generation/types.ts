export type PresentationType =
  | "pitch-deck"
  | "business-report"
  | "marketing-strategy"
  | "educational"
  | "product-launch";

export type VisualStyleId =
  | "clean-minimal"
  | "neo-tactile"
  | "field-notes"
  | "mission-brief"
  | "pastel-pop";

export type PalettePresetId =
  | "strategic-indigo"
  | "modern-tech-blue"
  | "indigo-orange"
  | "midnight-signal"
  | "acid-lime"
  | "broadside"
  | "cartesian"
  | "swiss-modern"
  | "pastel-confetti";

export type SlideCountOption = 6 | 8 | 10 | 12;

export type SlideArchetype =
  | "cover"
  | "problem-split"
  | "metrics-chart"
  | "architecture-flow"
  | "comparison-table"
  | "timeline"
  | "takeaways";

export type GenerationStageId = "brief" | "outline" | "design" | "prepare";

export interface GenerationStageDefinition {
  readonly id: GenerationStageId;
  readonly index: number;
  readonly label: string;
  readonly defaultDetail: string;
}

export const GENERATION_STAGES: readonly GenerationStageDefinition[] = [
  {
    id: "brief",
    index: 0,
    label: "Understanding your brief",
    defaultDetail: "Parsing audience, narrative goal, and key themes",
  },
  {
    id: "outline",
    index: 1,
    label: "Creating the outline",
    defaultDetail: "Sequencing slides into a clear story arc",
  },
  {
    id: "design",
    index: 2,
    label: "Designing slides",
    defaultDetail: "Assigning distinct 16:9 layouts, charts, and visual hierarchy",
  },
  {
    id: "prepare",
    index: 3,
    label: "Preparing your presentation",
    defaultDetail: "Running layout density checks and assembling preview deck",
  },
] as const;

export interface GenerationRequest {
  readonly topic: string;
  readonly presentationType: PresentationType;
  readonly visualStyle: VisualStyleId;
  readonly slideCount: SlideCountOption;
}

export interface NormalizedGenerationRequest extends GenerationRequest {
  readonly displayTitle: string;
  readonly slug: string;
}

export type ValidationResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly message: string };

export interface SlideChartBar {
  readonly label: string;
  readonly value: number;
  readonly unit?: string;
  readonly highlight?: boolean;
}

export interface SlideKpi {
  readonly label: string;
  readonly value: string;
  readonly delta?: string;
}

export interface SlideColumn {
  readonly heading: string;
  readonly tag?: string;
  readonly points: readonly string[];
}

export interface SlideTable {
  readonly headers: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

export interface SlideStep {
  readonly code: string;
  readonly title: string;
  readonly detail: string;
}

export interface SlideModel {
  readonly index: number;
  readonly role: "cover" | "content" | "closing";
  readonly layoutType: SlideArchetype;
  readonly eyebrow: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly takeaway?: string;
  readonly dark?: boolean;
  readonly kpis?: readonly SlideKpi[];
  readonly bars?: readonly SlideChartBar[];
  readonly columns?: readonly SlideColumn[];
  readonly table?: SlideTable;
  readonly steps?: readonly SlideStep[];
  readonly notes: string;
}

/**
 * Mirrors Stage 1 `schemas/plan.schema.json` (`DeckPlanSchema`) so the previewed
 * JSON passes `npx tsx scripts/templates.ts validate --plan <plan.json>`.
 */
export interface SkillPlanPreview {
  readonly meta: {
    readonly title: string;
    readonly language: "en";
    readonly total_slides: number;
  };
  readonly design_system: {
    readonly template: VisualStyleId;
    readonly palette_preset: PalettePresetId;
    readonly fonts: {
      readonly heading: string;
      readonly body: string;
      readonly mono: "JetBrains Mono";
    };
  };
  readonly slides: readonly {
    readonly index: number;
    readonly role: "cover" | "content" | "closing";
    readonly layout_type: string;
    readonly title: string;
    readonly eyebrow: string;
    readonly speaker_notes: string;
  }[];
}

export interface GeneratedDeck {
  readonly id: string;
  readonly mode: "simulation" | "live";
  readonly simulationNotice?: string;
  readonly topic: string;
  readonly title: string;
  readonly presentationType: PresentationType;
  readonly visualStyle: VisualStyleId;
  readonly palettePreset: PalettePresetId;
  readonly requestedSlideCount: SlideCountOption;
  readonly slides: readonly SlideModel[];
  readonly planPreview: SkillPlanPreview;
}

export interface StageUpdate {
  readonly id: GenerationStageId;
  readonly index: number;
  readonly label: string;
  readonly detail: string;
}

export const DEFAULT_PALETTE_FOR_STYLE: Readonly<
  Record<VisualStyleId, PalettePresetId>
> = {
  "clean-minimal": "strategic-indigo",
  "neo-tactile": "indigo-orange",
  "field-notes": "acid-lime",
  "mission-brief": "midnight-signal",
  "pastel-pop": "pastel-confetti",
};

export const FONT_PAIRING_FOR_STYLE: Readonly<
  Record<VisualStyleId, { readonly heading: string; readonly body: string }>
> = {
  "clean-minimal": { heading: "Plus Jakarta Sans", body: "Inter" },
  "neo-tactile": { heading: "Montserrat", body: "Montserrat" },
  "field-notes": { heading: "Inter", body: "Inter" },
  "mission-brief": { heading: "Manrope", body: "Inter" },
  "pastel-pop": { heading: "Plus Jakarta Sans", body: "Inter" },
};

/**
 * Authoritative mapping from landing preview slide archetypes to real template
 * `layout_type` IDs defined in each `templates/<id>/template.json`.
 */
export const TEMPLATE_LAYOUT_MAP: Readonly<
  Record<VisualStyleId, Readonly<Record<SlideArchetype, string>>>
> = {
  "clean-minimal": {
    cover: "hero_cover",
    "problem-split": "two_col_comparison",
    "metrics-chart": "data_bar_chart",
    "architecture-flow": "three_card_grid",
    "comparison-table": "structured_table",
    timeline: "horizontal_timeline",
    takeaways: "hero_cover",
  },
  "field-notes": {
    cover: "photo_hero_cover",
    "problem-split": "two_col_contrast",
    "metrics-chart": "ruled_bar_chart",
    "architecture-flow": "three_col_ruled",
    "comparison-table": "ruled_key_value",
    timeline: "tagged_ruled_list",
    takeaways: "banner_photo_closing",
  },
  "mission-brief": {
    cover: "orbital_cover",
    "problem-split": "two_col_signal",
    "metrics-chart": "grouped_bar_spotlight",
    "architecture-flow": "three_col_tonal",
    "comparison-table": "zebra_table",
    timeline: "dial_timeline",
    takeaways: "decision_gate_closing",
  },
  "neo-tactile": {
    cover: "hero_cover",
    "problem-split": "two_col_comparison",
    "metrics-chart": "data_bar_chart",
    "architecture-flow": "architecture_diagram",
    "comparison-table": "structured_table",
    timeline: "progression_curve",
    takeaways: "hero_cover",
  },
  "pastel-pop": {
    cover: "collage_cover",
    "problem-split": "color_block_split_box",
    "metrics-chart": "snapshot_meters_chart",
    "architecture-flow": "three_pastel_cards",
    "comparison-table": "pastel_data_table",
    timeline: "pastel_timeline",
    takeaways: "split_pastel_closing",
  },
};

const VALID_SLIDE_COUNTS = new Set<number>([6, 8, 10, 12]);

export function clampDisplayTitle(rawTopic: string, maxLength = 68): string {
  const cleaned = rawTopic.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLength) {
    return cleaned;
  }
  const sliced = cleaned.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  const cut =
    lastSpace > Math.floor(maxLength * 0.55)
      ? sliced.slice(0, lastSpace)
      : sliced;
  return `${cut.replace(/[.,;:\-–—]+$/, "")}…`;
}

export function slugifyTopic(topic: string): string {
  const base = topic
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 42);
  return base || "presentation-deck";
}

export function validateGenerationRequest(
  input: GenerationRequest
): ValidationResult<NormalizedGenerationRequest> {
  const topic = input.topic.replace(/\s+/g, " ").trim();
  if (topic.length === 0) {
    return {
      ok: false,
      message: "Enter a presentation topic or brief to run the preview.",
    };
  }
  if (topic.length < 4) {
    return {
      ok: false,
      message: "Add a few more words so the outline can structure your story.",
    };
  }
  if (!VALID_SLIDE_COUNTS.has(input.slideCount)) {
    return {
      ok: false,
      message: "Choose one of the supported slide counts (6, 8, 10, or 12).",
    };
  }

  return {
    ok: true,
    value: {
      ...input,
      topic,
      displayTitle: clampDisplayTitle(topic),
      slug: slugifyTopic(topic),
    },
  };
}

export function inferPresentationTypeFromPrompt(
  prompt: string
): PresentationType {
  const normalized = prompt.toLowerCase();
  if (/(pitch|seed|series\s+[a-c]|investor|fundrais|startup)/.test(normalized)) {
    return "pitch-deck";
  }
  if (
    /(market|campaign|growth|funnel|brand|gtm|go-to-market|channel)/.test(
      normalized
    )
  ) {
    return "marketing-strategy";
  }
  if (
    /(launch|release|rollout|keynote|announcement|feature\s+ship)/.test(
      normalized
    )
  ) {
    return "product-launch";
  }
  if (
    /(lecture|course|lesson|educat|student|workshop|curriculum|seminar|teach|learn)/.test(
      normalized
    )
  ) {
    return "educational";
  }
  if (
    /(report|quarter|q[1-4]|board|kpi|revenue|retention|metrics|review|executive)/.test(
      normalized
    )
  ) {
    return "business-report";
  }
  return "pitch-deck";
}
