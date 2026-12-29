import fs from "node:fs";
import path from "node:path";
import type { Page } from "playwright";
import { withSlidesPage } from "./lib/browser.js";
import {
  CliUsageError,
  ensureParentDir,
  getFlag,
  isDirectExecution,
  requireFlag,
} from "./lib/cli.js";

const USAGE =
  'npx tsx scripts/compile-pdf.ts --html <deck.html> --out <presentation.pdf> [--title "<Presentation Title>"]';

const PDF_PRINT_CSS = `
@page {
  size: 1280px 720px;
  margin: 0;
}
@media print {
  html,
  body {
    width: 1280px !important;
    margin: 0 !important;
    padding: 0 !important;
    gap: 0 !important;
    background: transparent !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  [data-sg-pdf-hide="true"] {
    display: none !important;
  }
  [data-sg-pdf-wrapper="true"] {
    display: block !important;
    width: 1280px !important;
    margin: 0 !important;
    padding: 0 !important;
    gap: 0 !important;
    border: none !important;
    box-shadow: none !important;
    background: transparent !important;
  }
  .slide-container {
    width: 1280px !important;
    height: 720px !important;
    margin: 0 !important;
    box-shadow: none !important;
    border-radius: 0 !important;
    overflow: hidden !important;
    break-inside: avoid !important;
    page-break-inside: avoid !important;
  }
  .slide-container[data-sg-pdf-slide="next"] {
    break-before: page !important;
    page-break-before: always !important;
  }
}
`;

export interface CompilePdfOptions {
  htmlPath: string;
  outPath: string;
  title?: string;
}

export interface CompilePdfOnPageOptions {
  outPath: string;
  title?: string;
}

export interface CompilePdfResult {
  status: "ok";
  output: string;
  slides: number;
  bytes: number;
}

export async function compilePdfOnPage(
  page: Page,
  options: CompilePdfOnPageOptions
): Promise<CompilePdfResult> {
  const absOutPath = path.resolve(options.outPath);
  ensureParentDir(absOutPath);

  const prep = await page.evaluate(
    ({ css, titleOverride }: { css: string; titleOverride: string | null }) => {
      const slides = Array.from(document.querySelectorAll(".slide-container"));
      if (slides.length === 0) {
        return { slideCount: 0, prevTitle: document.title };
      }

      const prevTitle = document.title;
      if (titleOverride) {
        document.title = titleOverride;
      }

      const keepAncestors = new Set<Element>();
      slides.forEach((slide, idx) => {
        slide.setAttribute("data-sg-pdf-slide", idx === 0 ? "first" : "next");
        let cur = slide.parentElement;
        while (cur && cur !== document.body && cur !== document.documentElement) {
          keepAncestors.add(cur);
          cur.setAttribute("data-sg-pdf-wrapper", "true");
          cur = cur.parentElement;
        }
      });

      // Hide non-slide top-level noise (e.g. preview headers) iteratively (avoiding inner functions so tsx keepNames never injects __name)
      if (document.body) {
        const stack: Element[] = [document.body];
        while (stack.length > 0) {
          const parent = stack.pop()!;
          for (const child of Array.from(parent.children)) {
            const tag = child.tagName.toUpperCase();
            if (tag === "STYLE" || tag === "SCRIPT" || tag === "LINK" || tag === "SVG") {
              continue;
            }
            if (child.classList.contains("slide-container")) {
              continue;
            }
            if (keepAncestors.has(child)) {
              stack.push(child);
              continue;
            }
            child.setAttribute("data-sg-pdf-hide", "true");
          }
        }
      }

      const styleEl = document.createElement("style");
      styleEl.setAttribute("data-sg-pdf-print", "true");
      styleEl.textContent = css;
      document.head.appendChild(styleEl);

      return { slideCount: slides.length, prevTitle };
    },
    { css: PDF_PRINT_CSS, titleOverride: options.title?.trim() || null }
  );

  if (prep.slideCount === 0) {
    throw new Error("No .slide-container elements found in input HTML.");
  }

  try {
    await page.pdf({
      path: absOutPath,
      width: "1280px",
      height: "720px",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: "0px", right: "0px", bottom: "0px", left: "0px" },
    });
  } finally {
    if (!page.isClosed()) {
      try {
        await page.evaluate((prevTitle: string) => {
          document.title = prevTitle;
          for (const el of Array.from(document.querySelectorAll("[data-sg-pdf-print]"))) {
            el.remove();
          }
          for (const el of Array.from(document.querySelectorAll("[data-sg-pdf-slide]"))) {
            el.removeAttribute("data-sg-pdf-slide");
          }
          for (const el of Array.from(document.querySelectorAll("[data-sg-pdf-wrapper]"))) {
            el.removeAttribute("data-sg-pdf-wrapper");
          }
          for (const el of Array.from(document.querySelectorAll("[data-sg-pdf-hide]"))) {
            el.removeAttribute("data-sg-pdf-hide");
          }
        }, prep.prevTitle);
      } catch {
        // Preserve primary error
      }
    }
  }

  const bytes = fs.statSync(absOutPath).size;
  return {
    status: "ok",
    output: options.outPath,
    slides: prep.slideCount,
    bytes,
  };
}

export async function compilePdf(options: CompilePdfOptions): Promise<CompilePdfResult> {
  return withSlidesPage(options.htmlPath, async (page) =>
    compilePdfOnPage(page, { outPath: options.outPath, title: options.title })
  );
}

async function runCli(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log(`Usage: ${USAGE}`);
    return;
  }
  const htmlPath = requireFlag(args, "--html", USAGE);
  const outPath = requireFlag(args, "--out", USAGE);
  const title = getFlag(args, "--title");

  const result = await compilePdf({ htmlPath, outPath, title });
  console.log(JSON.stringify(result));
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
