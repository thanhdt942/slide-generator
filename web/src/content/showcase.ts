import type {
  PalettePresetId,
  PresentationType,
  SlideModel,
  VisualStyleId,
} from "../lib/generation/types";

export type ShowcaseCategory =
  | "All"
  | "Pitch decks"
  | "Business presentations"
  | "Marketing strategies"
  | "Educational slides"
  | "Reports"
  | "Product launches";

export const SHOWCASE_CATEGORIES: readonly ShowcaseCategory[] = [
  "All",
  "Pitch decks",
  "Business presentations",
  "Marketing strategies",
  "Educational slides",
  "Reports",
  "Product launches",
] as const;

export interface ShowcaseDeckExample {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly category: Exclude<ShowcaseCategory, "All">;
  readonly presentationType: PresentationType;
  readonly demoPrompt: string;
  readonly slideCount: number;
  readonly visualStyle: VisualStyleId;
  readonly palettePreset: PalettePresetId;
  readonly styleLabel: string;
  readonly slides: readonly SlideModel[];
}

export const SHOWCASE_HEADER = {
  eyebrow: "PRESENTATION SHOWCASE",
  headline: "Distinct visual craft for every kind of story.",
  subheadline:
    "Explore sample 16:9 decks across six presentation categories — each combining a tailored layout grammar with crisp typography and editable geometry.",
} as const;

export const SHOWCASE_DECKS: readonly ShowcaseDeckExample[] = [
  {
    id: "northstar-seed-pitch",
    title: "Helios Grid — Seed Pitch",
    subtitle: "Distributed energy storage narrative with crisp dark-anchor cover and unit model.",
    category: "Pitch decks",
    presentationType: "pitch-deck",
    demoPrompt:
      "Create a 10-slide seed pitch deck for a distributed industrial energy storage platform",
    slideCount: 10,
    visualStyle: "clean-minimal",
    palettePreset: "strategic-indigo",
    styleLabel: "Clean Minimal · Strategic Indigo",
    slides: [
      {
        index: 1,
        role: "cover",
        layoutType: "cover",
        dark: true,
        eyebrow: "SEED INVESTOR DECK · 10 SLIDES",
        title: "Software-defined storage for peak industrial loads",
        subtitle: "Turning idle battery capacity into predictable grid resilience.",
        notes: "Cover slide.",
      },
      {
        index: 2,
        role: "content",
        layoutType: "metrics-chart",
        eyebrow: "02 · DEMAND SHIFT",
        title: "Illustrative load balancing across four manufacturing corridors",
        kpis: [
          { label: "Peak Shave", value: "31%", delta: "Sample site" },
          { label: "Dispatch", value: "<2s", delta: "Automated" },
        ],
        bars: [
          { label: "Site 1", value: 52, unit: "%" },
          { label: "Site 2", value: 69, unit: "%" },
          { label: "Site 3", value: 84, unit: "%" },
          { label: "Site 4", value: 93, unit: "%", highlight: true },
        ],
        notes: "Metrics slide.",
      },
      {
        index: 3,
        role: "content",
        layoutType: "architecture-flow",
        eyebrow: "03 · CONTROL LOOP",
        title: "From tariff signal to automated battery dispatch",
        steps: [
          { code: "01", title: "Forecast", detail: "Model 48h plant demand" },
          { code: "02", title: "Price", detail: "Track live utility tariffs" },
          { code: "03", title: "Dispatch", detail: "Discharge during peak bands" },
          { code: "04", title: "Settle", detail: "Audit savings automatically" },
        ],
        notes: "Architecture slide.",
      },
    ],
  },
  {
    id: "q3-operating-review",
    title: "Q3 Executive Operating Review",
    subtitle: "Swiss-technical operational brief with top dark rail, borderless tables, and KPI blocks.",
    category: "Business presentations",
    presentationType: "business-report",
    demoPrompt:
      "Create a 12-slide executive quarterly operating review covering regional margins and Q4 gates",
    slideCount: 12,
    visualStyle: "mission-brief",
    palettePreset: "midnight-signal",
    styleLabel: "Mission Brief · Midnight Signal",
    slides: [
      {
        index: 1,
        role: "cover",
        layoutType: "cover",
        dark: true,
        eyebrow: "EXECUTIVE OPERATIONS · 12 SLIDES",
        title: "Q3 Operating Plan & Margin Discipline",
        subtitle: "Regional execution review and Q4 resource commitments.",
        notes: "Cover slide.",
      },
      {
        index: 2,
        role: "content",
        layoutType: "comparison-table",
        eyebrow: "04 · PORTFOLIO HEALTH",
        title: "Delivery status across four global operating tracks",
        table: {
          headers: ["Track", "Owner", "Status", "Gate"],
          rows: [
            ["Enterprise SLAs", "Ops", "Green", "Signed"],
            ["Self-serve billing", "FinOps", "Green", "Live"],
            ["APAC expansion", "GTM", "Review", "Q4 Wk2"],
          ],
        },
        notes: "Table slide.",
      },
      {
        index: 3,
        role: "content",
        layoutType: "timeline",
        eyebrow: "09 · NEXT QUARTER",
        title: "Sequenced review dates through year-end close",
        steps: [
          { code: "Oct", title: "Forecast lock", detail: "Confirm regional budgets" },
          { code: "Nov", title: "Mid-Q audit", detail: "Inspect delivery variances" },
          { code: "Dec", title: "Annual plan", detail: "Finalize next-year OKRs" },
        ],
        notes: "Timeline slide.",
      },
    ],
  },
  {
    id: "brand-growth-playbook",
    title: "2026 Growth & Brand Playbook",
    subtitle: "Warm cream and pastel color-blocked storytelling crafted for modern GTM and marketing teams.",
    category: "Marketing strategies",
    presentationType: "marketing-strategy",
    demoPrompt:
      "Build an 8-slide growth and brand positioning playbook focused on product-led demand",
    slideCount: 9,
    visualStyle: "pastel-pop",
    palettePreset: "pastel-confetti",
    styleLabel: "Pastel Pop · Warm Cream",
    slides: [
      {
        index: 1,
        role: "cover",
        layoutType: "cover",
        dark: false,
        eyebrow: "MARKETING PLAYBOOK · 9 SLIDES",
        title: "Category Positioning & Demand Architecture",
        subtitle: "Turning product demonstrations into our primary acquisition engine.",
        notes: "Cover slide.",
      },
      {
        index: 2,
        role: "content",
        layoutType: "problem-split",
        eyebrow: "02 · MESSAGING SHIFT",
        title: "Replace generic claims with verifiable workflow proof",
        columns: [
          {
            heading: "Retire",
            tag: "Old copy",
            points: ["Vague superlatives", "Stock hero graphics"],
          },
          {
            heading: "Amplify",
            tag: "New standard",
            points: ["Interactive product stages", "Concrete output previews"],
          },
        ],
        notes: "Messaging contrast.",
      },
      {
        index: 3,
        role: "content",
        layoutType: "metrics-chart",
        eyebrow: "05 · CHANNEL WEIGHT",
        title: "Illustrative effort split across organic and partner loops",
        kpis: [
          { label: "Flagship Guides", value: "6", delta: "Quarterly" },
          { label: "Focus", value: "Product", delta: "Demo-first" },
        ],
        bars: [
          { label: "Demos", value: 90, unit: "wt", highlight: true },
          { label: "SEO", value: 74, unit: "wt" },
          { label: "Partner", value: 58, unit: "wt" },
          { label: "Paid", value: 34, unit: "wt" },
        ],
        notes: "Channel chart.",
      },
    ],
  },
  {
    id: "observability-seminar",
    title: "Microservices Observability Seminar",
    subtitle: "Neo-tactile dot-grid seminar deck with question-led titles, hard offset cards, and takeaway strips.",
    category: "Educational slides",
    presentationType: "educational",
    demoPrompt:
      "Design a 12-slide engineering seminar explaining OpenTelemetry tracing and tail-latency debugging",
    slideCount: 14,
    visualStyle: "neo-tactile",
    palettePreset: "indigo-orange",
    styleLabel: "Neo-Tactile · Indigo & Orange",
    slides: [
      {
        index: 1,
        role: "cover",
        layoutType: "cover",
        dark: true,
        eyebrow: "ENGINEERING SEMINAR · 14 SLIDES",
        title: "How do you trace a tail-latency spike across 40 services?",
        subtitle: "Metrics, structured logs, and OpenTelemetry spans explained clearly.",
        notes: "Cover slide.",
      },
      {
        index: 2,
        role: "content",
        layoutType: "architecture-flow",
        eyebrow: "04 · TELEMETRY PIPELINE",
        title: "Where does context propagation travel on every RPC?",
        steps: [
          { code: "01", title: "Gateway", detail: "Mints W3C traceparent header" },
          { code: "02", title: "Services", detail: "Emits child spans & latency tags" },
          { code: "03", title: "Collector", detail: "Applies tail-based error sampling" },
          { code: "04", title: "Query", detail: "Correlates trace ID with logs" },
        ],
        takeaway: "One shared trace ID connects metrics alerts directly to root cause.",
        notes: "Architecture flow.",
      },
      {
        index: 3,
        role: "closing",
        layoutType: "takeaways",
        dark: true,
        eyebrow: "14 · KEY TAKEAWAYS",
        title: "Four instrumentation habits before your next release",
        columns: [
          {
            heading: "Instrument early",
            points: ["Propagate traceparent across queues", "Keep label cardinality bounded"],
          },
          {
            heading: "Sample smartly",
            points: ["Retain 100% of error traces", "Measure P99 alongside error rate"],
          },
        ],
        notes: "Closing recap.",
      },
    ],
  },
  {
    id: "ux-discovery-readout",
    title: "Enterprise Discovery Research Report",
    subtitle: "Card-free editorial handbook on warm paper with hairline rules and highlighter callouts.",
    category: "Reports",
    presentationType: "business-report",
    demoPrompt:
      "Summarize an enterprise UX discovery study into a 10-slide research readout and priority matrix",
    slideCount: 11,
    visualStyle: "field-notes",
    palettePreset: "acid-lime",
    styleLabel: "Field Notes · Paper & Acid Lime",
    slides: [
      {
        index: 1,
        role: "cover",
        layoutType: "cover",
        dark: false,
        eyebrow: "FIELD RESEARCH READOUT · 11 SLIDES",
        title: "Why onboarding stalls between week two and team rollout",
        subtitle: "Synthesis from 18 customer workflow interviews and shadow sessions.",
        notes: "Editorial cover.",
      },
      {
        index: 2,
        role: "content",
        layoutType: "problem-split",
        eyebrow: "03 · KEY CONTRAST",
        title: "Champions understand value fast; teammates hit setup friction",
        columns: [
          {
            heading: "Individual trial",
            tag: "Day 1",
            points: ["Completes first workflow in minutes", "Clear personal time savings"],
          },
          {
            heading: "Team expansion",
            tag: "Week 3",
            points: ["Shared templates require manual copy", "Brand consistency breaks across users"],
          },
        ],
        notes: "Editorial contrast.",
      },
      {
        index: 3,
        role: "content",
        layoutType: "comparison-table",
        eyebrow: "07 · OPPORTUNITY RANKING",
        title: "Highest-leverage onboarding fixes surfaced in interviews",
        table: {
          headers: ["Friction Theme", "Frequency", "Recommended Fix"],
          rows: [
            ["Brand setup", "High", "Shared starter presets"],
            ["Export review", "High", "Pre-export layout QA"],
            ["Role handoff", "Medium", "Outline comment view"],
          ],
        },
        notes: "Prioritized findings.",
      },
    ],
  },
  {
    id: "platform-v3-launch",
    title: "Atlas V3 Product Launch Brief",
    subtitle: "Bold editorial launch keynote combining sharp typography, rollout gates, and readiness visuals.",
    category: "Product launches",
    presentationType: "product-launch",
    demoPrompt:
      "Prepare a 10-slide product launch brief with staged rollout gates and cross-functional readiness",
    slideCount: 10,
    visualStyle: "clean-minimal",
    palettePreset: "broadside",
    styleLabel: "Broadside · High-Contrast Print",
    slides: [
      {
        index: 1,
        role: "cover",
        layoutType: "cover",
        dark: true,
        eyebrow: "PRODUCT LAUNCH · 10 SLIDES",
        title: "Atlas V3: Real-time collaboration without merge conflicts",
        subtitle: "Launch narrative, customer unlock, and staged rollout checklist.",
        notes: "High-contrast launch cover.",
      },
      {
        index: 2,
        role: "content",
        layoutType: "timeline",
        eyebrow: "04 · LAUNCH SEQUENCE",
        title: "Three controlled rollout waves over fourteen days",
        steps: [
          { code: "Day 1", title: "Early access", detail: "Enable for opt-in design partners" },
          { code: "Day 7", title: "Team rollout", detail: "Ship migration guide and live demo" },
          { code: "Day 14", title: "General release", detail: "Default for all new workspaces" },
        ],
        notes: "Launch timeline.",
      },
      {
        index: 3,
        role: "content",
        layoutType: "metrics-chart",
        eyebrow: "07 · READINESS CHECKS",
        title: "Illustrative pre-launch verification across engineering and GTM",
        kpis: [
          { label: "Reliability", value: "Pass", delta: "Load tested" },
          { label: "Enablement", value: "Ready", delta: "Docs live" },
        ],
        bars: [
          { label: "Core", value: 98, unit: "%", highlight: true },
          { label: "QA", value: 94, unit: "%" },
          { label: "Docs", value: 91, unit: "%" },
          { label: "Comms", value: 86, unit: "%" },
        ],
        notes: "Readiness bars.",
      },
    ],
  },
] as const;
