import type {
  PalettePresetId,
  PresentationType,
  SlideModel,
  VisualStyleId,
} from "../lib/generation/types";

export interface NavItem {
  readonly label: string;
  readonly href: string;
}

export interface QuickPromptSuggestion {
  readonly id: string;
  readonly label: string;
  readonly prompt: string;
  readonly presentationType: PresentationType;
  readonly visualStyle: VisualStyleId;
  readonly palettePreset: PalettePresetId;
  readonly deckTitle: string;
  readonly agentSummary: string;
  readonly slides: readonly SlideModel[];
}

export const SITE_BRAND = {
  name: "SlideFlow AI",
  copyrightYear: 2026,
  tagline: "Transform an idea into a clear story and a beautifully designed presentation.",
  skillAttribution:
    "Powered by the open Slide Generator 6-stage HTML-to-editable-deck architecture.",
  repositoryUrl: "https://github.com/thanhdt942/slide-generator",
  contactHref: "mailto:hello@slideflow-ai.example",
  contactLabel: "hello@slideflow-ai.example",
} as const;

export const NAV_ITEMS: readonly NavItem[] = [
  { label: "Product", href: "#capabilities" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Templates", href: "#showcase" },
  { label: "FAQ", href: "#faq" },
] as const;

export const HERO_CONTENT = {
  headline: "Turn your ideas into stunning slides.",
  subheadline:
    "Describe your topic. Our AI researches, writes, and designs a presentation you can actually be proud of.",
  primaryPlaceholder: "Create a 10-slide pitch deck for my AI startup...",
  cyclingPlaceholders: [
    "Create a 10-slide pitch deck for my AI startup...",
    "Build an 8-slide Q3 marketing strategy for a B2B SaaS launch...",
    "Summarize our quarterly product roadmap into an executive readout...",
    "Design a clear 10-slide seminar deck on distributed systems...",
  ] as readonly string[],
  ctaLabel: "Generate presentation",
  navCtaLabel: "Create a presentation",
} as const;

export const HERO_QUICK_PROMPTS: readonly QuickPromptSuggestion[] = [
  {
    id: "startup-pitch",
    label: "Startup pitch deck",
    prompt:
      "Create a 10-slide pitch deck for my AI startup automating clinical handoff workflows",
    presentationType: "pitch-deck",
    visualStyle: "clean-minimal",
    palettePreset: "strategic-indigo",
    deckTitle: "Meridian Health — Series A Pitch",
    agentSummary:
      "Structured a 10-slide investor narrative: problem tension, workflow architecture, illustrative unit model, and rollout milestones.",
    slides: [
      {
        index: 1,
        role: "cover",
        layoutType: "cover",
        dark: true,
        eyebrow: "SERIES A NARRATIVE · 10 SLIDES",
        title: "Clinical handoffs without the midnight paperwork",
        subtitle:
          "How Meridian structures shift notes, flags patient risk early, and returns time to care teams.",
        notes: "Cover slide anchors the operational pain and outcome.",
      },
      {
        index: 2,
        role: "content",
        layoutType: "problem-split",
        eyebrow: "01 · THE BOTTLENECK",
        title: "Shift transitions drop critical context across fragmented tools",
        columns: [
          {
            heading: "Manual handoff reality",
            tag: "Status quo",
            points: [
              "Clinicians re-read three disconnected chart tabs",
              "Verbal updates omit overnight medication changes",
              "Documentation spills 90 minutes past shift end",
            ],
          },
          {
            heading: "Structured AI synthesis",
            tag: "Meridian",
            points: [
              "Distills EHR timeline into one prioritized brief",
              "Highlights unresolved escalations at the top",
              "Keeps clinician sign-off fast and auditable",
            ],
          },
        ],
        takeaway: "Clarity at shift change reduces cognitive load before care begins.",
        notes: "Two-column tension framing.",
      },
      {
        index: 3,
        role: "content",
        layoutType: "metrics-chart",
        eyebrow: "02 · PILOT OUTCOME MODEL",
        title: "Illustrative handoff speed across four inpatient wards",
        kpis: [
          { label: "Handoff Prep", value: "-41%", delta: "Sample pilot" },
          { label: "Audit Coverage", value: "98%", delta: "Checklist" },
          { label: "Rollout Window", value: "3 wks", delta: "Per site" },
        ],
        bars: [
          { label: "Ward A", value: 46, unit: "idx" },
          { label: "Ward B", value: 68, unit: "idx" },
          { label: "Ward C", value: 84, unit: "idx" },
          { label: "Ward D", value: 94, unit: "idx", highlight: true },
        ],
        takeaway: "Consistent templates accelerate cross-ward onboarding.",
        notes: "Data visual slide with paired KPIs.",
      },
      {
        index: 4,
        role: "content",
        layoutType: "architecture-flow",
        eyebrow: "03 · DEPLOYMENT ARCHITECTURE",
        title: "Four-step integration inside existing hospital systems",
        steps: [
          {
            code: "01",
            title: "Read-only sync",
            detail: "Ingests structured FHIR events without manual entry",
          },
          {
            code: "02",
            title: "Risk ranking",
            detail: "Surfaces open labs, vitals shifts, and pending orders",
          },
          {
            code: "03",
            title: "Brief review",
            detail: "Outgoing nurse confirms summary in under two minutes",
          },
          {
            code: "04",
            title: "Write-back",
            detail: "Logs signed handoff note back to the system of record",
          },
        ],
        notes: "Clean four-node horizontal flow.",
      },
    ],
  },
  {
    id: "marketing-strategy",
    label: "Marketing strategy",
    prompt:
      "Build an 8-slide Q3 marketing strategy focused on product-led demand for a developer platform",
    presentationType: "marketing-strategy",
    visualStyle: "pastel-pop",
    palettePreset: "pastel-confetti",
    deckTitle: "Q3 Product-Led Growth Strategy",
    agentSummary:
      "Mapped buyer positioning, channel weightings, interactive content loops, and persona-specific proof points.",
    slides: [
      {
        index: 1,
        role: "cover",
        layoutType: "cover",
        dark: false,
        eyebrow: "Q3 MARKETING STRATEGY · 8 SLIDES",
        title: "Win developers with live proof, not static ad copy",
        subtitle:
          "Channel priorities, interactive storytelling loops, and launch milestones for Q3.",
        notes: "Editorial warm cream cover.",
      },
      {
        index: 2,
        role: "content",
        layoutType: "metrics-chart",
        eyebrow: "01 · CHANNEL ALLOCATION",
        title: "Rebalancing spend toward interactive technical workshops",
        kpis: [
          { label: "Core Plays", value: "4", delta: "Focused" },
          { label: "Primary Hub", value: "Docs", delta: "Interactive" },
          { label: "Cadence", value: "Bi-weekly", delta: "Releases" },
        ],
        bars: [
          { label: "Interactive", value: 88, unit: "%", highlight: true },
          { label: "Search", value: 72, unit: "%" },
          { label: "Partner", value: 54, unit: "%" },
          { label: "Paid", value: 31, unit: "%" },
        ],
        notes: "Channel weighting chart.",
      },
      {
        index: 3,
        role: "content",
        layoutType: "comparison-table",
        eyebrow: "02 · MESSAGE MATRIX",
        title: "Aligning each campaign asset to the buyer's real question",
        table: {
          headers: ["Segment", "Core Friction", "Lead Asset"],
          rows: [
            ["Platform Eng", "Toolchain sprawl", "Live architecture benchmark"],
            ["Startup CTO", "Time to first deploy", "5-minute interactive sandbox"],
            ["Security Lead", "Audit traceability", "Compliance readiness brief"],
          ],
        },
        notes: "Concise positioning table.",
      },
      {
        index: 4,
        role: "closing",
        layoutType: "takeaways",
        dark: false,
        eyebrow: "03 · Q3 EXECUTION FOCUS",
        title: "Ship three high-signal launches instead of twenty noisy campaigns",
        columns: [
          {
            heading: "Content standard",
            points: [
              "Every landing page opens with a real product walkthrough",
              "Retire unverified claims in favor of reproducible demos",
            ],
          },
          {
            heading: "Measurement discipline",
            points: [
              "Track interactive completion to qualified signup",
              "Review messaging resonance every Friday",
            ],
          },
        ],
        notes: "Closing priorities.",
      },
    ],
  },
  {
    id: "business-report",
    label: "Business report",
    prompt:
      "Create a 10-slide quarterly business report summarizing regional performance, margin drivers, and Q4 priorities",
    presentationType: "business-report",
    visualStyle: "mission-brief",
    palettePreset: "midnight-signal",
    deckTitle: "Q3 Executive Operations Review",
    agentSummary:
      "Distilled regional scorecards, delivery status matrix, operational risks, and Q4 executive approvals.",
    slides: [
      {
        index: 1,
        role: "cover",
        layoutType: "cover",
        dark: true,
        eyebrow: "QUARTERLY BUSINESS REPORT · 10 SLIDES",
        title: "Q3 Operations Readout & Q4 Readiness",
        subtitle:
          "Regional contribution, delivery variance, and capital allocation decisions for leadership.",
        notes: "Midnight technical brief cover.",
      },
      {
        index: 2,
        role: "content",
        layoutType: "metrics-chart",
        eyebrow: "01 · REGIONAL SCORECARD",
        title: "APAC and North America lead quarterly plan attainment",
        kpis: [
          { label: "Plan Pace", value: "96%", delta: "Sample" },
          { label: "Gross Margin", value: "+2.4pt", delta: "QoQ" },
          { label: "Open Risks", value: "2", delta: "Mitigated" },
        ],
        bars: [
          { label: "APAC", value: 94, unit: "%", highlight: true },
          { label: "NA", value: 89, unit: "%" },
          { label: "EMEA", value: 78, unit: "%" },
          { label: "LATAM", value: 71, unit: "%" },
        ],
        notes: "Regional attainment view.",
      },
      {
        index: 3,
        role: "content",
        layoutType: "comparison-table",
        eyebrow: "02 · WORKSTREAM HEALTH",
        title: "Delivery checkpoints across four strategic initiatives",
        table: {
          headers: ["Initiative", "Owner", "Status", "Target"],
          rows: [
            ["Enterprise onboarding", "Ops", "On track", "Nov 15"],
            ["Billing consolidation", "Finance", "On track", "Nov 30"],
            ["Self-serve analytics", "Product", "In review", "Dec 10"],
            ["Partner enablement", "GTM", "Watch", "Dec 18"],
          ],
        },
        notes: "Structured operational status table.",
      },
      {
        index: 4,
        role: "content",
        layoutType: "timeline",
        eyebrow: "03 · Q4 ROADMAP",
        title: "Three operating gates before fiscal year close",
        steps: [
          {
            code: "Oct",
            title: "Lock forecast",
            detail: "Align regional headcount and renewal targets",
          },
          {
            code: "Nov",
            title: "Clear blockers",
            detail: "Resolve onboarding lag in mid-market accounts",
          },
          {
            code: "Dec",
            title: "Annual plan",
            detail: "Publish board-approved budget and OKRs",
          },
        ],
        notes: "Quarterly milestone sequence.",
      },
    ],
  },
  {
    id: "educational-presentation",
    label: "Educational presentation",
    prompt:
      "Design an 8-slide educational seminar explaining how distributed consensus keeps cloud databases consistent",
    presentationType: "educational",
    visualStyle: "neo-tactile",
    palettePreset: "indigo-orange",
    deckTitle: "Distributed Consensus — Systems Seminar",
    agentSummary:
      "Built a question-led lesson arc: core mental model, leader election steps, failure trade-offs, and seminar exercise.",
    slides: [
      {
        index: 1,
        role: "cover",
        layoutType: "cover",
        dark: true,
        eyebrow: "SYSTEMS SEMINAR · 8 SLIDES",
        title: "How do distributed nodes agree when networks fail?",
        subtitle:
          "A visual introduction to quorums, leader election, and replicated state machines.",
        notes: "Question-led seminar title.",
      },
      {
        index: 2,
        role: "content",
        layoutType: "architecture-flow",
        eyebrow: "01 · REPLICATION LOOP",
        title: "How does a single client write commit across five replicas?",
        steps: [
          {
            code: "01",
            title: "Append",
            detail: "Leader writes the entry to its local log",
          },
          {
            code: "02",
            title: "Replicate",
            detail: "Followers persist entry and acknowledge term",
          },
          {
            code: "03",
            title: "Quorum",
            detail: "Majority acknowledgement marks entry committed",
          },
          {
            code: "04",
            title: "Apply",
            detail: "State machine advances and replies to client",
          },
        ],
        takeaway: "A commit is durable once a strict majority agrees on log order.",
        notes: "Step-by-step mental model.",
      },
      {
        index: 3,
        role: "content",
        layoutType: "problem-split",
        eyebrow: "02 · PARTITION BEHAVIOR",
        title: "What happens when a network split isolates two nodes?",
        columns: [
          {
            heading: "Minority side (2 of 5)",
            tag: "Cannot commit",
            points: [
              "Lacks majority quorum to accept writes",
              "Refuses stale commits to protect consistency",
            ],
          },
          {
            heading: "Majority side (3 of 5)",
            tag: "Stays available",
            points: [
              "Elects a new leader in higher term",
              "Reconciles minority log once link heals",
            ],
          },
        ],
        takeaway: "Intersecting majorities prevent split-brain divergence.",
        notes: "Contrast minority vs majority behavior.",
      },
      {
        index: 4,
        role: "closing",
        layoutType: "takeaways",
        dark: true,
        eyebrow: "03 · SEMINAR RECAP",
        title: "Key ideas to carry into Lab 4",
        columns: [
          {
            heading: "Safety first",
            points: [
              "Never commit without a strict quorum",
              "Terms monotonically fence stale leaders",
            ],
          },
          {
            heading: "Practical trade-off",
            points: [
              "Cross-region RTT sets write latency floor",
              "Read leases optimize local read throughput",
            ],
          },
        ],
        notes: "Recap grid before Q&A.",
      },
    ],
  },
] as const;

export const FINAL_CTA_CONTENT = {
  headline: "Your next great presentation starts here.",
  supportingCopy: "Go from a rough idea to a clear, compelling story.",
  ctaLabel: "Create my presentation",
} as const;

export const FOOTER_CONTENT = {
  navigation: [
    { label: "Product", href: "#capabilities" },
    { label: "How it works", href: "#how-it-works" },
    { label: "Templates", href: "#showcase" },
    { label: "Interactive demo", href: "#demo" },
    { label: "FAQ", href: "#faq" },
  ] as readonly NavItem[],
  productLinks: [
    {
      label: "Slide Generator Repository",
      href: SITE_BRAND.repositoryUrl,
      external: true,
    },
    {
      label: "Template Architecture",
      href: `${SITE_BRAND.repositoryUrl}/blob/main/templates/README.md`,
      external: true,
    },
    {
      label: "Workflow Specification",
      href: `${SITE_BRAND.repositoryUrl}/blob/main/SKILL.md`,
      external: true,
    },
  ] as const,
} as const;
