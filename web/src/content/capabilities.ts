import type {
  PalettePresetId,
  SlideArchetype,
  SlideModel,
  VisualStyleId,
} from "../lib/generation/types";

export interface CapabilityChapter {
  readonly id: "research" | "design" | "data" | "brand";
  readonly eyebrow: string;
  readonly headline: string;
  readonly description: string;
  readonly highlights: readonly string[];
}

export const CAPABILITIES_HEADER = {
  eyebrow: "AI CAPABILITIES",
  headline: "Built for thinking clearly, not just filling templates.",
  subheadline:
    "Every part of the workflow focuses on narrative precision, visual clarity, and real editability.",
} as const;

export const CAPABILITY_CHAPTERS: readonly CapabilityChapter[] = [
  {
    id: "research",
    eyebrow: "01 · AI RESEARCH & CONTENT",
    headline: "Turn dense research into crisp, scannable slide copy.",
    description:
      "Drop in raw meeting notes, structured briefs, or a high-level topic. SlideFlow AI synthesizes the core argument, strips filler prose, and distills each slide down to a clear headline and concise takeaway.",
    highlights: [
      "Extracts action-oriented titles instead of vague topic labels",
      "Enforces clean word-density caps so slides stay readable from the back row",
      "Preserves speaker notes separately from on-slide visual copy",
    ],
  },
  {
    id: "design",
    eyebrow: "02 · INTELLIGENT SLIDE DESIGN",
    headline: "Layouts shaped by your message — never the other way around.",
    description:
      "The same point should not be crammed into identical bullet slides. Switch effortlessly between visual structures matched to comparisons, architectures, metrics, or phased timelines.",
    highlights: [
      "Enforces layout variety so consecutive slides never repeat the same structure",
      "Supports five distinct structural grammars from minimalist to editorial",
      "Runs automated overflow detection on every 1280×720 canvas",
    ],
  },
  {
    id: "data",
    eyebrow: "03 · DATA VISUALIZATION",
    headline: "Make comparisons, metrics, and trade-offs unmistakable.",
    description:
      "Transform key figures into clean bar comparisons, executive KPI strips, and structured tables that compile into native presentation geometry rather than blurry pasted screenshots.",
    highlights: [
      "Pairs headline metrics directly with the narrative takeaway",
      "Renders native editable tables with crisp typography and column balance",
      "Highlights the decisive data point automatically",
    ],
  },
  {
    id: "brand",
    eyebrow: "04 · BRAND CONSISTENCY",
    headline: "Adapt the entire deck to your visual identity in one click.",
    description:
      "Because structural templates are decoupled from color palettes and typography, you can switch brand colors or font pairings across every slide while maintaining accessible text contrast.",
    highlights: [
      "7-role color system automatically derives subtle tints and contrast ink",
      "Supports curated Google Fonts pairings and private local custom templates",
      "Applies cohesive chrome, spacing, and dark anchor slides across the deck",
    ],
  },
] as const;

export const RESEARCH_SYNTHESIS_DEMO = {
  sourceLabel: "Source brief · Product discovery notes",
  rawNotes: [
    "Interviews with 14 engineering leads showed teams spend 4–6 hours reformatting quarterly architecture slides.",
    "Static image exports fail in review because executives request live wording edits right before board meetings.",
    "Most teams abandon AI slide tools after slide 3 when every slide repeats the exact same three-bullet box.",
  ],
  extractedTitle: "Teams abandon AI decks when layouts repeat and exports lock text",
  extractedPoints: [
    {
      tag: "Time sink",
      copy: "Manual formatting steals hours from refining the technical recommendation.",
    },
    {
      tag: "Editability gap",
      copy: "Flattened image slides break last-minute executive copy adjustments.",
    },
    {
      tag: "Visual fatigue",
      copy: "Repetitive bullet templates hide hierarchy across multi-part stories.",
    },
  ],
  takeaway: "Design in structured 16:9 HTML first, then compile to native editable slides.",
  wordBudget: "38 / 50 words · Balanced density",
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
    label: "Contrast Split",
    rationale: "Best when framing a before-and-after operational shift.",
    slide: {
      index: 1,
      role: "content",
      layoutType: "problem-split",
      eyebrow: "PLATFORM MIGRATION · SAME CONTENT",
      title: "Unified billing cuts close time from five days to one afternoon",
      columns: [
        {
          heading: "Legacy reconciliation",
          tag: "Before",
          points: [
            "Three regional spreadsheets updated manually",
            "Invoice discrepancies caught after month-end",
          ],
        },
        {
          heading: "Automated ledger sync",
          tag: "After",
          points: [
            "Single event pipeline validates usage nightly",
            "Exceptions flagged before billing runs close",
          ],
        },
      ],
      takeaway: "Finance shifts from manual cleanup to forward forecasting.",
      notes: "Before/after framing.",
    },
  },
  {
    id: "architecture-flow",
    label: "Process Flow",
    rationale: "Best when walking stakeholders through an ordered sequence.",
    slide: {
      index: 1,
      role: "content",
      layoutType: "architecture-flow",
      eyebrow: "PLATFORM MIGRATION · SAME CONTENT",
      title: "Unified billing cuts close time from five days to one afternoon",
      steps: [
        {
          code: "01",
          title: "Capture usage",
          detail: "Metered API events stream into one canonical ledger",
        },
        {
          code: "02",
          title: "Validate nightly",
          detail: "Automated rules catch anomalies before invoice cut",
        },
        {
          code: "03",
          title: "Auto-reconcile",
          detail: "Regional currencies map cleanly into ERP accounts",
        },
        {
          code: "04",
          title: "Same-day close",
          detail: "Finance signs off cleanly in a single afternoon",
        },
      ],
      takeaway: "Finance shifts from manual cleanup to forward forecasting.",
      notes: "Process architecture view.",
    },
  },
  {
    id: "comparison-table",
    label: "Decision Matrix",
    rationale: "Best when comparing criteria side-by-side for executive sign-off.",
    slide: {
      index: 1,
      role: "content",
      layoutType: "comparison-table",
      eyebrow: "PLATFORM MIGRATION · SAME CONTENT",
      title: "Unified billing cuts close time from five days to one afternoon",
      table: {
        headers: ["Dimension", "Legacy Spreadsheets", "Unified Ledger"],
        rows: [
          ["Close duration", "5 business days", "1 afternoon"],
          ["Discrepancy check", "Post-close audit", "Nightly validation"],
          ["Regional rollups", "Manual merge", "Automated ERP sync"],
        ],
      },
      takeaway: "Finance shifts from manual cleanup to forward forecasting.",
      notes: "Compact decision table.",
    },
  },
  {
    id: "metrics-chart",
    label: "Metric Spotlight",
    rationale: "Best when anchoring the slide around measurable operational impact.",
    slide: {
      index: 1,
      role: "content",
      layoutType: "metrics-chart",
      eyebrow: "PLATFORM MIGRATION · SAME CONTENT",
      title: "Unified billing cuts close time from five days to one afternoon",
      kpis: [
        { label: "Close Window", value: "1 day", delta: "Down from 5d" },
        { label: "Check Cadence", value: "Nightly", delta: "Automated" },
        { label: "Data Sources", value: "1", delta: "Canonical" },
      ],
      bars: [
        { label: "Q1 Old", value: 92, unit: "hr" },
        { label: "Q2 Pilot", value: 58, unit: "hr" },
        { label: "Q3 Rollout", value: 28, unit: "hr" },
        { label: "Q4 Unified", value: 14, unit: "hr", highlight: true },
      ],
      takeaway: "Finance shifts from manual cleanup to forward forecasting.",
      notes: "Quantitative view of identical message.",
    },
  },
] as const;

export interface DataVizScenario {
  readonly id: string;
  readonly label: string;
  readonly slide: SlideModel;
}

export const DATA_VIZ_SCENARIOS: readonly DataVizScenario[] = [
  {
    id: "revenue-mix",
    label: "Regional Mix",
    slide: {
      index: 4,
      role: "content",
      layoutType: "metrics-chart",
      eyebrow: "SAMPLE BUSINESS READOUT · ILLUSTRATIVE DATA",
      title: "Enterprise expansion drives second-half momentum across core regions",
      kpis: [
        { label: "Net Retention", value: "118%", delta: "+4pt QoQ" },
        { label: "Enterprise Share", value: "62%", delta: "Up from 51%" },
        { label: "Payback Period", value: "11 mo", delta: "-2 mo" },
      ],
      bars: [
        { label: "Q1", value: 48, unit: "idx" },
        { label: "Q2", value: 62, unit: "idx" },
        { label: "Q3", value: 78, unit: "idx" },
        { label: "Q4", value: 94, unit: "idx", highlight: true },
      ],
      takeaway: "Illustrative data — swap in your metrics table and charts update cleanly.",
      notes: "Quarterly bar trajectory with KPI cards.",
    },
  },
  {
    id: "channel-efficiency",
    label: "Channel Comparison",
    slide: {
      index: 5,
      role: "content",
      layoutType: "comparison-table",
      eyebrow: "SAMPLE CHANNEL SCORECARD · ILLUSTRATIVE DATA",
      title: "Product-led channels outperform outbound on conversion velocity",
      table: {
        headers: ["Channel", "Activation", "Sales Cycle", "Priority"],
        rows: [
          ["Interactive docs", "High", "14 days", "Expand"],
          ["Partner referrals", "High", "21 days", "Maintain"],
          ["Organic search", "Medium", "26 days", "Optimize"],
          ["Cold outbound", "Low", "54 days", "Narrow"],
        ],
      },
      takeaway: "Structured tables stay 100% editable in PowerPoint and Google Slides.",
      notes: "Native comparison table.",
    },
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
    descriptor: "Clean hairline cards · Executive & SaaS",
  },
  {
    id: "midnight-signal",
    name: "Midnight & Signal",
    template: "mission-brief",
    palettePreset: "midnight-signal",
    fontLabel: "Manrope + JetBrains Mono",
    swatches: ["#F4F6FA", "#E84B1C", "#0E1626"],
    descriptor: "Top navy rail & tonal blocks · Operational brief",
  },
  {
    id: "acid-lime",
    name: "Paper & Acid Lime",
    template: "field-notes",
    palettePreset: "acid-lime",
    fontLabel: "Inter Editorial",
    swatches: ["#F5F4EE", "#D8FF3E", "#1A1E19"],
    descriptor: "Warm paper & highlighter marks · Research notes",
  },
  {
    id: "indigo-orange",
    name: "Neo-Tactile Blueprint",
    template: "neo-tactile",
    palettePreset: "indigo-orange",
    fontLabel: "Montserrat + JetBrains Mono",
    swatches: ["#FAF9FC", "#EE7621", "#1B144B"],
    descriptor: "Dot grid & crisp offset shadows · Technical seminar",
  },
  {
    id: "pastel-confetti",
    name: "Pastel Studio",
    template: "pastel-pop",
    palettePreset: "pastel-confetti",
    fontLabel: "Plus Jakarta Sans",
    swatches: ["#FFFAF1", "#266DA8", "#F5C7E2"],
    descriptor: "Soft color-blocked washes · Brand playbooks",
  },
] as const;

export const BRAND_PREVIEW_SLIDE: SlideModel = {
  index: 3,
  role: "content",
  layoutType: "metrics-chart",
  eyebrow: "BRAND SYSTEM PREVIEW",
  title: "One narrative structure adapts cleanly to every brand identity",
  kpis: [
    { label: "Core Roles", value: "7", delta: "Tokenized" },
    { label: "Contrast Floor", value: "WCAG AA", delta: "Verified" },
    { label: "Output", value: "16:9", delta: "Editable" },
  ],
  bars: [
    { label: "Clarity", value: 94, unit: "%" },
    { label: "Hierarchy", value: 88, unit: "%" },
    { label: "Balance", value: 91, unit: "%" },
    { label: "Brand Fit", value: 98, unit: "%", highlight: true },
  ],
  takeaway: "Swap palette or template tokens without rebuilding a single slide.",
  notes: "Live brand adaptation demonstration.",
};
