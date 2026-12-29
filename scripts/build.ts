import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { withSlidesPage } from "./lib/browser.js";
import {
  CliUsageError,
  ensureDir,
  getFlag,
  isDirectExecution,
} from "./lib/cli.js";
import { DeckPlanSchema, type DeckPlan, type LayoutIR, type QaReport } from "./lib/schemas.js";
import { parseSlideFilter, runQaScreenshotOnPage } from "./qa-screenshot.js";
import { extractDomOnPage } from "./extract-dom.js";
import { compilePdfOnPage } from "./compile-pdf.js";
import { compilePptxFromIR } from "./compile-pptx.js";
import { compileHtml } from "./compile-html.js";
import {
  compileGslides,
  type DriveApiSubset,
  type SlidesApiSubset,
} from "./compile-gslides.js";

const VALID_FORMATS = new Set<BuildFormat>(["pptx", "html", "pdf", "gslides"]);
const DEFAULT_FORMATS: BuildFormat[] = ["pptx", "html"];

const USAGE = [
  'npx tsx scripts/build.ts --workspace <dir> [--formats pptx,html,pdf] [--slides 1,3-5] [--allow-qa-issues] [--skip-qa] [--title "<Title>"]',
  'npx tsx scripts/build.ts --html <deck.html> [--plan <plan.json>] [--out-dir <dir>] [--formats pptx,html,pdf] [--allow-qa-issues] [--skip-qa]',
].join("\n  ");

export type BuildFormat = "pptx" | "html" | "pdf" | "gslides";

export interface BuildDeckOptions {
  workspaceDir?: string;
  htmlPath?: string;
  planPath?: string;
  plan?: DeckPlan;
  outDir?: string;
  formats?: BuildFormat[];
  slides?: number[];
  allowQaIssues?: boolean;
  skipQa?: boolean;
  title?: string;
  credentialsPath?: string;
  gslidesClients?: {
    slidesApi: SlidesApiSubset;
    driveApi: DriveApiSubset;
  };
}

export interface BuildDeckResult {
  status: "ok" | "qa_failed";
  workspace: string;
  slides: number;
  formats: BuildFormat[];
  qa?: {
    overflow_slides: number[];
    checked_slides?: number[];
    issue_count: number;
    warning_count: number;
    report_path: string;
  };
  outputs: {
    ir?: string;
    pptx?: string;
    html?: string;
    pdf?: string;
    gslides_url?: string;
  };
}

export function parseFormatsFlag(raw: string): BuildFormat[] {
  const parts = raw
    .split(",")
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);
  if (parts.length === 0) {
    throw new CliUsageError(`--formats cannot be empty.\nUsage:\n  ${USAGE}`);
  }
  const unique: BuildFormat[] = [];
  for (const part of parts) {
    if (!VALID_FORMATS.has(part as BuildFormat)) {
      throw new CliUsageError(
        `Unknown format "${part}". Expected comma-separated values from: pptx, html, pdf, gslides.\nUsage:\n  ${USAGE}`
      );
    }
    const fmt = part as BuildFormat;
    if (!unique.includes(fmt)) {
      unique.push(fmt);
    }
  }
  return unique;
}

function formatOutPath(absPath: string): string {
  const rel = path.relative(process.cwd(), absPath);
  const chosen = rel && !rel.startsWith("..") && !path.isAbsolute(rel) ? rel : absPath;
  return chosen.replace(/\\/g, "/");
}

export async function buildDeck(options: BuildDeckOptions): Promise<BuildDeckResult> {
  if (!options.workspaceDir && !options.htmlPath) {
    throw new CliUsageError(`Missing --workspace or --html.\nUsage:\n  ${USAGE}`);
  }

  const baseDir = path.resolve(
    options.workspaceDir ?? options.outDir ?? path.dirname(path.resolve(options.htmlPath!))
  );
  const outDir = path.resolve(options.outDir ?? baseDir);
  const htmlPath = path.resolve(options.htmlPath ?? path.join(baseDir, "deck.html"));

  if (!fs.existsSync(htmlPath)) {
    throw new Error(`Input HTML deck not found: ${htmlPath}`);
  }

  const defaultPlanPath = path.join(baseDir, "plan.json");
  const resolvedPlanPath = options.planPath
    ? path.resolve(options.planPath)
    : fs.existsSync(defaultPlanPath)
      ? defaultPlanPath
      : undefined;

  let plan = options.plan;
  if (!plan && resolvedPlanPath) {
    const rawPlan = fs.readFileSync(resolvedPlanPath, "utf-8");
    plan = DeckPlanSchema.parse(JSON.parse(rawPlan));
  }

  const formats = options.formats && options.formats.length > 0 ? [...options.formats] : [...DEFAULT_FORMATS];
  const needsPptx = formats.includes("pptx");
  const needsHtml = formats.includes("html");
  const needsPdf = formats.includes("pdf");
  const needsGslides = formats.includes("gslides");
  const needsIr = needsPptx || needsGslides;
  const needsQa = !options.skipQa;
  const needsBrowser = needsQa || needsPdf || needsIr;

  ensureDir(outDir);

  const qaDir = path.join(outDir, "qa");
  const rasterDir = path.join(outDir, "raster");
  const irPath = path.join(outDir, "layout_ir.json");
  const pptxPath = path.join(outDir, "presentation.pptx");
  const htmlOutPath = path.join(outDir, "presentation.html");
  const pdfOutPath = path.join(outDir, "presentation.pdf");
  const effectiveTitle = (options.title ?? plan?.meta.title ?? "").trim() || undefined;

  let qaReport: QaReport | undefined;
  let qaFailed = false;
  let ir: LayoutIR | undefined;
  let pdfSlidesCount = 0;
  const outputs: BuildDeckResult["outputs"] = {};

  // Reuse a single Chromium session for QA -> PDF -> DOM Extract in deterministic read-first order.
  if (needsBrowser) {
    await withSlidesPage(htmlPath, async (page) => {
      if (needsQa) {
        qaReport = await runQaScreenshotOnPage(page, {
          outDir: qaDir,
          plan,
          slides: options.slides,
        });
        qaFailed =
          qaReport.overflow_slides.length > 0 || (qaReport.issues?.length ?? 0) > 0;
        if (qaFailed && !options.allowQaIssues) {
          return;
        }
      }

      if (needsPdf) {
        const pdfRes = await compilePdfOnPage(page, {
          outPath: pdfOutPath,
          title: effectiveTitle,
        });
        pdfSlidesCount = pdfRes.slides;
        outputs.pdf = formatOutPath(pdfOutPath);
      }

      if (needsIr) {
        ir = await extractDomOnPage(page, {
          outPath: irPath,
          rasterDir,
          plan,
        });
        outputs.ir = formatOutPath(irPath);
      }
    });
  }

  const qaSummary = qaReport
    ? {
        overflow_slides: qaReport.overflow_slides,
        ...(qaReport.checked_slides ? { checked_slides: qaReport.checked_slides } : {}),
        issue_count: qaReport.issues?.length ?? 0,
        warning_count: qaReport.warnings?.length ?? 0,
        report_path: formatOutPath(path.join(qaDir, "qa_report.json")),
      }
    : undefined;

  if (qaFailed && !options.allowQaIssues) {
    return {
      status: "qa_failed",
      workspace: formatOutPath(outDir),
      slides: qaReport?.total_slides ?? 0,
      formats,
      ...(qaSummary ? { qa: qaSummary } : {}),
      outputs,
    };
  }

  let htmlSlidesCount = 0;

  if (needsPptx && ir) {
    await compilePptxFromIR(ir, pptxPath, { plan, title: effectiveTitle });
    outputs.pptx = formatOutPath(pptxPath);
  }

  if (needsHtml) {
    const htmlRes = await compileHtml({
      htmlPath,
      planPath: resolvedPlanPath,
      outPath: htmlOutPath,
      title: effectiveTitle,
    });
    htmlSlidesCount = htmlRes.slides;
    outputs.html = formatOutPath(htmlOutPath);
  }

  if (needsGslides && ir) {
    const gslidesRes = await compileGslides({
      irPath,
      title: effectiveTitle ?? "Presentation",
      plan,
      credentialsPath: options.credentialsPath,
      clients: options.gslidesClients,
    });
    outputs.gslides_url = gslidesRes.url;
  }

  const slideCount =
    qaReport?.total_slides ??
    ir?.slides.length ??
    (pdfSlidesCount || htmlSlidesCount);

  return {
    status: "ok",
    workspace: formatOutPath(outDir),
    slides: slideCount,
    formats,
    ...(qaSummary ? { qa: qaSummary } : {}),
    outputs,
  };
}

async function runCli(): Promise<void> {
  dotenv.config();
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log(`Usage:\n  ${USAGE}`);
    return;
  }

  const workspaceDir = getFlag(args, "--workspace");
  const htmlPath = getFlag(args, "--html");
  const planPath = getFlag(args, "--plan");
  const outDir = getFlag(args, "--out-dir");
  const formatsRaw = getFlag(args, "--formats");
  const slidesRaw = getFlag(args, "--slides");
  const title = getFlag(args, "--title");
  const allowQaIssues = args.includes("--allow-qa-issues");
  const skipQa = args.includes("--skip-qa");

  const formats = formatsRaw ? parseFormatsFlag(formatsRaw) : undefined;
  const slides = slidesRaw ? parseSlideFilter(slidesRaw) : undefined;

  const result = await buildDeck({
    workspaceDir,
    htmlPath,
    planPath,
    outDir,
    formats,
    slides,
    allowQaIssues,
    skipQa,
    title,
  });

  console.log(JSON.stringify(result, null, 2));
  if (result.status === "qa_failed") {
    process.exit(1);
  }
}

if (isDirectExecution(import.meta.url)) {
  runCli().catch((err: unknown) => {
    if (err instanceof CliUsageError) {
      console.error(err.message);
    } else {
      console.error(err instanceof Error ? err.message : err);
    }
    process.exit(1);
  });
}
