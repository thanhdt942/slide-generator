import type { SlideModel } from "../lib/generation/types";

export interface WorkflowStepContent {
  readonly number: "01" | "02" | "03" | "04";
  readonly id: "describe" | "story" | "design" | "export";
  readonly title: string;
  readonly summary: string;
  readonly detailTag: string;
}

export const HOW_IT_WORKS_HEADER = {
  eyebrow: "HOW IT WORKS",
  headline: "From rough brief to finished deck in four deliberate stages.",
  subheadline:
    "SlideFlow AI separates thinking from formatting so every slide earns its place before layout begins.",
} as const;

export const WORKFLOW_STEPS: readonly WorkflowStepContent[] = [
  {
    number: "01",
    id: "describe",
    title: "Describe your idea",
    summary:
      "Enter a topic, presentation goal, target audience, or source notes. SlideFlow AI captures the core message and constraints before designing a single slide.",
    detailTag: "Brief & source material",
  },
  {
    number: "02",
    id: "story",
    title: "Build the story",
    summary:
      "The workflow organizes raw points into a cohesive narrative arc and structured slide outline — pairing each argument with a distinct layout role.",
    detailTag: "Validated narrative plan",
  },
  {
    number: "03",
    id: "design",
    title: "Design every slide",
    summary:
      "Every 16:9 canvas is composed with clean visual hierarchy, crisp diagrams, charts, and role-based color tokens — never repeating the same layout back to back.",
    detailTag: "16:9 visual composition",
  },
  {
    number: "04",
    id: "export",
    title: "Refine and export",
    summary:
      "Automated visual QA checks overflow and alignment before you adjust details and export natively editable PowerPoint (.pptx) or Google Slides.",
    detailTag: "QA verified & editable",
  },
] as const;

export const WORKFLOW_MOCKUP_DATA = {
  brief: {
    prompt:
      "Prepare a 10-slide Series A pitch deck for our warehouse robotics platform targeting industrial logistics funds.",
    audience: "Institutional B2B investors",
    goal: "Show operational ROI and technical defensibility",
    attachments: [
      { name: "q3-pilot-notes.md", meta: "Source brief · 4.2 KB" },
      { name: "unit-economics.csv", meta: "Metrics summary · 1.8 KB" },
    ],
  },
  outline: [
    { slide: "01", role: "Cover", title: "Autonomous Pallet Orchestration", layout: "cover" },
    { slide: "02", role: "Tension", title: "Why legacy sorting stalls at peak volume", layout: "problem-split" },
    { slide: "03", role: "System", title: "Four-stage fleet routing architecture", layout: "architecture-flow" },
    { slide: "04", role: "Evidence", title: "Throughput gain across three fulfillment sites", layout: "metrics-chart" },
    { slide: "05", role: "Moat", title: "Hardware-agnostic orchestration comparison", layout: "comparison-table" },
    { slide: "06", role: "Next", title: "12-month deployment roadmap & milestones", layout: "timeline" },
  ] as const,
  qaChecks: [
    { slide: "Slide 01 · Cover", check: "1280×720 bounds & contrast", status: "Passed" },
    { slide: "Slide 02 · Split", check: "Zero vertical text overflow", status: "Passed" },
    { slide: "Slide 03 · Diagram", check: "Vector alignment & spacing", status: "Passed" },
    { slide: "Slide 04 · Metrics", check: "Native chart bars & labels", status: "Passed" },
  ] as const,
  exports: [
    {
      format: "PowerPoint (.pptx)",
      detail: "100% offline compilation · Editable text, shapes, and tables",
      badge: "Primary",
    },
    {
      format: "Google Slides",
      detail: "Native Slides API export when credentials are connected",
      badge: "Supported",
    },
    {
      format: "16:9 HTML Deck",
      detail: "Inspectable source deck verified in headless Chromium",
      badge: "Source",
    },
  ] as const,
} as const;

export const WORKFLOW_STEP_3_SAMPLE_SLIDE: SlideModel = {
  index: 3,
  role: "content",
  layoutType: "architecture-flow",
  eyebrow: "03 · FLEET ROUTING ARCHITECTURE",
  title: "Four-stage orchestration from dock scan to autonomous dispatch",
  steps: [
    { code: "01", title: "Scan", detail: "Capture pallet dimensions at inbound bay" },
    { code: "02", title: "Route", detail: "Assign lowest-congestion aisle path" },
    { code: "03", title: "Balance", detail: "Re-allocate robots during peak surges" },
    { code: "04", title: "Confirm", detail: "Sync slot completion back to WMS" },
  ],
  takeaway: "Each slide gets a layout matched to its structural argument.",
  notes: "Step 03 design preview.",
};
