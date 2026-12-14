import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { withSlidesPage } from "./lib/browser.js";
import { cssColorToHex } from "./lib/colors.js";
import {
  LayoutIRSchema,
  type LayoutIR,
  type LayoutNode,
  type SlideIR,
  type TableCell,
  type TextNode,
} from "./lib/schemas.js";
import {
  CliUsageError,
  ensureDir,
  ensureParentDir,
  isDirectExecution,
  requireFlag,
} from "./lib/cli.js";

const USAGE =
  "npx tsx scripts/extract-dom.ts --html <deck.html> --out <layout_ir.json> --raster-dir <dir>";

export interface ExtractDomOptions {
  htmlPath: string;
  outPath: string;
  rasterDir: string;
}

type RawNode =
  | {
      type: "shape";
      x: number;
      y: number;
      w: number;
      h: number;
      fill_color: string | null;
      border_color: string | null;
      border_width_px: number;
      border_radius_px: number;
    }
  | {
      type: "text";
      x: number;
      y: number;
      w: number;
      h: number;
      text: string;
      font_family: string;
      font_size_px: number;
      font_weight: number;
      color: string;
      align: string;
      line_height_px: number;
    }
  | {
      type: "image";
      x: number;
      y: number;
      w: number;
      h: number;
      src: string;
      object_fit: "cover" | "contain";
    }
  | {
      type: "table";
      x: number;
      y: number;
      w: number;
      h: number;
      rows: number;
      cols: number;
      cells: Array<{
        row: number;
        col: number;
        text: string;
        fill_color: string | null;
        text_color: string;
        font_size_px: number;
        bold: boolean;
      }>;
    };

interface RawSlide {
  index: number;
  background_color: string;
  elements: RawNode[];
}

function normalizeTextAlign(rawAlign: string): TextNode["align"] {
  switch (rawAlign.toLowerCase()) {
    case "center":
      return "CENTER";
    case "right":
    case "end":
      return "RIGHT";
    case "justify":
      return "JUSTIFY";
    default:
      return "LEFT";
  }
}

function normalizeFontFamily(rawFamily: string): string {
  const first = rawFamily.split(",")[0]?.trim() ?? "";
  const cleaned = first.replace(/^["']|["']$/g, "").trim();
  return cleaned || "Inter";
}

function normalizeImageSrc(rawSrc: string): string {
  if (rawSrc.startsWith("file://")) {
    return fileURLToPath(rawSrc);
  }
  return rawSrc;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function convertRawSlidesToIR(rawSlides: RawSlide[]): LayoutIR {
  const slides: SlideIR[] = rawSlides.map((rawSlide) => {
    const bgHex = cssColorToHex(rawSlide.background_color) ?? "#FFFFFF";
    const elements: LayoutNode[] = [];
    let zCounter = 1;

    for (const raw of rawSlide.elements) {
      const id = `s${rawSlide.index}_n${zCounter}`;
      const base = {
        id,
        z_index: zCounter,
        x: round2(raw.x),
        y: round2(raw.y),
        w: round2(raw.w),
        h: round2(raw.h),
      };

      if (raw.type === "shape") {
        const fillHex = raw.fill_color ? cssColorToHex(raw.fill_color) : null;
        const borderHex = raw.border_color ? cssColorToHex(raw.border_color) : null;
        const borderWidth = borderHex ? round2(raw.border_width_px) : 0;
        if (!fillHex && (!borderHex || borderWidth <= 0)) {
          continue;
        }
        elements.push({
          ...base,
          type: "shape",
          fill_color: fillHex,
          border_color: borderWidth > 0 ? borderHex : null,
          border_width_px: borderWidth,
          border_radius_px: round2(raw.border_radius_px),
        });
        zCounter++;
      } else if (raw.type === "text") {
        const text = raw.text.trim();
        if (!text) continue;
        elements.push({
          ...base,
          type: "text",
          text,
          font_family: normalizeFontFamily(raw.font_family),
          font_size_px: round2(raw.font_size_px),
          font_weight: raw.font_weight,
          color: cssColorToHex(raw.color) ?? "#0F172A",
          align: normalizeTextAlign(raw.align),
          line_height_px: round2(raw.line_height_px),
        });
        zCounter++;
      } else if (raw.type === "image") {
        const src = normalizeImageSrc(raw.src);
        if (!src) continue;
        elements.push({
          ...base,
          type: "image",
          src,
          object_fit: raw.object_fit,
        });
        zCounter++;
      } else if (raw.type === "table") {
        if (raw.rows <= 0 || raw.cols <= 0) continue;
        const cells: TableCell[] = raw.cells.map((cell) => ({
          row: cell.row,
          col: cell.col,
          text: cell.text.trim(),
          fill_color: cell.fill_color ? cssColorToHex(cell.fill_color) : null,
          text_color: cssColorToHex(cell.text_color) ?? "#0F172A",
          font_size_px: round2(cell.font_size_px),
          bold: cell.bold,
        }));
        elements.push({
          ...base,
          type: "table",
          rows: raw.rows,
          cols: raw.cols,
          cells,
        });
        zCounter++;
      }
    }

    return {
      index: rawSlide.index,
      background_color: bgHex,
      elements,
    };
  });

  return LayoutIRSchema.parse({
    canvas: { width_px: 1280, height_px: 720 },
    slides,
  });
}

// Executed as plain JS strings in Chromium so tsx/esbuild keepNames (__name) never leaks into browser eval.
const BROWSER_MARK_RASTERS_SCRIPT = `(() => {
  const targets = [];
  const slideEls = Array.from(document.querySelectorAll(".slide-container"));

  function isEffectivelyHidden(el, stopAt) {
    let curr = el;
    while (curr && curr !== stopAt) {
      const style = window.getComputedStyle(curr);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        Number.parseFloat(style.opacity) === 0
      ) {
        return true;
      }
      curr = curr.parentElement;
    }
    return false;
  }

  slideEls.forEach((slideEl, sIdx) => {
    const ordinal = sIdx + 1;
    const candidates = Array.from(slideEl.querySelectorAll('svg, [data-rasterize="true"]'));
    let rasterIdx = 0;

    for (const el of candidates) {
      let ancestor = el.parentElement;
      let insideAnotherTarget = false;
      while (ancestor && ancestor !== slideEl) {
        if (ancestor.matches('svg, [data-rasterize="true"]')) {
          insideAnotherTarget = true;
          break;
        }
        ancestor = ancestor.parentElement;
      }
      if (insideAnotherTarget) continue;

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0.5 || rect.height <= 0.5 || isEffectivelyHidden(el, slideEl)) {
        continue;
      }

      rasterIdx++;
      // Always key by unique DOM ordinal sIdx so duplicate data-slide-index attributes cannot collide
      const key = "ord" + ordinal + "_r" + rasterIdx;
      el.setAttribute("data-extract-raster-key", key);
      targets.push({
        key,
        fileName:
          "slide_" +
          String(ordinal).padStart(2, "0") +
          "_raster_" +
          String(rasterIdx).padStart(2, "0") +
          ".png",
      });
    }
  });

  return targets;
})()`;

const BROWSER_EXTRACT_SCRIPT = `(() => {
  const SKIP_TAGS = new Set([
    "SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "META", "LINK", "HEAD", "BR"
  ]);
  const INLINE_TEXT_TAGS = new Set([
    "SPAN", "B", "STRONG", "I", "EM", "U", "BR", "SUB", "SUP", "SMALL", "MARK", "CODE", "A"
  ]);

  function isVisibleColor(raw) {
    const val = raw.trim().toLowerCase();
    if (!val || val === "transparent" || val === "none") return false;
    const rgbaComma = val.match(/^rgba\\([^,]+,[^,]+,[^,]+,\\s*([0-9.]+)\\s*\\)$/);
    if (rgbaComma) return Number.parseFloat(rgbaComma[1]) > 0.001;
    const slashAlpha = val.match(/\\/\\s*([0-9.]+%?)\\s*\\)$/);
    if (slashAlpha) {
      const token = slashAlpha[1];
      const num = token.endsWith("%")
        ? Number.parseFloat(token.slice(0, -1)) / 100
        : Number.parseFloat(token);
      return num > 0.001;
    }
    return true;
  }

  function parseFontWeight(raw) {
    if (raw === "normal") return 400;
    if (raw === "bold") return 700;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) ? parsed : 400;
  }

  function parseLineHeight(raw, fontSizePx) {
    if (!raw || raw === "normal") return fontSizePx * 1.2;
    const parsed = Number.parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : fontSizePx * 1.2;
  }

  function parseBorderRadiusPx(raw, width, height) {
    if (!raw) return 0;
    if (raw.endsWith("%")) {
      const pct = Number.parseFloat(raw.slice(0, -1));
      return Number.isFinite(pct) ? (pct / 100) * Math.min(width, height) : 0;
    }
    const parsed = Number.parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function getBorderSides(style) {
    const sides = [
      {
        side: "top",
        width: style.borderTopStyle === "none" ? 0 : Number.parseFloat(style.borderTopWidth) || 0,
        color: style.borderTopColor,
      },
      {
        side: "right",
        width: style.borderRightStyle === "none" ? 0 : Number.parseFloat(style.borderRightWidth) || 0,
        color: style.borderRightColor,
      },
      {
        side: "bottom",
        width: style.borderBottomStyle === "none" ? 0 : Number.parseFloat(style.borderBottomWidth) || 0,
        color: style.borderBottomColor,
      },
      {
        side: "left",
        width: style.borderLeftStyle === "none" ? 0 : Number.parseFloat(style.borderLeftWidth) || 0,
        color: style.borderLeftColor,
      },
    ];
    return sides.filter((s) => s.width > 0 && isVisibleColor(s.color));
  }

  function hasOwnVisualBox(style) {
    return isVisibleColor(style.backgroundColor) || getBorderSides(style).length > 0;
  }

  function canCollapseAsTextLeaf(el) {
    const childElements = Array.from(el.children);
    if (childElements.length === 0) return true;
    const parentDisplay = window.getComputedStyle(el).display;
    if (
      parentDisplay === "flex" ||
      parentDisplay === "inline-flex" ||
      parentDisplay === "grid" ||
      parentDisplay === "inline-grid"
    ) {
      return false;
    }
    for (const child of childElements) {
      if (child.getAttribute("data-raster-src")) return false;
      if (!INLINE_TEXT_TAGS.has(child.tagName)) return false;
      if (child.tagName === "BR") continue;
      const childStyle = window.getComputedStyle(child);
      if (childStyle.display !== "inline" || childStyle.position !== "static") return false;
      if (hasOwnVisualBox(childStyle)) return false;
      if (!canCollapseAsTextLeaf(child)) return false;
    }
    return true;
  }

  function sortPaintOrder(children) {
    return children
      .map((child, domIndex) => {
        const style = window.getComputedStyle(child);
        const isPositioned = style.position !== "static";
        const parsedZ =
          isPositioned && style.zIndex !== "auto" ? Number.parseInt(style.zIndex, 10) : 0;
        const layer = !isPositioned || style.zIndex === "auto" ? 0 : parsedZ < 0 ? -1 : 1;
        return { child, domIndex, layer, z: Number.isFinite(parsedZ) ? parsedZ : 0 };
      })
      .sort((a, b) => {
        if (a.layer !== b.layer) return a.layer - b.layer;
        if (a.z !== b.z) return a.z - b.z;
        return a.domIndex - b.domIndex;
      })
      .map((item) => item.child);
  }

  function resolveUniqueSlideIndex(rawAttr, ordinal, seen) {
    const candidate =
      rawAttr && /^\\d+$/.test(rawAttr.trim()) ? Number.parseInt(rawAttr.trim(), 10) : ordinal;
    let unique = candidate > 0 && !seen.has(candidate) ? candidate : ordinal;
    while (seen.has(unique)) {
      unique++;
    }
    seen.add(unique);
    return unique;
  }

  const slidesOut = [];
  const seenSlideIndices = new Set();
  const slideEls = Array.from(document.querySelectorAll(".slide-container"));

  slideEls.forEach((slideEl, sIdx) => {
    const slideIndex = resolveUniqueSlideIndex(
      slideEl.getAttribute("data-slide-index"),
      sIdx + 1,
      seenSlideIndices
    );

    const slideRect = slideEl.getBoundingClientRect();
    const slideStyle = window.getComputedStyle(slideEl);
    const elements = [];

    function pushTextFromElement(el, style, rect) {
      const text = el.innerText.trim();
      if (!text) return;

      const pl = Number.parseFloat(style.paddingLeft) || 0;
      const pr = Number.parseFloat(style.paddingRight) || 0;
      const pt = Number.parseFloat(style.paddingTop) || 0;
      const pb = Number.parseFloat(style.paddingBottom) || 0;
      const bl = Number.parseFloat(style.borderLeftWidth) || 0;
      const br = Number.parseFloat(style.borderRightWidth) || 0;
      const bt = Number.parseFloat(style.borderTopWidth) || 0;
      const bb = Number.parseFloat(style.borderBottomWidth) || 0;
      const fontSizePx = Number.parseFloat(style.fontSize) || 16;

      elements.push({
        type: "text",
        x: rect.left - slideRect.left + bl + pl,
        y: rect.top - slideRect.top + bt + pt,
        w: Math.max(1, rect.width - bl - br - pl - pr),
        h: Math.max(1, rect.height - bt - bb - pt - pb),
        text,
        font_family: style.fontFamily,
        font_size_px: fontSizePx,
        font_weight: parseFontWeight(style.fontWeight),
        color: style.color,
        align: style.textAlign,
        line_height_px: parseLineHeight(style.lineHeight, fontSizePx),
      });
    }

    function walk(el) {
      if (SKIP_TAGS.has(el.tagName)) return;

      const style = window.getComputedStyle(el);
      if (style.display === "none" || Number.parseFloat(style.opacity) === 0) {
        return;
      }

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0.5 || rect.height <= 0.5) {
        return;
      }

      const isHiddenSelf = style.visibility === "hidden";
      const x = rect.left - slideRect.left;
      const y = rect.top - slideRect.top;
      const w = rect.width;
      const h = rect.height;

      // Priority 1: Rasterized SVG or [data-rasterize="true"]
      const rasterSrc = el.getAttribute("data-raster-src");
      if (rasterSrc) {
        if (!isHiddenSelf) {
          elements.push({
            type: "image",
            x,
            y,
            w,
            h,
            src: rasterSrc,
            object_fit: "contain",
          });
        }
        return;
      }

      // Priority 2: TABLE
      if (el.tagName === "TABLE") {
        if (!isHiddenSelf) {
          const tableBg = isVisibleColor(style.backgroundColor) ? style.backgroundColor : null;
          const rowEls = Array.from(el.rows);
          const cells = [];
          let maxCols = 0;

          rowEls.forEach((tr, rowIdx) => {
            const trStyle = window.getComputedStyle(tr);
            const sectionEl = tr.parentElement;
            const sectionBg =
              sectionEl && sectionEl !== el
                ? (() => {
                    const secStyle = window.getComputedStyle(sectionEl);
                    return isVisibleColor(secStyle.backgroundColor)
                      ? secStyle.backgroundColor
                      : null;
                  })()
                : null;
            const trBg = isVisibleColor(trStyle.backgroundColor)
              ? trStyle.backgroundColor
              : sectionBg || tableBg;
            let colCursor = 0;

            Array.from(tr.cells).forEach((cell) => {
              const cellStyle = window.getComputedStyle(cell);
              const cellBg = isVisibleColor(cellStyle.backgroundColor)
                ? cellStyle.backgroundColor
                : trBg;
              const fontSizePx = Number.parseFloat(cellStyle.fontSize) || 16;
              const weight = parseFontWeight(cellStyle.fontWeight);

              cells.push({
                row: rowIdx,
                col: colCursor,
                text: cell.innerText.trim(),
                fill_color: cellBg,
                text_color: cellStyle.color,
                font_size_px: fontSizePx,
                bold: weight >= 600 || cell.tagName === "TH",
              });

              colCursor += Math.max(1, cell.colSpan || 1);
            });

            if (colCursor > maxCols) maxCols = colCursor;
          });

          if (rowEls.length > 0 && maxCols > 0) {
            elements.push({
              type: "table",
              x,
              y,
              w,
              h,
              rows: rowEls.length,
              cols: maxCols,
              cells,
            });
          }
        }
        return;
      }

      // Priority 3: IMG
      if (el.tagName === "IMG") {
        if (!isHiddenSelf) {
          const src = el.currentSrc || el.src;
          if (src) {
            elements.push({
              type: "image",
              x,
              y,
              w,
              h,
              src,
              object_fit: style.objectFit === "contain" ? "contain" : "cover",
            });
          }
        }
        return;
      }

      // Priority 4: Shape (backgroundColor / border)
      if (!isHiddenSelf) {
        const hasFill = isVisibleColor(style.backgroundColor);
        const visibleBorders = getBorderSides(style);
        const borderRadiusPx = parseBorderRadiusPx(style.borderTopLeftRadius, w, h);

        if (visibleBorders.length >= 1 && visibleBorders.length < 4) {
          // Partial borders (1-3 sides): emit fill shape + explicit thin edge bars so non-bordered sides stay clean
          if (hasFill) {
            elements.push({
              type: "shape",
              x,
              y,
              w,
              h,
              fill_color: style.backgroundColor,
              border_color: null,
              border_width_px: 0,
              border_radius_px: borderRadiusPx,
            });
          }
          for (const b of visibleBorders) {
            const barRect =
              b.side === "left"
                ? { x, y, w: b.width, h }
                : b.side === "right"
                  ? { x: x + w - b.width, y, w: b.width, h }
                  : b.side === "top"
                    ? { x, y, w, h: b.width }
                    : { x, y: y + h - b.width, w, h: b.width };
            elements.push({
              type: "shape",
              ...barRect,
              fill_color: b.color,
              border_color: null,
              border_width_px: 0,
              border_radius_px: 0,
            });
          }
        } else if (hasFill || visibleBorders.length === 4) {
          const primaryBorder = visibleBorders[0];
          elements.push({
            type: "shape",
            x,
            y,
            w,
            h,
            fill_color: hasFill ? style.backgroundColor : null,
            border_color: primaryBorder ? primaryBorder.color : null,
            border_width_px: primaryBorder ? primaryBorder.width : 0,
            border_radius_px: borderRadiusPx,
          });
        }
      }

      // Priority 5: Text leaf or recurse into children
      if (el instanceof HTMLElement && canCollapseAsTextLeaf(el)) {
        if (!isHiddenSelf) {
          pushTextFromElement(el, style, rect);
        }
        return;
      }

      if (!isHiddenSelf) {
        const fontSizePx = Number.parseFloat(style.fontSize) || 16;
        const preserveWhitespace = style.whiteSpace.startsWith("pre");
        for (const node of Array.from(el.childNodes)) {
          if (node.nodeType !== Node.TEXT_NODE) continue;
          const rawText = node.textContent || "";
          const text = preserveWhitespace ? rawText.trim() : rawText.replace(/\\s+/g, " ").trim();
          if (!text) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          const rangeRect = range.getBoundingClientRect();
          if (rangeRect.width <= 0.5 || rangeRect.height <= 0.5) continue;
          elements.push({
            type: "text",
            x: rangeRect.left - slideRect.left,
            y: rangeRect.top - slideRect.top,
            w: rangeRect.width,
            h: rangeRect.height,
            text,
            font_family: style.fontFamily,
            font_size_px: fontSizePx,
            font_weight: parseFontWeight(style.fontWeight),
            color: style.color,
            align: style.textAlign,
            line_height_px: parseLineHeight(style.lineHeight, fontSizePx),
          });
        }
      }

      for (const child of sortPaintOrder(Array.from(el.children))) {
        walk(child);
      }
    }

    for (const child of sortPaintOrder(Array.from(slideEl.children))) {
      walk(child);
    }

    slidesOut.push({
      index: slideIndex,
      background_color: slideStyle.backgroundColor,
      elements,
    });
  });

  return slidesOut;
})()`;

export async function extractDom(options: ExtractDomOptions): Promise<LayoutIR> {
  const absOutPath = path.resolve(options.outPath);
  const absRasterDir = path.resolve(options.rasterDir);
  ensureParentDir(absOutPath);
  ensureDir(absRasterDir);

  return withSlidesPage(options.htmlPath, async (page) => {
    // Step 1: Identify and rasterize top-level <svg> and [data-rasterize="true"] nodes
    const rasterTargets = (await page.evaluate(BROWSER_MARK_RASTERS_SCRIPT)) as Array<{
      key: string;
      fileName: string;
    }>;

    for (const target of rasterTargets) {
      const absPngPath = path.join(absRasterDir, target.fileName);
      const loc = page.locator(`[data-extract-raster-key="${target.key}"]`);
      await loc.screenshot({ path: absPngPath, omitBackground: true });
      await loc.evaluate((el, rasterSrc: string) => {
        el.setAttribute("data-raster-src", rasterSrc);
        el.removeAttribute("data-extract-raster-key");
      }, absPngPath);
    }

    // Step 2 & 3: Traverse DOM in paint order and classify nodes
    const rawSlides = (await page.evaluate(BROWSER_EXTRACT_SCRIPT)) as RawSlide[];
    const layoutIr = convertRawSlidesToIR(rawSlides);
    fs.writeFileSync(absOutPath, `${JSON.stringify(layoutIr, null, 2)}\n`, "utf-8");
    return layoutIr;
  });
}

async function runCli(): Promise<void> {
  const args = process.argv.slice(2);
  const htmlPath = requireFlag(args, "--html", USAGE);
  const outPath = requireFlag(args, "--out", USAGE);
  const rasterDir = requireFlag(args, "--raster-dir", USAGE);

  const ir = await extractDom({ htmlPath, outPath, rasterDir });
  const totalElements = ir.slides.reduce((acc, s) => acc + s.elements.length, 0);
  console.log(
    JSON.stringify({
      status: "ok",
      output: outPath,
      slides: ir.slides.length,
      elements: totalElements,
    })
  );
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
