import type { GenerationHooks, SlideGenerationProvider } from "./provider";
import {
  DEFAULT_PALETTE_FOR_STYLE,
  FONT_PAIRING_FOR_STYLE,
  GENERATION_STAGES,
  validateGenerationRequest,
  type GeneratedDeck,
  type GenerationRequest,
  type NormalizedGenerationRequest,
  type PresentationType,
  type SlideArchetype,
  type SlideModel,
} from "./types";

export interface MockProviderOptions {
  readonly stageDelayMs?: number;
}

const SIMULATION_NOTICE =
  "Simulated front-end preview. No live AI backend is connected yet — connect the Slide Generator skill API through SlideGenerationProvider to generate and export real .pptx or Google Slides decks.";

const TYPE_LABEL: Readonly<Record<PresentationType, string>> = {
  "pitch-deck": "Investor Pitch Deck",
  "business-report": "Executive Business Report",
  "marketing-strategy": "Marketing Strategy",
  educational: "Educational Presentation",
  "product-launch": "Product Launch Brief",
};

function createAbortError(): Error {
  const err = new Error("Generation preview cancelled");
  err.name = "AbortError";
  return err;
}

function waitWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(createAbortError());
  }
  if (ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(createAbortError());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function buildBlueprintSlides(
  req: NormalizedGenerationRequest
): readonly SlideModel[] {
  const topicShort = req.displayTitle;
  const typeName = TYPE_LABEL[req.presentationType];
  const isDarkCover =
    req.visualStyle === "clean-minimal" ||
    req.visualStyle === "neo-tactile" ||
    req.visualStyle === "mission-brief";

  const fullCatalog: Record<PresentationType, readonly Omit<SlideModel, "index">[]> =
    {
      "pitch-deck": [
        {
          role: "cover",
          layoutType: "cover",
          dark: isDarkCover,
          eyebrow: `${typeName} · Sample Preview`,
          title: topicShort,
          subtitle:
            "Narrative arc, market thesis, product architecture, and execution plan structured for clarity.",
          notes: "Open with the core thesis in one crisp sentence.",
        },
        {
          role: "content",
          layoutType: "problem-split",
          eyebrow: "01 · The Problem",
          title: "Teams spend hours formatting instead of sharpening the decision",
          columns: [
            {
              heading: "Current workflow friction",
              tag: "Before",
              points: [
                "Research notes live across disconnected docs",
                "Generic templates force awkward copy cuts",
                "Manual alignment breaks right before meetings",
              ],
            },
            {
              heading: "Structured AI workflow",
              tag: "With clear storytelling",
              points: [
                "Synthesizes source notes into one narrative spine",
                "Matches each slide's layout to its argument",
                "Verifies visual balance before export",
              ],
            },
          ],
          takeaway: "Decision-makers remember coherent structure, not slide count.",
          notes: "Contrast the status quo with the proposed workflow.",
        },
        {
          role: "content",
          layoutType: "architecture-flow",
          eyebrow: "02 · How It Works",
          title: `End-to-end execution model for ${topicShort}`,
          steps: [
            {
              code: "01",
              title: "Ingest brief",
              detail: "Extract core claims, constraints, and audience priorities",
            },
            {
              code: "02",
              title: "Build narrative",
              detail: "Sequence slides with explicit transitions and takeaways",
            },
            {
              code: "03",
              title: "Compose visuals",
              detail: "Generate charts, tables, and varied 16:9 layouts",
            },
            {
              code: "04",
              title: "Verify & ship",
              detail: "Run visual overflow QA and export editable decks",
            },
          ],
          takeaway: "Every stage stays inspectable and editable by the team.",
          notes: "Walk investors through the technical moat in four clear stages.",
        },
        {
          role: "content",
          layoutType: "metrics-chart",
          eyebrow: "03 · Illustrative Unit Model",
          title: "Illustrative scenario: expansion trajectory across three quarters",
          kpis: [
            { label: "Sample Target", value: "3.4x", delta: "Illustrative" },
            { label: "Prep Cycle", value: "18 min", delta: "Sample" },
            { label: "Layout Variety", value: "100%", delta: "No repeats" },
          ],
          bars: [
            { label: "Q1 Pilot", value: 28, unit: "idx" },
            { label: "Q2 Launch", value: 54, unit: "idx" },
            { label: "Q3 Scale", value: 79, unit: "idx" },
            { label: "Q4 Target", value: 96, unit: "idx", highlight: true },
          ],
          takeaway: "Replace illustrative placeholders with verified traction metrics.",
          notes: "Note clearly that preview numbers are sample structure placeholders.",
        },
        {
          role: "content",
          layoutType: "comparison-table",
          eyebrow: "04 · Positioning",
          title: "Where structured AI design separates from legacy tools",
          table: {
            headers: ["Capability", "Legacy Templates", "SlideFlow Workflow"],
            rows: [
              ["Story structuring", "Blank canvas", "Guided narrative outline"],
              ["Layout selection", "Manual copy-paste", "Content-aware 16:9 grammar"],
              ["Visual overflow QA", "Eyeball check", "Automated layout audit"],
              ["Output editability", "Manual rebuild", "Native .pptx & Google Slides"],
            ],
          },
          notes: "Keep comparison grounded in structural product differences.",
        },
        {
          role: "content",
          layoutType: "timeline",
          eyebrow: "05 · Execution Roadmap",
          title: "Focused 12-month delivery milestones",
          steps: [
            {
              code: "Phase 1",
              title: "Core workflow",
              detail: "Brief synthesis, layout engine, and editable export",
            },
            {
              code: "Phase 2",
              title: "Brand kits",
              detail: "Custom palettes, typography systems, and team templates",
            },
            {
              code: "Phase 3",
              title: "Data links",
              detail: "Structured source ingestion and automated visual QA",
            },
          ],
          notes: "Highlight execution discipline over broad feature lists.",
        },
        {
          role: "closing",
          layoutType: "takeaways",
          dark: isDarkCover,
          eyebrow: "06 · Closing Summary",
          title: "Key decisions to align on next",
          columns: [
            {
              heading: "Core narrative locked",
              points: [
                "Clear problem-solution tension",
                "Distinct visual layout on every slide",
              ],
            },
            {
              heading: "Ready for real data",
              points: [
                "Connect live metrics before sharing",
                "Export natively to PowerPoint or Google Slides",
              ],
            },
          ],
          notes: "End with a direct call to discussion.",
        },
      ],
      "business-report": [
        {
          role: "cover",
          layoutType: "cover",
          dark: isDarkCover,
          eyebrow: `${typeName} · Sample Preview`,
          title: topicShort,
          subtitle:
            "Executive readout synthesizing operational performance, variance drivers, and next-quarter priorities.",
          notes: "Lead with the headline takeaway for leadership.",
        },
        {
          role: "content",
          layoutType: "metrics-chart",
          eyebrow: "01 · Executive Snapshot",
          title: "Sample scorecard highlighting regional contribution and pace",
          kpis: [
            { label: "Sample Plan", value: "94%", delta: "On track" },
            { label: "Cycle Time", value: "-22%", delta: "Illustrative" },
            { label: "Priority Tracks", value: "4", delta: "Active" },
          ],
          bars: [
            { label: "North", value: 84, unit: "%" },
            { label: "EMEA", value: 71, unit: "%" },
            { label: "APAC", value: 92, unit: "%", highlight: true },
            { label: "LATAM", value: 64, unit: "%" },
          ],
          takeaway: "Visual hierarchy surfaces variances before diving into tables.",
          notes: "Illustrative figures demonstrate chart layout density.",
        },
        {
          role: "content",
          layoutType: "comparison-table",
          eyebrow: "02 · Initiative Review",
          title: "Operational status across core quarterly workstreams",
          table: {
            headers: ["Workstream", "Owner", "Status", "Next Gate"],
            rows: [
              ["Enterprise onboarding", "Ops Lead", "On track", "Playbook sign-off"],
              ["Self-serve activation", "Product", "In review", "Funnel audit"],
              ["Margin optimization", "Finance", "On track", "Vendor renewal"],
              ["Support automation", "CX", "At risk", "Escalation SLA"],
            ],
          },
          notes: "Use scannable status tables rather than dense paragraphs.",
        },
        {
          role: "content",
          layoutType: "problem-split",
          eyebrow: "03 · Risk & Mitigation",
          title: "Two bottlenecks require cross-functional alignment this month",
          columns: [
            {
              heading: "Observed constraints",
              tag: "Signals",
              points: [
                "Longer procurement review cycles in enterprise accounts",
                "Reporting definitions vary across regional teams",
              ],
            },
            {
              heading: "Recommended actions",
              tag: "Mitigations",
              points: [
                "Standardize pre-security review brief packages",
                "Publish one weekly KPI glossary across regions",
              ],
            },
          ],
          takeaway: "Pair every risk callout directly with an owned mitigation.",
          notes: "Keep leadership discussion focused on unblockers.",
        },
        {
          role: "content",
          layoutType: "timeline",
          eyebrow: "04 · Next 90 Days",
          title: "Sequenced milestones for the upcoming operating quarter",
          steps: [
            {
              code: "Month 1",
              title: "Baseline reset",
              detail: "Align KPI definitions and close open review gates",
            },
            {
              code: "Month 2",
              title: "Execution sprint",
              detail: "Ship top workflow fixes and publish mid-quarter check",
            },
            {
              code: "Month 3",
              title: "Board readout",
              detail: "Audit outcomes and lock next quarter allocation",
            },
          ],
          notes: "Confirm owner accountability for each checkpoint.",
        },
        {
          role: "closing",
          layoutType: "takeaways",
          dark: isDarkCover,
          eyebrow: "05 · Decisions Needed",
          title: "Summary recommendations for leadership approval",
          columns: [
            {
              heading: "Approve resource shift",
              points: [
                "Prioritize onboarding automation ahead of Q4",
                "Keep weekly risk checkpoints lightweight",
              ],
            },
            {
              heading: "Review cadence",
              points: [
                "Share editable .pptx with department leads",
                "Revisit scorecard in 30 days",
              ],
            },
          ],
          notes: "Close with clear approvals required from the room.",
        },
      ],
      "marketing-strategy": [
        {
          role: "cover",
          layoutType: "cover",
          dark: isDarkCover,
          eyebrow: `${typeName} · Sample Preview`,
          title: topicShort,
          subtitle:
            "Audience positioning, channel mix, creative system, and campaign cadence in one cohesive deck.",
          notes: "Anchor the strategy around one crisp positioning insight.",
        },
        {
          role: "content",
          layoutType: "problem-split",
          eyebrow: "01 · Positioning Shift",
          title: "Move from feature checklists to product-led storytelling",
          columns: [
            {
              heading: "What buyers ignore",
              tag: "Noise",
              points: [
                "Generic AI promises without proof",
                "Fragmented messaging across channels",
              ],
            },
            {
              heading: "What earns attention",
              tag: "Signal",
              points: [
                "Live visual demonstrations of real outputs",
                "Clear before-and-after workflow comparisons",
              ],
            },
          ],
          takeaway: "Lead with tangible visual proof in the first five seconds.",
          notes: "Ground messaging pillars in buyer behavior.",
        },
        {
          role: "content",
          layoutType: "metrics-chart",
          eyebrow: "02 · Illustrative Channel Mix",
          title: "Sample budget allocation weighted toward high-intent channels",
          kpis: [
            { label: "Core Pillars", value: "4", delta: "Integrated" },
            { label: "Primary Focus", value: "Product", delta: "Demo-led" },
            { label: "Cadence", value: "Weekly", delta: "Test & learn" },
          ],
          bars: [
            { label: "Organic", value: 82, unit: "wt", highlight: true },
            { label: "Partner", value: 64, unit: "wt" },
            { label: "Paid", value: 48, unit: "wt" },
            { label: "Events", value: 36, unit: "wt" },
          ],
          takeaway: "Weight effort toward channels where product value is immediately visible.",
          notes: "Replace sample weights with channel plan targets.",
        },
        {
          role: "content",
          layoutType: "architecture-flow",
          eyebrow: "03 · Campaign Engine",
          title: "Turning one flagship insight into multi-channel assets",
          steps: [
            {
              code: "01",
              title: "Research hook",
              detail: "Publish one clear teardown or customer workflow study",
            },
            {
              code: "02",
              title: "Interactive proof",
              detail: "Pair story with a hands-on visual preview",
            },
            {
              code: "03",
              title: "Distribution",
              detail: "Adapt cleanly for search, newsletter, and partner briefs",
            },
            {
              code: "04",
              title: "Feedback loop",
              detail: "Track qualified signups and refine messaging weekly",
            },
          ],
          notes: "Keep creative production sustainable and repeatable.",
        },
        {
          role: "content",
          layoutType: "comparison-table",
          eyebrow: "04 · Audience Matrix",
          title: "Tailored value propositions by buyer persona",
          table: {
            headers: ["Audience", "Primary Goal", "Lead Proof Point"],
            rows: [
              ["Founders", "Investor-ready narrative", "Structured pitch flow"],
              ["Consultants", "Client polish at speed", "Editable .pptx geometry"],
              ["Marketers", "On-brand campaigns", "Locked palette & fonts"],
              ["Educators", "Clear visual lessons", "Scannable concept diagrams"],
            ],
          },
          notes: "Align copywriters and designers around one shared table.",
        },
        {
          role: "closing",
          layoutType: "takeaways",
          dark: isDarkCover,
          eyebrow: "05 · Launch Priorities",
          title: "Immediate actions to kick off the campaign",
          columns: [
            {
              heading: "This week",
              points: [
                "Finalize brand visual guidelines",
                "Build flagship interactive walkthrough",
              ],
            },
            {
              heading: "Next 30 days",
              points: [
                "Ship 3 vertical case-study decks",
                "Review conversion drop-offs weekly",
              ],
            },
          ],
          notes: "Confirm owners and launch date.",
        },
      ],
      educational: [
        {
          role: "cover",
          layoutType: "cover",
          dark: isDarkCover,
          eyebrow: `${typeName} · Sample Preview`,
          title: topicShort,
          subtitle:
            "Concept-first lesson flow combining clear mental models, visual comparisons, and active recall.",
          notes: "State the learning objective clearly on slide one.",
        },
        {
          role: "content",
          layoutType: "architecture-flow",
          eyebrow: "01 · Mental Model",
          title: "Breaking the core system into four understandable stages",
          steps: [
            {
              code: "Step 1",
              title: "Foundation",
              detail: "Define the core question and key terminology",
            },
            {
              code: "Step 2",
              title: "Mechanism",
              detail: "Show how inputs transform step-by-step",
            },
            {
              code: "Step 3",
              title: "Trade-offs",
              detail: "Compare real-world examples and edge cases",
            },
            {
              code: "Step 4",
              title: "Practice",
              detail: "Apply the model to a concrete exercise",
            },
          ],
          takeaway: "Visual scaffolding helps learners connect ideas before memorizing terms.",
          notes: "Pause after Step 2 to check understanding.",
        },
        {
          role: "content",
          layoutType: "problem-split",
          eyebrow: "02 · Core Distinction",
          title: "Common misconception vs. accurate conceptual model",
          columns: [
            {
              heading: "Common intuition",
              tag: "Myth",
              points: [
                "Treats complex systems as single black boxes",
                "Overlooks feedback loops and boundary conditions",
              ],
            },
            {
              heading: "Accurate framework",
              tag: "Model",
              points: [
                "Separates distinct layers with clear contracts",
                "Predicts behavior when inputs scale or fail",
              ],
            },
          ],
          notes: "Ask students which misconception felt most familiar.",
        },
        {
          role: "content",
          layoutType: "comparison-table",
          eyebrow: "03 · Side-by-Side Comparison",
          title: "Comparing approaches across clarity, cost, and trade-offs",
          table: {
            headers: ["Approach", "Strength", "Constraint", "Best Context"],
            rows: [
              ["Model A", "Simple to reason about", "Limited throughput", "Small scale"],
              ["Model B", "Balanced resilience", "Moderate setup", "Production default"],
              ["Model C", "High specialization", "Higher complexity", "Strict SLA needs"],
            ],
          },
          notes: "Highlight why context dictates the right choice.",
        },
        {
          role: "content",
          layoutType: "timeline",
          eyebrow: "04 · Guided Activity",
          title: "15-minute seminar exercise applying today's concept",
          steps: [
            {
              code: "0–5 min",
              title: "Diagnose",
              detail: "Identify the primary failure mode in the case prompt",
            },
            {
              code: "5–10 min",
              title: "Design",
              detail: "Sketch a revised flow addressing the root constraint",
            },
            {
              code: "10–15 min",
              title: "Debrief",
              detail: "Compare two group trade-offs against the rubric",
            },
          ],
          notes: "Keep timing visible during group breakout.",
        },
        {
          role: "closing",
          layoutType: "takeaways",
          dark: isDarkCover,
          eyebrow: "05 · Key Takeaways",
          title: "Three principles to carry into the next module",
          columns: [
            {
              heading: "Remember",
              points: [
                "Start from the underlying problem before naming tools",
                "Evaluate every design choice by its trade-offs",
              ],
            },
            {
              heading: "Further reading",
              points: [
                "Review the worked example in the handout",
                "Bring one open question to the next session",
              ],
            },
          ],
          notes: "End with an open Q&A prompt.",
        },
      ],
      "product-launch": [
        {
          role: "cover",
          layoutType: "cover",
          dark: isDarkCover,
          eyebrow: `${typeName} · Sample Preview`,
          title: topicShort,
          subtitle:
            "Launch readiness brief aligning product story, customer impact, rollout gates, and enablement.",
          notes: "Frame the launch around the customer unlock.",
        },
        {
          role: "content",
          layoutType: "problem-split",
          eyebrow: "01 · Customer Unlock",
          title: "What changes on day one for every team adopting this release",
          columns: [
            {
              heading: "Previous experience",
              tag: "Before",
              points: [
                "Fragmented manual steps across separate tools",
                "Inconsistent visual polish across teams",
              ],
            },
            {
              heading: "New release capability",
              tag: "After",
              points: [
                "Single guided flow from brief to polished output",
                "Repeatable quality guardrails built into every run",
              ],
            },
          ],
          takeaway: "Lead enablement with the concrete workflow improvement.",
          notes: "Keep before/after concrete and demonstrable.",
        },
        {
          role: "content",
          layoutType: "architecture-flow",
          eyebrow: "02 · Rollout Plan",
          title: "Staged launch sequence with clear readiness gates",
          steps: [
            {
              code: "Gate 1",
              title: "Internal dogfood",
              detail: "Verify edge cases and latency on real prompts",
            },
            {
              code: "Gate 2",
              title: "Design partners",
              detail: "Collect qualitative feedback on output quality",
            },
            {
              code: "Gate 3",
              title: "General release",
              detail: "Publish docs, walkthrough, and changelog together",
            },
            {
              code: "Gate 4",
              title: "Post-launch review",
              detail: "Audit adoption friction and ship rapid follow-ups",
            },
          ],
          notes: "Highlight explicit go/no-go criteria at each gate.",
        },
        {
          role: "content",
          layoutType: "metrics-chart",
          eyebrow: "03 · Readiness Signals",
          title: "Illustrative pre-launch quality checklist across core tracks",
          kpis: [
            { label: "QA Checks", value: "Pass", delta: "Zero overflow" },
            { label: "Docs & Guides", value: "Ready", delta: "Reviewed" },
            { label: "Rollout Mode", value: "Staged", delta: "Safe ramp" },
          ],
          bars: [
            { label: "Core UX", value: 96, unit: "%", highlight: true },
            { label: "QA Suite", value: 92, unit: "%" },
            { label: "Docs", value: 88, unit: "%" },
            { label: "Comms", value: 80, unit: "%" },
          ],
          takeaway: "Launch only when product quality and enablement clear the bar.",
          notes: "Sample bars illustrate readiness tracker visualization.",
        },
        {
          role: "content",
          layoutType: "comparison-table",
          eyebrow: "04 · Launch Ownership",
          title: "Cross-functional responsibilities across launch week",
          table: {
            headers: ["Function", "Deliverable", "Timing"],
            rows: [
              ["Product", "Release notes & demo script", "T-3 days"],
              ["Engineering", "Monitoring & rollback switch", "T-1 day"],
              ["Marketing", "Landing page & walkthrough", "Launch day"],
              ["Support", "FAQ & troubleshooting guide", "T-2 days"],
            ],
          },
          notes: "Confirm direct DRI for each row.",
        },
        {
          role: "closing",
          layoutType: "takeaways",
          dark: isDarkCover,
          eyebrow: "05 · Go / Hold Decision",
          title: "Final readiness sign-off and launch-day checklist",
          columns: [
            {
              heading: "Confirmed green",
              points: [
                "Core user journey verified end-to-end",
                "Documentation and FAQ aligned with shipped scope",
              ],
            },
            {
              heading: "Launch-day protocol",
              points: [
                "Monitor errors during first 24 hours",
                "Run 48-hour post-launch retrospective",
              ],
            },
          ],
          notes: "Conclude with an explicit GO / HOLD check.",
        },
      ],
    };

  const baseSlides = fullCatalog[req.presentationType];
  // Adapt deck length proportionally to requested slideCount (6 -> 5, 8 -> 6, 10/12 -> up to 7 rich distinct preview slides)
  const targetPreviewCount =
    req.slideCount === 6
      ? Math.min(5, baseSlides.length)
      : req.slideCount === 8
        ? Math.min(6, baseSlides.length)
        : baseSlides.length;

  const selected =
    targetPreviewCount < baseSlides.length
      ? [
          ...baseSlides.slice(0, targetPreviewCount - 1),
          baseSlides[baseSlides.length - 1],
        ]
      : baseSlides;

  // Guarantee non-consecutive identical layoutType across all selected slides
  const verified: SlideModel[] = [];
  const fallbackPool: readonly SlideArchetype[] = [
    "problem-split",
    "architecture-flow",
    "metrics-chart",
    "comparison-table",
    "timeline",
  ];

  selected.forEach((slide, idx) => {
    let layoutType = slide.layoutType;
    if (idx > 0 && verified[idx - 1].layoutType === layoutType) {
      layoutType =
        fallbackPool.find((candidate) => candidate !== verified[idx - 1].layoutType) ??
        "timeline";
    }
    verified.push({
      ...slide,
      index: idx + 1,
      layoutType,
    });
  });

  return verified;
}

export class MockSlideGenerationProvider implements SlideGenerationProvider {
  readonly mode = "simulation" as const;
  private readonly stageDelayMs: number;

  constructor(options: MockProviderOptions = {}) {
    this.stageDelayMs = options.stageDelayMs ?? 520;
  }

  async generate(
    request: GenerationRequest,
    hooks?: GenerationHooks
  ): Promise<GeneratedDeck> {
    const validated = validateGenerationRequest(request);
    if (!validated.ok) {
      throw new Error(validated.message);
    }
    const normalized = validated.value;
    const palettePreset = DEFAULT_PALETTE_FOR_STYLE[normalized.visualStyle];
    const fonts = FONT_PAIRING_FOR_STYLE[normalized.visualStyle];

    const stageDetails: readonly string[] = [
      `Analyzing "${normalized.displayTitle}" for ${TYPE_LABEL[normalized.presentationType].toLowerCase()} structure`,
      `Mapping ${normalized.slideCount}-slide narrative arc with non-repeating layouts`,
      `Applying ${normalized.visualStyle} layout grammar and ${palettePreset} palette`,
      `Checking 16:9 visual density and preparing interactive sample preview`,
    ];

    for (let i = 0; i < GENERATION_STAGES.length; i++) {
      const stage = GENERATION_STAGES[i];
      if (hooks?.signal?.aborted) {
        throw createAbortError();
      }
      hooks?.onStage?.({
        id: stage.id,
        index: stage.index,
        label: stage.label,
        detail: stageDetails[i] ?? stage.defaultDetail,
      });
      await waitWithAbort(this.stageDelayMs, hooks?.signal);
    }

    const slides = buildBlueprintSlides(normalized);

    return {
      id: `sim-${normalized.slug}-${normalized.visualStyle}`,
      mode: "simulation",
      simulationNotice: SIMULATION_NOTICE,
      topic: normalized.topic,
      title: normalized.displayTitle,
      presentationType: normalized.presentationType,
      visualStyle: normalized.visualStyle,
      palettePreset,
      requestedSlideCount: normalized.slideCount,
      slides,
      planPreview: {
        title: normalized.displayTitle,
        language: "en",
        design_system: {
          template: normalized.visualStyle,
          palette_preset: palettePreset,
          fonts: {
            heading: fonts.heading,
            body: fonts.body,
            mono: "JetBrains Mono",
          },
        },
        export_targets: ["pptx", "google-slides"],
        slides: slides.map((slide) => ({
          index: slide.index,
          layout_type: slide.layoutType,
          title: slide.title,
        })),
      },
    };
  }
}
