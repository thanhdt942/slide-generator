export interface WorkflowStepContent {
  readonly number: "01" | "02" | "03" | "04";
  readonly id: "plan" | "author" | "qa" | "compile";
  readonly title: string;
  readonly summary: string;
  readonly detailTag: string;
  readonly stagesLabel: string;
}

export const HOW_IT_WORKS_HEADER = {
  eyebrow: "6-STAGE DETERMINISTIC PIPELINE",
  headline: "Browser-grade layout precision. Native editable slides.",
  subheadline:
    "Most AI slide generators emit fragile raw XML or flatten slides into uneditable PNGs. slide-generator uses Chromium as a deterministic layout engine, verifies every slide visually, and compiles exact DOM geometry into real presentation primitives.",
} as const;

export const WORKFLOW_STEPS: readonly WorkflowStepContent[] = [
  {
    number: "01",
    id: "plan",
    title: "Plan outline & verify assets",
    summary:
      "The agent reads SKILL.md and the chosen template GUIDE.md, writes a Zod-validated plan.json (enforcing non-consecutive layout variety), validates via templates.ts, and HTTP-verifies image slots with fetch-assets.ts.",
    detailTag: "plan.json · assets.json",
    stagesLabel: "Stages 1–2",
  },
  {
    number: "02",
    id: "author",
    title: "Author fixed 16:9 HTML/CSS",
    summary:
      "scripts/templates.ts css resolves 7 core palette tokens plus derived WCAG 2.1 contrast roles into CSS custom properties. The agent composes a single-file 1280×720px deck.html with exact flexbox, grid, tables, and inline SVG diagrams.",
    detailTag: "template.css · deck.html",
    stagesLabel: "Stage 3",
  },
  {
    number: "03",
    id: "qa",
    title: "Run Playwright 2× Visual QA",
    summary:
      "scripts/qa-screenshot.ts renders every slide at 2× Retina in headless Chromium and flags vertical or horizontal DOM overflow in qa_report.json so the agent repairs clipping before export.",
    detailTag: "qa_report.json · 2× PNGs",
    stagesLabel: "Stage 4",
  },
  {
    number: "04",
    id: "compile",
    title: "Extract LayoutIR & compile natively",
    summary:
      "scripts/extract-dom.ts extracts paint-order bounding boxes, text runs, borders, rotations, and isolated SVG rasters into layout_ir.json — then compiles editable PowerPoint (.pptx) offline or Google Slides via batch API.",
    detailTag: "layout_ir.json · .pptx / Slides",
    stagesLabel: "Stages 5–6",
  },
] as const;

export const WORKFLOW_MOCKUP_DATA = {
  plan: {
    command:
      "npx tsx scripts/templates.ts validate --plan ./workspace/launch/plan.json",
    validationBadge: "valid: true · 0 errors · 0 warnings",
    outline: [
      { slide: "01", role: "cover", title: "2027 Field Launch Plan", layout: "orbital_cover" },
      { slide: "02", role: "content", title: "Dispatch coverage & stacked KPIs", layout: "anchor_kpi_stack" },
      { slide: "03", role: "content", title: "2x2 regional readiness positioning", layout: "positioning_matrix_2x2" },
      { slide: "04", role: "content", title: "Progressive quarter-dial rollout", layout: "dial_timeline" },
      { slide: "05", role: "content", title: "Grouped benchmark bars & spotlight", layout: "grouped_bar_spotlight" },
      { slide: "06", role: "closing", title: "Final HOLD / GO decision gate", layout: "decision_gate_closing" },
    ] as const,
  },
  author: {
    command:
      "npx tsx scripts/templates.ts css --plan ./workspace/launch/plan.json --out template.css",
    cssSnippet: `:root {
  --sg-ground: #F4F6FA;
  --sg-dark-ground: #0E1626;
  --sg-primary: #1E3A63;
  --sg-accent: #E84B1C;
  --sg-accent-on-dark: #E84B1C;  /* WCAG 4.70:1 */
  --sg-accent-on-light: #E84B1C; /* WCAG 3.56:1 */
}`,
    frameRules: [
      { label: "Canvas lock", value: "1280×720px · overflow: hidden" },
      { label: "Token purity", value: "Zero hardcoded hex in template CSS" },
      { label: "SVG guard", value: "No <text> inside <svg> · editable HTML labels" },
    ] as const,
  },
  qa: {
    command:
      "npx tsx scripts/qa-screenshot.ts --html ./workspace/launch/deck.html --out ./workspace/launch/qa",
    screenshotSrc: "/slides/mission-brief-5.png",
    screenshotAlt: "Playwright 2x Retina QA screenshot of Mission Brief grouped bar chart slide",
    reportJson: `{
  "total_slides": 12,
  "overflow_slides": [],
  "screenshots": [
    "qa/slide_01.png",
    "qa/slide_02.png",
    "..."
  ]
}`,
    checks: [
      { slide: "Horizontal & vertical overflow", status: "0 clipped slides" },
      { slide: "Retina PNG inspection", status: "2560×1440 captured" },
      { slide: "Auto-repair loop", status: "Up to 2 targeted fixes" },
    ] as const,
  },
  compile: {
    command:
      "npx tsx scripts/extract-dom.ts --html deck.html --out layout_ir.json --raster-dir raster && npx tsx scripts/compile-pptx.ts --ir layout_ir.json --out deck.pptx",
    primitives: [
      { label: "Text boxes & inline runs", detail: "Exact font, size, color, bold/italic & rotation" },
      { label: "Vector shapes & offset shadows", detail: "Native rounded rects, ellipses & hard shadows" },
      { label: "Native tables", detail: "Column widths, row heights, borders & cell padding" },
      { label: "Isolated SVG rasters", detail: "Charts & dials captured cleanly without label bleed" },
    ] as const,
    exports: [
      {
        format: "PowerPoint (.pptx)",
        detail: "100% offline LAYOUT_WIDE OOXML via PptxGenJS",
        badge: "Default · Offline",
      },
      {
        format: "Google Slides",
        detail: "EMU-scaled batch API (<=300 req/batch) + temp Drive cleanup",
        badge: "Optional API",
      },
    ] as const,
  },
} as const;
