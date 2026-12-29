import fs from "node:fs";
import path from "node:path";
import type { Page } from "playwright";
import { withSlidesPage } from "./lib/browser.js";
import {
  DeckPlanSchema,
  QaReportSchema,
  type DeckPlan,
  type QaIssue,
  type QaReport,
  type QaSlideDetail,
} from "./lib/schemas.js";
import { loadTemplate } from "./lib/templates.js";
import {
  CliUsageError,
  ensureDir,
  getFlag,
  isDirectExecution,
  requireFlag,
} from "./lib/cli.js";

const USAGE =
  "npx tsx scripts/qa-screenshot.ts --html <deck.html> --out <qa_dir> [--plan <plan.json>] [--slides 1,3-5]";
const OVERFLOW_TOLERANCE_PX = 2;
const DEFAULT_LOW_WHITESPACE_THRESHOLD_PCT = 15;

export interface QaScreenshotOptions {
  htmlPath: string;
  outDir: string;
  planPath?: string;
  plan?: DeckPlan;
  slides?: number[];
}

export function parseSlideFilter(raw: string): number[] {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new CliUsageError(`--slides cannot be empty.\nUsage: ${USAGE}`);
  }
  const indices = new Set<number>();
  for (const part of trimmed.split(",")) {
    const token = part.trim();
    if (!token) {
      throw new CliUsageError(`Invalid empty slide entry in --slides "${raw}".\nUsage: ${USAGE}`);
    }
    const rangeMatch = token.match(/^(\d+)-(\d+)$/);
    if (rangeMatch) {
      const start = Number.parseInt(rangeMatch[1], 10);
      const end = Number.parseInt(rangeMatch[2], 10);
      if (start < 1 || end < start) {
        throw new CliUsageError(`Invalid slide range "${token}" in --slides.\nUsage: ${USAGE}`);
      }
      for (let n = start; n <= end; n++) {
        indices.add(n);
      }
      continue;
    }
    if (!/^\d+$/.test(token)) {
      throw new CliUsageError(`Invalid slide number "${token}" in --slides.\nUsage: ${USAGE}`);
    }
    const num = Number.parseInt(token, 10);
    if (num < 1) {
      throw new CliUsageError(`Slide numbers in --slides must be >= 1, got "${token}".\nUsage: ${USAGE}`);
    }
    indices.add(num);
  }
  return Array.from(indices).sort((a, b) => a - b);
}

interface RawSlideQaResult {
  rawSlideIndex: string | null;
  overflow: boolean;
  scroll_width: number;
  client_width: number;
  scroll_height: number;
  client_height: number;
  overflowing_children: number;
  overflow_details: string[];
  broken_images: string[];
  svg_text_count: number;
  chrome_overlaps: string[];
  estimated_whitespace_pct: number;
  css_warnings: Array<{ code: string; message: string }>;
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

// Executed as plain JS string in Chromium so tsx/esbuild keepNames (__name) never leaks into browser eval.
const BROWSER_QA_SLIDE_SCRIPT = `(function(el, tolerance) {
  function describeEl(node) {
    var tag = node.tagName.toLowerCase();
    var cls = typeof node.className === "string"
      ? node.className.trim().split(/\\s+/).filter(Boolean).slice(0, 2).join(".")
      : "";
    return cls ? tag + "." + cls : tag;
  }

  function isHiddenEl(node, stopAt) {
    var cur = node;
    while (cur && cur !== stopAt) {
      var st = window.getComputedStyle(cur);
      if (
        st.display === "none" ||
        st.visibility === "hidden" ||
        Number.parseFloat(st.opacity) <= 0.001
      ) {
        return true;
      }
      cur = cur.parentElement;
    }
    return false;
  }

  function hasDirectText(node) {
    for (var i = 0; i < node.childNodes.length; i++) {
      var cn = node.childNodes[i];
      if (cn.nodeType === Node.TEXT_NODE && (cn.textContent || "").trim().length > 0) {
        return true;
      }
    }
    return false;
  }

  function isVisibleColor(raw) {
    var val = (raw || "").trim().toLowerCase();
    if (!val || val === "transparent" || val === "none") return false;
    var rgba = val.match(/^rgba\\([^,]+,[^,]+,[^,]+,\\s*([0-9.]+)\\s*\\)$/);
    if (rgba) return Number.parseFloat(rgba[1]) > 0.001;
    var slash = val.match(/\\/\\s*([0-9.]+%?)\\s*\\)$/);
    if (slash) {
      var tok = slash[1];
      var num = tok.endsWith("%") ? Number.parseFloat(tok.slice(0, -1)) / 100 : Number.parseFloat(tok);
      return num > 0.001;
    }
    return true;
  }

  function hasBoxShadowBlurOrInset(rawShadow) {
    if (!rawShadow || rawShadow === "none") return false;
    var layers = [];
    var depth = 0;
    var start = 0;
    for (var i = 0; i < rawShadow.length; i++) {
      var ch = rawShadow[i];
      if (ch === "(") depth++;
      else if (ch === ")") depth = Math.max(0, depth - 1);
      else if (ch === "," && depth === 0) {
        layers.push(rawShadow.slice(start, i).trim());
        start = i + 1;
      }
    }
    var tail = rawShadow.slice(start).trim();
    if (tail) layers.push(tail);

    for (var l = 0; l < layers.length; l++) {
      var layer = layers[l];
      var tokens = [];
      var td = 0;
      var ts = -1;
      for (var k = 0; k < layer.length; k++) {
        var c = layer[k];
        if (c === "(") {
          if (ts === -1) ts = k;
          td++;
        } else if (c === ")") {
          td = Math.max(0, td - 1);
        } else if (/\\s/.test(c) && td === 0) {
          if (ts !== -1) {
            tokens.push(layer.slice(ts, k));
            ts = -1;
          }
        } else if (ts === -1) {
          ts = k;
        }
      }
      if (ts !== -1) tokens.push(layer.slice(ts));
      var lengths = [];
      for (var t = 0; t < tokens.length; t++) {
        if (tokens[t].toLowerCase() === "inset") return true;
        if (/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:px)?$/i.test(tokens[t])) {
          lengths.push(Number.parseFloat(tokens[t]));
        }
      }
      if (lengths.length >= 3 && Math.abs(lengths[2]) > 0.5) {
        return true;
      }
    }
    return false;
  }

  function hasNonEmptyPseudoText(node, pseudo) {
    var ps = window.getComputedStyle(node, pseudo);
    if (!ps || ps.display === "none" || ps.visibility === "hidden") return null;
    var raw = (ps.content || "").trim();
    if (!raw || raw === "none" || raw === "normal") return null;
    var m = raw.match(/^"(.*)"$/) || raw.match(/^'(.*)'$/);
    if (!m) return null;
    var text = m[1].replace(/\\\\./g, "").trim();
    return text.length > 0 ? text : null;
  }

  var containerRect = el.getBoundingClientRect();
  var containerOverflow =
    el.scrollHeight > el.clientHeight + tolerance ||
    el.scrollWidth > el.clientWidth + tolerance;

  var overflowingChildren = 0;
  var overflowDetails = [];
  if (containerOverflow) {
    overflowDetails.push(
      "slide container overflow (" +
        Math.round(el.scrollWidth) + "x" + Math.round(el.scrollHeight) +
        " > " + Math.round(el.clientWidth) + "x" + Math.round(el.clientHeight) + ")"
    );
  }

  var CLIP_MODES = { hidden: true, clip: true, auto: true, scroll: true };
  var directChildSet = new Set();
  for (var ci = 0; ci < el.children.length; ci++) {
    var child = el.children[ci];
    if (!(child instanceof HTMLElement)) continue;
    directChildSet.add(child);
    var cStyle = window.getComputedStyle(child);
    if (
      cStyle.display === "none" ||
      cStyle.visibility === "hidden" ||
      Number.parseFloat(cStyle.opacity) <= 0.001
    ) {
      continue;
    }

    var childRect = child.getBoundingClientRect();
    var childClipsY = Boolean(CLIP_MODES[cStyle.overflowY]);
    var childClipsX = Boolean(CLIP_MODES[cStyle.overflowX]);
    var childInternalOverflow =
      (childClipsY && child.clientHeight > 0 && child.scrollHeight > child.clientHeight + tolerance) ||
      (childClipsX && child.clientWidth > 0 && child.scrollWidth > child.clientWidth + tolerance);

    var childOutsideContainer =
      childRect.top < containerRect.top - tolerance ||
      childRect.left < containerRect.left - tolerance ||
      childRect.bottom > containerRect.bottom + tolerance ||
      childRect.right > containerRect.right + tolerance;

    if (childInternalOverflow || childOutsideContainer) {
      overflowingChildren++;
      var reasons = [];
      if (childInternalOverflow) {
        reasons.push(
          "internal " + Math.round(child.scrollWidth) + "x" + Math.round(child.scrollHeight) +
          " > " + Math.round(child.clientWidth) + "x" + Math.round(child.clientHeight)
        );
      }
      if (childOutsideContainer) {
        reasons.push("extends outside 1280x720 frame");
      }
      if (overflowDetails.length < 10) {
        overflowDetails.push(describeEl(child) + " (" + reasons.join(", ") + ")");
      }
    }
  }

  // Deep descendant checks: clipped card/grid overflow, text/table spill, broken images,
  // forbidden SVG <text>, forbidden CSS, chrome overlap, and occupancy whitespace grid.
  var brokenImages = [];
  var svgTextCount = 0;
  var cssWarnings = [];
  var seenCssWarnKeys = new Set();
  var textAndTableRects = [];

  // 64x36 occupancy grid (20px cells) for approximate open whitespace calculation
  var GRID_COLS = 64;
  var GRID_ROWS = 36;
  var grid = new Uint8Array(GRID_COLS * GRID_ROWS);
  var slideArea = Math.max(1, containerRect.width * containerRect.height);

  function markRectOnGrid(r) {
    var x0 = Math.max(0, Math.floor(((r.left - containerRect.left) / containerRect.width) * GRID_COLS));
    var x1 = Math.min(GRID_COLS, Math.ceil(((r.right - containerRect.left) / containerRect.width) * GRID_COLS));
    var y0 = Math.max(0, Math.floor(((r.top - containerRect.top) / containerRect.height) * GRID_ROWS));
    var y1 = Math.min(GRID_ROWS, Math.ceil(((r.bottom - containerRect.top) / containerRect.height) * GRID_ROWS));
    for (var gy = y0; gy < y1; gy++) {
      var rowOff = gy * GRID_COLS;
      for (var gx = x0; gx < x1; gx++) {
        grid[rowOff + gx] = 1;
      }
    }
  }

  function addCssWarn(code, message) {
    var key = code + "|" + message;
    if (seenCssWarnKeys.has(key) || cssWarnings.length >= 12) return;
    seenCssWarnKeys.add(key);
    cssWarnings.push({ code: code, message: message });
  }

  var allDescendants = el.querySelectorAll("*");
  for (var di = 0; di < allDescendants.length; di++) {
    var node = allDescendants[di];
    var tagName = node.tagName.toUpperCase();
    if (tagName === "SCRIPT" || tagName === "STYLE" || tagName === "NOSCRIPT" || tagName === "TEMPLATE") {
      continue;
    }
    if (isHiddenEl(node, el)) continue;

    // SVG <text> check
    if (node instanceof SVGElement) {
      if (tagName === "TEXT" && (node.textContent || "").trim().length > 0) {
        svgTextCount++;
      }
      if (tagName === "SVG") {
        var svgRect = node.getBoundingClientRect();
        var svgArea = svgRect.width * svgRect.height;
        if (svgRect.width > 1 && svgRect.height > 1 && svgArea / slideArea < 0.85) {
          markRectOnGrid(svgRect);
        }
      }
      continue;
    }

    if (!(node instanceof HTMLElement)) continue;
    var st = window.getComputedStyle(node);
    var rect = node.getBoundingClientRect();

    // Broken image check
    if (tagName === "IMG") {
      if (!node.complete || node.naturalWidth === 0) {
        brokenImages.push(node.getAttribute("src") || node.src || "(empty src)");
      } else if (rect.width > 1 && rect.height > 1) {
        var imgArea = rect.width * rect.height;
        if (imgArea / slideArea < 0.85) {
          markRectOnGrid(rect);
        }
      }
    }

    // Forbidden export CSS checks on rendered deck.html
    var backdrop = st.backdropFilter || st.webkitBackdropFilter || "none";
    if (backdrop && backdrop !== "none") {
      addCssWarn("FORBIDDEN_CSS_BACKDROP_FILTER", describeEl(node) + " uses unsupported backdrop-filter (" + backdrop + ")");
    }
    if (st.clipPath && st.clipPath !== "none") {
      addCssWarn("FORBIDDEN_CSS_CLIP_PATH", describeEl(node) + " uses unsupported clip-path (" + st.clipPath + ")");
    }
    if (hasBoxShadowBlurOrInset(st.boxShadow)) {
      addCssWarn("FORBIDDEN_CSS_SHADOW", describeEl(node) + " uses blurred or inset box-shadow skipped on export");
    }
    var bgClip = st.backgroundClip || st.webkitBackgroundClip || "";
    if (bgClip === "text") {
      addCssWarn("FORBIDDEN_CSS_GRADIENT_TEXT", describeEl(node) + " uses background-clip: text unsupported in native slides");
    }
    var beforeTxt = hasNonEmptyPseudoText(node, "::before");
    if (beforeTxt) {
      addCssWarn("PSEUDO_ELEMENT_TEXT", describeEl(node) + "::before injects text \\"" + beforeTxt.slice(0, 20) + "\\" which DOM extraction skips");
    }
    var afterTxt = hasNonEmptyPseudoText(node, "::after");
    if (afterTxt) {
      addCssWarn("PSEUDO_ELEMENT_TEXT", describeEl(node) + "::after injects text \\"" + afterTxt.slice(0, 20) + "\\" which DOM extraction skips");
    }

    if (rect.width <= 0.5 || rect.height <= 0.5) continue;

    // Deep descendant clipped overflow check (catches clipped text/tables inside nested cards & grids)
    if (!directChildSet.has(node)) {
      var hasTextOrTable =
        tagName === "TABLE" ||
        (node.innerText && node.innerText.trim().length > 0);
      if (hasTextOrTable) {
        var clipY =
          Boolean(CLIP_MODES[st.overflowY]) &&
          node.clientHeight > 0 &&
          node.scrollHeight > node.clientHeight + tolerance;
        var clipX =
          Boolean(CLIP_MODES[st.overflowX]) &&
          node.clientWidth > 0 &&
          node.scrollWidth > node.clientWidth + tolerance;
        if (clipY || clipX) {
          overflowingChildren++;
          if (overflowDetails.length < 10) {
            var clipMsg = clipY
              ? "clipped vertical " + Math.round(node.scrollHeight) + " > " + Math.round(node.clientHeight)
              : "clipped horizontal " + Math.round(node.scrollWidth) + " > " + Math.round(node.clientWidth);
            overflowDetails.push(describeEl(node) + " (" + clipMsg + ")");
          }
        }
      }
    }

    // Track leaf text and tables for slide-edge spill, chrome overlap, and whitespace occupancy
    var isLeafText = hasDirectText(node);
    var isTable = tagName === "TABLE";
    if (isLeafText || isTable) {
      textAndTableRects.push({ node: node, rect: rect, desc: describeEl(node), text: (node.innerText || "").trim().slice(0, 32) });
      markRectOnGrid(rect);

      if (!directChildSet.has(node)) {
        var outside =
          rect.top < containerRect.top - tolerance ||
          rect.left < containerRect.left - tolerance ||
          rect.bottom > containerRect.bottom + tolerance ||
          rect.right > containerRect.right + tolerance;
        if (outside) {
          // Only flag if not already counted via an ancestor clipping container
          overflowingChildren++;
          if (overflowDetails.length < 10) {
            overflowDetails.push(describeEl(node) + " (text/table extends outside 1280x720 frame)");
          }
        }
      }
    } else {
      // Mark compact visible visual boxes (cards, pills, chart bars) on whitespace occupancy grid
      var boxArea = rect.width * rect.height;
      var hasBoxFill = isVisibleColor(st.backgroundColor);
      var hasBoxBorder =
        (Number.parseFloat(st.borderTopWidth) > 0 && st.borderTopStyle !== "none" && isVisibleColor(st.borderTopColor)) ||
        (Number.parseFloat(st.borderBottomWidth) > 0 && st.borderBottomStyle !== "none" && isVisibleColor(st.borderBottomColor)) ||
        (Number.parseFloat(st.borderLeftWidth) > 0 && st.borderLeftStyle !== "none" && isVisibleColor(st.borderLeftColor)) ||
        (Number.parseFloat(st.borderRightWidth) > 0 && st.borderRightStyle !== "none" && isVisibleColor(st.borderRightColor));
      if ((hasBoxFill || hasBoxBorder) && boxArea / slideArea < 0.65) {
        markRectOnGrid(rect);
      }
    }
  }

  // Chrome overlap detection (slide numbers / progress strips colliding with content text or tables)
  var CHROME_SELECTOR =
    ".cm-slide-num, .fn-slide-num, .mb-footer-num, .mb-slide-num--dark, .nt-progress, .nt-slide-num, .pp-slide-num, .lt-slide-num, [data-qa-chrome='true']";
  var rawChromeNodes = Array.from(el.querySelectorAll(CHROME_SELECTOR)).filter(function(n) {
    return n instanceof HTMLElement && !isHiddenEl(n, el);
  });
  // Keep outermost matched chrome nodes so e.g. .nt-slide-num inside .nt-progress is checked once
  var chromeNodes = rawChromeNodes.filter(function(n) {
    return !rawChromeNodes.some(function(other) {
      return other !== n && other.contains(n);
    });
  });

  var chromeOverlaps = [];
  for (var chi = 0; chi < chromeNodes.length; chi++) {
    var chromeEl = chromeNodes[chi];
    var cRect = chromeEl.getBoundingClientRect();
    if (cRect.width <= 1 || cRect.height <= 1) continue;
    for (var ti = 0; ti < textAndTableRects.length; ti++) {
      var item = textAndTableRects[ti];
      if (
        item.node === chromeEl ||
        chromeEl.contains(item.node) ||
        item.node.contains(chromeEl)
      ) {
        continue;
      }
      var ow = Math.min(cRect.right, item.rect.right) - Math.max(cRect.left, item.rect.left);
      var oh = Math.min(cRect.bottom, item.rect.bottom) - Math.max(cRect.top, item.rect.top);
      if (ow > tolerance && oh > tolerance) {
        if (chromeOverlaps.length < 8) {
          chromeOverlaps.push(
            describeEl(chromeEl) +
              " overlaps " +
              item.desc +
              (item.text ? " (\\"" + item.text + "\\")" : "") +
              " by " +
              Math.round(ow) +
              "x" +
              Math.round(oh) +
              "px"
          );
        }
      }
    }
  }

  var occupiedCells = 0;
  for (var gi = 0; gi < grid.length; gi++) {
    occupiedCells += grid[gi];
  }
  var estimatedWhitespacePct = Math.round(((grid.length - occupiedCells) / grid.length) * 100);

  return {
    rawSlideIndex: el.getAttribute("data-slide-index"),
    overflow: containerOverflow || overflowingChildren > 0,
    scroll_width: el.scrollWidth,
    client_width: el.clientWidth,
    scroll_height: el.scrollHeight,
    client_height: el.clientHeight,
    overflowing_children: overflowingChildren,
    overflow_details: overflowDetails,
    broken_images: brokenImages,
    svg_text_count: svgTextCount,
    chrome_overlaps: chromeOverlaps,
    estimated_whitespace_pct: estimatedWhitespacePct,
    css_warnings: cssWarnings,
  };
})`;

export async function runQaScreenshotOnPage(
  page: Page,
  options: Omit<QaScreenshotOptions, "htmlPath">
): Promise<QaReport> {
  const absOutDir = path.resolve(options.outDir);
  ensureDir(absOutDir);

  let plan = options.plan;
  if (!plan && options.planPath) {
    const rawPlan = fs.readFileSync(path.resolve(options.planPath), "utf-8");
    plan = DeckPlanSchema.parse(JSON.parse(rawPlan));
  }

  let templateMinWhitespacePct: number | undefined;
  if (plan) {
    try {
      const loaded = loadTemplate(plan.design_system.template);
      templateMinWhitespacePct = loaded.manifest.density.min_whitespace_pct;
    } catch {
      // Ignore template lookup failure during QA so QA still runs on custom/unregistered templates
    }
  }

  const filterSet =
    options.slides && options.slides.length > 0 ? new Set(options.slides) : null;

  const slides = page.locator(".slide-container");
  const totalSlides = await slides.count();

  const failedFonts = await page.evaluate(() => {
    if (!document.fonts) return [];
    const failed = new Set<string>();
    document.fonts.forEach((face) => {
      if (face.status === "error") {
        failed.add(face.family.replace(/^["']|["']$/g, ""));
      }
    });
    return Array.from(failed).sort();
  });

  const seenIndices = new Set<number>();
  const checkedSlides: number[] = [];
  const overflowSlides: number[] = [];
  const screenshots: string[] = [];
  const details: QaSlideDetail[] = [];
  const issues: QaIssue[] = [];
  const warnings: QaIssue[] = [];

  for (const fontFamily of failedFonts) {
    warnings.push({
      severity: "warning",
      code: "FONT_LOAD_FAILED",
      message: `Font face "${fontFamily}" failed to load in Chromium and fell back to a system font.`,
    });
  }

  for (let i = 0; i < totalSlides; i++) {
    const slideLoc = slides.nth(i);
    const rawSlideIndex = await slideLoc.getAttribute("data-slide-index");
    const slideIndex = parseUniqueSlideIndex(rawSlideIndex, i + 1, seenIndices);

    if (filterSet && !filterSet.has(slideIndex)) {
      continue;
    }
    checkedSlides.push(slideIndex);

    const rawMeasurement = (await slideLoc.evaluate(
      (el, args: { script: string; tolerance: number }) => {
        const fn = (0, eval)(args.script) as (
          node: Element,
          tol: number
        ) => RawSlideQaResult;
        return fn(el, args.tolerance);
      },
      { script: BROWSER_QA_SLIDE_SCRIPT, tolerance: OVERFLOW_TOLERANCE_PX }
    )) as RawSlideQaResult;

    const measurement: QaSlideDetail = {
      slide_index: slideIndex,
      overflow: rawMeasurement.overflow,
      scroll_width: rawMeasurement.scroll_width,
      client_width: rawMeasurement.client_width,
      scroll_height: rawMeasurement.scroll_height,
      client_height: rawMeasurement.client_height,
      overflowing_children: rawMeasurement.overflowing_children,
      ...(rawMeasurement.overflow_details.length > 0
        ? { overflow_details: rawMeasurement.overflow_details }
        : {}),
      ...(rawMeasurement.broken_images.length > 0
        ? { broken_images: rawMeasurement.broken_images }
        : {}),
      ...(rawMeasurement.svg_text_count > 0
        ? { svg_text_count: rawMeasurement.svg_text_count }
        : {}),
      ...(rawMeasurement.chrome_overlaps.length > 0
        ? { chrome_overlaps: rawMeasurement.chrome_overlaps }
        : {}),
      estimated_whitespace_pct: rawMeasurement.estimated_whitespace_pct,
      ...(rawMeasurement.css_warnings.length > 0
        ? { css_warnings: rawMeasurement.css_warnings.map((w) => w.message) }
        : {}),
    };

    const fileName = `slide_${String(slideIndex).padStart(2, "0")}.png`;
    const absPngPath = path.join(absOutDir, fileName);
    await slideLoc.screenshot({ path: absPngPath });

    screenshots.push(formatReportPath(absPngPath));
    details.push(measurement);

    if (measurement.overflow) {
      overflowSlides.push(slideIndex);
      issues.push({
        severity: "error",
        slide_index: slideIndex,
        code: "OVERFLOW",
        message:
          rawMeasurement.overflow_details.length > 0
            ? `Slide ${slideIndex} overflow: ${rawMeasurement.overflow_details.join("; ")}`
            : `Slide ${slideIndex} overflows its 1280x720 frame.`,
      });
    }

    for (const src of rawMeasurement.broken_images) {
      issues.push({
        severity: "error",
        slide_index: slideIndex,
        code: "BROKEN_IMAGE",
        message: `Slide ${slideIndex} has a broken or unloaded image: ${src}`,
      });
    }

    if (rawMeasurement.svg_text_count > 0) {
      issues.push({
        severity: "error",
        slide_index: slideIndex,
        code: "FORBIDDEN_SVG_TEXT",
        message: `Slide ${slideIndex} contains ${rawMeasurement.svg_text_count} <text> element(s) inside <svg>; move labels to HTML so text remains editable.`,
      });
    }

    for (const overlap of rawMeasurement.chrome_overlaps) {
      issues.push({
        severity: "error",
        slide_index: slideIndex,
        code: "CHROME_OVERLAP",
        message: `Slide ${slideIndex} chrome overlap: ${overlap}`,
      });
    }

    for (const warn of rawMeasurement.css_warnings) {
      warnings.push({
        severity: "warning",
        slide_index: slideIndex,
        code: warn.code,
        message: `Slide ${slideIndex}: ${warn.message}`,
      });
    }

    const planSlide = plan
      ? (plan.slides.find((s) => s.index === slideIndex) ?? plan.slides[i])
      : undefined;
    const wsThreshold =
      planSlide?.role === "content" && templateMinWhitespacePct !== undefined
        ? templateMinWhitespacePct
        : !plan
          ? DEFAULT_LOW_WHITESPACE_THRESHOLD_PCT
          : undefined;
    if (
      wsThreshold !== undefined &&
      rawMeasurement.estimated_whitespace_pct < wsThreshold
    ) {
      warnings.push({
        severity: "warning",
        slide_index: slideIndex,
        code: "LOW_WHITESPACE",
        message: `Slide ${slideIndex} estimated whitespace is ${rawMeasurement.estimated_whitespace_pct}% (< ${wsThreshold}% target); consider trimming dense boxes or copy.`,
      });
    }
  }

  const report = QaReportSchema.parse({
    total_slides: totalSlides,
    ...(filterSet ? { checked_slides: checkedSlides } : {}),
    overflow_slides: overflowSlides,
    screenshots,
    details,
    issues,
    warnings,
    ...(failedFonts.length > 0 ? { failed_fonts: failedFonts } : {}),
  });

  const reportPath = path.join(absOutDir, "qa_report.json");
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf-8");
  return report;
}

export async function runQaScreenshot(options: QaScreenshotOptions): Promise<QaReport> {
  return withSlidesPage(options.htmlPath, async (page) => runQaScreenshotOnPage(page, options));
}

async function runCli(): Promise<void> {
  const args = process.argv.slice(2);
  const htmlPath = requireFlag(args, "--html", USAGE);
  const outDir = requireFlag(args, "--out", USAGE);
  const planPath = getFlag(args, "--plan");
  const slidesRaw = getFlag(args, "--slides");
  const slides = slidesRaw ? parseSlideFilter(slidesRaw) : undefined;

  const report = await runQaScreenshot({ htmlPath, outDir, planPath, slides });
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
