import fs from "node:fs";
import path from "node:path";
import { withSlidesPage } from "./lib/browser.js";
import { QaReportSchema, type QaReport, type QaSlideDetail } from "./lib/schemas.js";
import { CliUsageError, ensureDir, isDirectExecution, requireFlag } from "./lib/cli.js";

const USAGE = "npx tsx scripts/qa-screenshot.ts --html <deck.html> --out <qa_dir>";
const OVERFLOW_TOLERANCE_PX = 2;

export interface QaScreenshotOptions {
  htmlPath: string;
  outDir: string;
}

function formatReportPath(absPath: string): string {
  const rel = path.relative(process.cwd(), absPath);
  const chosen = rel && !rel.startsWith("..") && !path.isAbsolute(rel) ? rel : absPath;
  return chosen.replace(/\\/g, "/");
}

function parseUniqueSlideIndex(
  rawAttr: string | null,
  ordinal: number,
  seen: Set<number>
): number {
  const candidate =
    rawAttr && /^\d+$/.test(rawAttr.trim()) ? Number.parseInt(rawAttr.trim(), 10) : ordinal;
  const normalized = candidate > 0 && !seen.has(candidate) ? candidate : ordinal;
  let unique = normalized;
  while (seen.has(unique)) {
    unique++;
  }
  seen.add(unique);
  return unique;
}

export async function runQaScreenshot(options: QaScreenshotOptions): Promise<QaReport> {
  const absOutDir = path.resolve(options.outDir);
  ensureDir(absOutDir);

  return withSlidesPage(options.htmlPath, async (page) => {
    const slides = page.locator(".slide-container");
    const totalSlides = await slides.count();

    const seenIndices = new Set<number>();
    const overflowSlides: number[] = [];
    const screenshots: string[] = [];
    const details: QaSlideDetail[] = [];

    for (let i = 0; i < totalSlides; i++) {
      const slideLoc = slides.nth(i);

      const rawMeasurement = await slideLoc.evaluate(
        (el, args: { tolerance: number }) => {
          const containerRect = el.getBoundingClientRect();
          const containerOverflow =
            el.scrollHeight > el.clientHeight + args.tolerance ||
            el.scrollWidth > el.clientWidth + args.tolerance;

          let overflowingChildren = 0;
          for (const child of Array.from(el.children)) {
            if (!(child instanceof HTMLElement)) continue;
            const style = window.getComputedStyle(child);
            if (
              style.display === "none" ||
              style.visibility === "hidden" ||
              Number.parseFloat(style.opacity) === 0
            ) {
              continue;
            }

            const childRect = child.getBoundingClientRect();
            const childInternalOverflow =
              (child.clientHeight > 0 && child.scrollHeight > child.clientHeight + args.tolerance) ||
              (child.clientWidth > 0 && child.scrollWidth > child.clientWidth + args.tolerance);

            const childOutsideContainer =
              childRect.top < containerRect.top - args.tolerance ||
              childRect.left < containerRect.left - args.tolerance ||
              childRect.bottom > containerRect.bottom + args.tolerance ||
              childRect.right > containerRect.right + args.tolerance;

            if (childInternalOverflow || childOutsideContainer) {
              overflowingChildren++;
            }
          }

          return {
            rawSlideIndex: el.getAttribute("data-slide-index"),
            overflow: containerOverflow || overflowingChildren > 0,
            scroll_width: el.scrollWidth,
            client_width: el.clientWidth,
            scroll_height: el.scrollHeight,
            client_height: el.clientHeight,
            overflowing_children: overflowingChildren,
          };
        },
        { tolerance: OVERFLOW_TOLERANCE_PX }
      );

      const slideIndex = parseUniqueSlideIndex(rawMeasurement.rawSlideIndex, i + 1, seenIndices);
      const measurement: QaSlideDetail = {
        slide_index: slideIndex,
        overflow: rawMeasurement.overflow,
        scroll_width: rawMeasurement.scroll_width,
        client_width: rawMeasurement.client_width,
        scroll_height: rawMeasurement.scroll_height,
        client_height: rawMeasurement.client_height,
        overflowing_children: rawMeasurement.overflowing_children,
      };

      const fileName = `slide_${String(slideIndex).padStart(2, "0")}.png`;
      const absPngPath = path.join(absOutDir, fileName);
      await slideLoc.screenshot({ path: absPngPath });

      screenshots.push(formatReportPath(absPngPath));
      details.push(measurement);
      if (measurement.overflow) {
        overflowSlides.push(slideIndex);
      }
    }

    const report = QaReportSchema.parse({
      total_slides: totalSlides,
      overflow_slides: overflowSlides,
      screenshots,
      details,
    });

    const reportPath = path.join(absOutDir, "qa_report.json");
    fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf-8");
    return report;
  });
}

async function runCli(): Promise<void> {
  const args = process.argv.slice(2);
  const htmlPath = requireFlag(args, "--html", USAGE);
  const outDir = requireFlag(args, "--out", USAGE);

  const report = await runQaScreenshot({ htmlPath, outDir });
  console.log(JSON.stringify(report, null, 2));
}

if (isDirectExecution(import.meta.url)) {
  runCli().catch((err: unknown) => {
    if (err instanceof CliUsageError) {
      console.error(err.message);
    } else {
      console.error(err);
    }
    process.exit(1);
  });
}
