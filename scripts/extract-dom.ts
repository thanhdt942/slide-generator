import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { withSlidesPage } from "./lib/browser.js";
import { cssColorToHex } from "./lib/colors.js";
import { ROTATION_EPSILON_DEG, normalizeRotationDeg } from "./lib/geometry.js";
import {
  LayoutIRSchema,
  type BorderStyle,
  type LayoutIR,
  type LayoutNode,
  type SlideIR,
  type TableCell,
  type TextNode,
  type TextRun,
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

interface RawTextRun {
  text: string;
  color: string;
  background_color: string | null;
  font_weight: number;
  italic: boolean;
  font_family: string;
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
      border_style?: BorderStyle;
      rotation_deg?: number;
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
      italic?: boolean;
      rotation_deg?: number;
      runs?: RawTextRun[];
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
        font_family?: string;
      }>;
      col_widths_px?: number[];
      row_heights_px?: number[];
      border_color?: string | null;
      border_width_px?: number;
      cell_padding_x_px?: number;
      cell_padding_y_px?: number;
    };

interface RawSlide {
  index: number;
  background_color: string;
  background_image?: string;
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

function normalizeNodeRotation(rawDeg: number | undefined): number | undefined {
  if (rawDeg === undefined || !Number.isFinite(rawDeg)) return undefined;
  const rounded = round2(normalizeRotationDeg(rawDeg));
  const normalized = rounded === -180 ? 180 : rounded;
  return Math.abs(normalized) > ROTATION_EPSILON_DEG ? normalized : undefined;
}

function normalizeTextRuns(
  rawRuns: RawTextRun[] | undefined,
  base: { color: string; font_weight: number; italic: boolean; font_family: string }
): TextRun[] | undefined {
  if (!rawRuns || rawRuns.length === 0) return undefined;

  const converted: TextRun[] = [];
  let hasDifference = false;

  for (const run of rawRuns) {
    if (!run.text) continue;
    const runColor = cssColorToHex(run.color) ?? base.color;
    const runBg = run.background_color ? cssColorToHex(run.background_color) : null;
    const runFont = normalizeFontFamily(run.font_family);
    const runWeight = run.font_weight;
    const runItalic = Boolean(run.italic);

    const diffColor = runColor !== base.color;
    const diffBg = runBg !== null;
    const diffWeight = runWeight !== base.font_weight;
    const diffItalic = runItalic !== base.italic;
    const diffFont = runFont !== base.font_family;

    if (diffColor || diffBg || diffWeight || diffItalic || diffFont) {
      hasDifference = true;
    }

    const entry: TextRun = { text: run.text };
    if (diffColor) entry.color = runColor;
    if (diffBg) entry.background_color = runBg;
    if (diffWeight) entry.font_weight = runWeight;
    if (diffItalic) entry.italic = runItalic;
    if (diffFont) entry.font_family = runFont;

    const prev = converted[converted.length - 1];
    if (
      prev &&
      prev.color === entry.color &&
      prev.background_color === entry.background_color &&
      prev.font_weight === entry.font_weight &&
      prev.italic === entry.italic &&
      prev.font_family === entry.font_family
    ) {
      prev.text += entry.text;
    } else {
      converted.push(entry);
    }
  }

  return hasDifference && converted.length > 0 ? converted : undefined;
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
        const borderStyle =
          borderWidth > 0 && (raw.border_style === "dashed" || raw.border_style === "dotted")
            ? raw.border_style
            : undefined;
        const rotationDeg = normalizeNodeRotation(raw.rotation_deg);
        elements.push({
          ...base,
          type: "shape",
          fill_color: fillHex,
          border_color: borderWidth > 0 ? borderHex : null,
          border_width_px: borderWidth,
          border_radius_px: round2(raw.border_radius_px),
          ...(borderStyle ? { border_style: borderStyle } : {}),
          ...(rotationDeg !== undefined ? { rotation_deg: rotationDeg } : {}),
        });
        zCounter++;
      } else if (raw.type === "text") {
        const baseFont = normalizeFontFamily(raw.font_family);
        const baseColor = cssColorToHex(raw.color) ?? "#0F172A";
        const baseItalic = Boolean(raw.italic);
        const runs = normalizeTextRuns(raw.runs, {
          color: baseColor,
          font_weight: raw.font_weight,
          italic: baseItalic,
          font_family: baseFont,
        });
        const rawJoined = runs ? runs.map((r) => r.text).join("") : raw.text.replace(/\r\n/g, "\n");
        const trimmed = rawJoined.trim();
        if (!trimmed) continue;
        // Keep `text` strictly equal to concatenated `runs` when runs are present so FIXED_RANGE indices stay exact
        const text = runs ? rawJoined : trimmed;
        const rotationDeg = normalizeNodeRotation(raw.rotation_deg);
        elements.push({
          ...base,
          type: "text",
          text,
          font_family: baseFont,
          font_size_px: round2(raw.font_size_px),
          font_weight: raw.font_weight,
          color: baseColor,
          align: normalizeTextAlign(raw.align),
          line_height_px: round2(raw.line_height_px),
          ...(baseItalic ? { italic: true } : {}),
          ...(rotationDeg !== undefined ? { rotation_deg: rotationDeg } : {}),
          ...(runs ? { runs } : {}),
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
          ...(cell.font_family ? { font_family: normalizeFontFamily(cell.font_family) } : {}),
        }));
        let colWidthsPx: number[] | undefined;
        if (raw.col_widths_px && raw.col_widths_px.length === raw.cols) {
          const sum = raw.col_widths_px.reduce((acc, v) => acc + v, 0);
          if (sum > 0 && base.w > 0) {
            const scaled = raw.col_widths_px.map((v) => Math.max(0.01, round2((v / sum) * base.w)));
            const prefixSum = scaled.slice(0, -1).reduce((acc, v) => acc + v, 0);
            const last = round2(base.w - prefixSum);
            if (last > 0.01) {
              scaled[scaled.length - 1] = last;
            }
            colWidthsPx = scaled;
          }
        }
        const rowHeightsPx =
          raw.row_heights_px && raw.row_heights_px.length === raw.rows
            ? raw.row_heights_px.map((v) => Math.max(1, round2(v)))
            : undefined;
        const borderHex = raw.border_color ? cssColorToHex(raw.border_color) : null;
        const borderWidth =
          borderHex && raw.border_width_px !== undefined && raw.border_width_px > 0
            ? round2(raw.border_width_px)
            : 0;
        elements.push({
          ...base,
          type: "table",
          rows: raw.rows,
          cols: raw.cols,
          cells,
          ...(colWidthsPx ? { col_widths_px: colWidthsPx } : {}),
          ...(rowHeightsPx ? { row_heights_px: rowHeightsPx } : {}),
          border_color: borderWidth > 0 ? borderHex : null,
          border_width_px: borderWidth,
          ...(raw.cell_padding_x_px !== undefined
            ? { cell_padding_x_px: Math.max(0, round2(raw.cell_padding_x_px)) }
            : {}),
          ...(raw.cell_padding_y_px !== undefined
            ? { cell_padding_y_px: Math.max(0, round2(raw.cell_padding_y_px)) }
            : {}),
        });
        zCounter++;
      }
    }

    return {
      index: rawSlide.index,
      background_color: bgHex,
      ...(rawSlide.background_image ? { background_image: normalizeImageSrc(rawSlide.background_image) } : {}),
      elements,
    };
  });

  return LayoutIRSchema.parse({
    canvas: { width_px: 1280, height_px: 720 },
    slides,
  });
}

// Executed as plain JS strings in Chromium so tsx/esbuild keepNames (__name) never leaks into browser eval.
const BROWSER_MARK_BACKGROUNDS_SCRIPT = `(() => {
  const captures = [];
  const sigToId = new Map();
  const slideEls = Array.from(document.querySelectorAll(".slide-container"));

  slideEls.forEach((slideEl, sIdx) => {
    const style = window.getComputedStyle(slideEl);
    const bgImage = style.backgroundImage;
    if (!bgImage || bgImage === "none") return;

    const sig = [
      style.backgroundColor,
      bgImage,
      style.backgroundSize,
      style.backgroundPosition,
      style.backgroundRepeat,
    ].join("|");

    let sigId = sigToId.get(sig);
    if (!sigId) {
      sigId = "bg_" + String(sigToId.size + 1).padStart(2, "0");
      sigToId.set(sig, sigId);
      const captureKey = "bg_cap_" + (sIdx + 1);
      slideEl.setAttribute("data-extract-bg-capture-key", captureKey);
      captures.push({
        sigId,
        captureKey,
        fileName: "bg_pattern_" + String(sigToId.size).padStart(2, "0") + ".png",
      });
    }
    slideEl.setAttribute("data-extract-bg-sig", sigId);
  });

  return captures;
})()`;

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
    const candidates = Array.from(slideEl.querySelectorAll('svg, img, [data-rasterize="true"]'));
    let rasterIdx = 0;

    for (const el of candidates) {
      const isExplicit = el.matches('svg, [data-rasterize="true"]');
      if (!isExplicit) {
        // Auto-rasterize loaded <img> nodes carrying a CSS filter (e.g. grayscale) so toning exports faithfully
        const imgStyle = window.getComputedStyle(el);
        if (!imgStyle.filter || imgStyle.filter === "none") continue;
        if (!(el.currentSrc || el.src)) continue;
        if (!el.complete || el.naturalWidth === 0) continue;
      }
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

  function splitTopLevelCommas(input) {
    const parts = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < input.length; i++) {
      const ch = input[i];
      if (ch === "(") depth++;
      else if (ch === ")") depth = Math.max(0, depth - 1);
      else if (ch === "," && depth === 0) {
        parts.push(input.slice(start, i).trim());
        start = i + 1;
      }
    }
    const tail = input.slice(start).trim();
    if (tail) parts.push(tail);
    return parts;
  }

  function tokenizeShadow(entry) {
    const tokens = [];
    let depth = 0;
    let start = -1;
    for (let i = 0; i < entry.length; i++) {
      const ch = entry[i];
      if (ch === "(") {
        if (start === -1) start = i;
        depth++;
      } else if (ch === ")") {
        depth = Math.max(0, depth - 1);
      } else if (/\\s/.test(ch) && depth === 0) {
        if (start !== -1) {
          tokens.push(entry.slice(start, i));
          start = -1;
        }
      } else if (start === -1) {
        start = i;
      }
    }
    if (start !== -1) tokens.push(entry.slice(start));
    return tokens;
  }

  function parseHardBoxShadows(rawShadow, fallbackColor) {
    if (!rawShadow || rawShadow === "none") return [];
    const results = [];
    for (const entry of splitTopLevelCommas(rawShadow)) {
      const tokens = tokenizeShadow(entry);
      if (tokens.some((t) => t.toLowerCase() === "inset")) continue;
      const lengths = [];
      let color = null;
      for (const tok of tokens) {
        if (/^[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:px)?$/i.test(tok)) {
          lengths.push(Number.parseFloat(tok));
        } else {
          color = tok;
        }
      }
      if (lengths.length < 2) continue;
      const dx = lengths[0];
      const dy = lengths[1];
      const blur = lengths[2] ?? 0;
      const spread = lengths[3] ?? 0;
      if (Math.abs(blur) > 0.5) continue;
      const resolvedColor = color || fallbackColor;
      if (!isVisibleColor(resolvedColor)) continue;
      if (Math.abs(dx) <= 0.5 && Math.abs(dy) <= 0.5 && spread <= 0.5) continue;
      results.push({ color: resolvedColor, dx, dy, spread });
    }
    return results;
  }

  function normalizeBorderStyle(raw) {
    if (raw === "dashed" || raw === "dotted") return raw;
    return "solid";
  }

  function getBorderSides(style) {
    const sides = [
      {
        side: "top",
        width: style.borderTopStyle === "none" ? 0 : Number.parseFloat(style.borderTopWidth) || 0,
        color: style.borderTopColor,
        style: normalizeBorderStyle(style.borderTopStyle),
      },
      {
        side: "right",
        width: style.borderRightStyle === "none" ? 0 : Number.parseFloat(style.borderRightWidth) || 0,
        color: style.borderRightColor,
        style: normalizeBorderStyle(style.borderRightStyle),
      },
      {
        side: "bottom",
        width: style.borderBottomStyle === "none" ? 0 : Number.parseFloat(style.borderBottomWidth) || 0,
        color: style.borderBottomColor,
        style: normalizeBorderStyle(style.borderBottomStyle),
      },
      {
        side: "left",
        width: style.borderLeftStyle === "none" ? 0 : Number.parseFloat(style.borderLeftWidth) || 0,
        color: style.borderLeftColor,
        style: normalizeBorderStyle(style.borderLeftStyle),
      },
    ];
    return sides.filter((s) => s.width > 0 && isVisibleColor(s.color));
  }

  function hasOwnVisualBox(style) {
    return (
      isVisibleColor(style.backgroundColor) ||
      getBorderSides(style).length > 0 ||
      parseHardBoxShadows(style.boxShadow, style.color).length > 0
    );
  }

  function isInlineHighlightMark(el, cs) {
    if (el.tagName !== "MARK") return false;
    if (cs.display !== "inline" || cs.position !== "static") return false;
    if (!isVisibleColor(cs.backgroundColor)) return false;
    if (getBorderSides(cs).length > 0) return false;
    if (parseHardBoxShadows(cs.boxShadow, cs.color).length > 0) return false;
    if (
      parseBorderRadiusPx(cs.borderTopLeftRadius, 100, 100) >= 2 ||
      parseBorderRadiusPx(cs.borderTopRightRadius, 100, 100) >= 2 ||
      parseBorderRadiusPx(cs.borderBottomRightRadius, 100, 100) >= 2 ||
      parseBorderRadiusPx(cs.borderBottomLeftRadius, 100, 100) >= 2
    ) {
      return false;
    }
    return true;
  }

  const IDENTITY_MAT = { a: 1, b: 0, c: 0, d: 1, valid: true };
  const INVALID_MAT = { a: 1, b: 0, c: 0, d: 1, valid: false };

  function composeTransformMatrix(parentMat, el, style) {
    if (!parentMat.valid) return parentMat;
    if (style.display === "inline" && el.tagName !== "IMG" && el.tagName !== "SVG") {
      return parentMat;
    }
    const raw = style.transform;
    if (!raw || raw === "none") return parentMat;
    try {
      const m = new DOMMatrix(raw);
      if (
        !m.is2D ||
        !Number.isFinite(m.a) ||
        !Number.isFinite(m.b) ||
        !Number.isFinite(m.c) ||
        !Number.isFinite(m.d)
      ) {
        return INVALID_MAT;
      }
      return {
        a: parentMat.a * m.a + parentMat.c * m.b,
        b: parentMat.b * m.a + parentMat.d * m.b,
        c: parentMat.a * m.c + parentMat.c * m.d,
        d: parentMat.b * m.c + parentMat.d * m.d,
        valid: true,
      };
    } catch {
      return INVALID_MAT;
    }
  }

  function extractPureRotationRad(mat) {
    if (!mat.valid) return null;
    const det = mat.a * mat.d - mat.b * mat.c;
    if (!(det > 0)) return null;
    const sx = Math.hypot(mat.a, mat.b);
    const sy = Math.hypot(mat.c, mat.d);
    if (Math.abs(sx - 1) > 0.01 || Math.abs(sy - 1) > 0.01) return null;
    const dot = (mat.a * mat.c + mat.b * mat.d) / (sx * sy);
    if (Math.abs(dot) > 0.05) return null;
    return Math.atan2(mat.b, mat.a);
  }

  function normalizeDegSigned(deg) {
    const shifted = ((((deg + 180) % 360) + 360) % 360) - 180;
    return shifted === -180 ? 180 : shifted;
  }

  function unrotateAabb(aabbW, aabbH, angleRad) {
    const c = Math.abs(Math.cos(angleRad));
    const s = Math.abs(Math.sin(angleRad));
    const det = c * c - s * s;
    if (Math.abs(det) > 0.1) {
      const uw = (aabbW * c - aabbH * s) / det;
      const uh = (aabbH * c - aabbW * s) / det;
      if (uw > 0.5 && uh > 0.5) return { w: uw, h: uh };
    }
    return { w: aabbW, h: aabbH };
  }

  function canCollapseAsTextLeaf(el) {
    // Check flex/grid before childElements.length === 0 so bare text inside flex-centered
    // badges, pills, and divider tiles falls through to Range.getBoundingClientRect().
    const parentDisplay = window.getComputedStyle(el).display;
    if (
      parentDisplay === "flex" ||
      parentDisplay === "inline-flex" ||
      parentDisplay === "grid" ||
      parentDisplay === "inline-grid"
    ) {
      return false;
    }
    const childElements = Array.from(el.children);
    if (childElements.length === 0) return true;
    for (const child of childElements) {
      if (child.getAttribute("data-raster-src")) return false;
      if (!INLINE_TEXT_TAGS.has(child.tagName)) return false;
      if (child.tagName === "BR") continue;
      const childStyle = window.getComputedStyle(child);
      if (childStyle.display !== "inline" || childStyle.position !== "static") return false;
      if (hasOwnVisualBox(childStyle) && !isInlineHighlightMark(child, childStyle)) return false;
      if (!canCollapseAsTextLeaf(child)) return false;
    }
    return true;
  }

  function collectInlineRuns(el, style) {
    if (el.children.length === 0) return undefined;
    const preserveWs = style.whiteSpace.startsWith("pre");
    const baseColor = style.color;
    const baseWeight = parseFontWeight(style.fontWeight);
    const baseItalic = style.fontStyle === "italic" || style.fontStyle === "oblique";
    const baseFont = style.fontFamily;
    const runs = [];
    let prevEndedWithSpace = true;

    function visit(node, color, bgColor, fontWeight, italic, fontFamily, textTransform) {
      if (node.nodeType === Node.TEXT_NODE) {
        let txt = (node.textContent || "").replace(/\\r\\n/g, "\\n");
        if (!preserveWs) {
          txt = txt.replace(/[ \\t\\n\\r\\f\\v]+/g, " ");
          if (prevEndedWithSpace && txt.startsWith(" ")) {
            txt = txt.slice(1);
          }
        }
        if (!txt) return;
        if (textTransform === "uppercase") txt = txt.toUpperCase();
        else if (textTransform === "lowercase") txt = txt.toLowerCase();
        prevEndedWithSpace = txt.endsWith(" ") || txt.endsWith("\\n");
        runs.push({
          text: txt,
          color,
          background_color: bgColor,
          font_weight: fontWeight,
          italic,
          font_family: fontFamily,
        });
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      if (node.tagName === "BR") {
        if (!preserveWs && runs.length > 0) {
          runs[runs.length - 1].text = runs[runs.length - 1].text.replace(/ +$/, "");
          if (!runs[runs.length - 1].text) runs.pop();
        }
        runs.push({
          text: "\\n",
          color,
          background_color: null,
          font_weight: fontWeight,
          italic,
          font_family: fontFamily,
        });
        prevEndedWithSpace = true;
        return;
      }
      const cs = window.getComputedStyle(node);
      if (cs.display === "none" || cs.visibility === "hidden" || Number.parseFloat(cs.opacity) === 0) {
        return;
      }
      const nextColor = cs.color;
      const nextBg = isInlineHighlightMark(node, cs) ? cs.backgroundColor : bgColor;
      const nextWeight = parseFontWeight(cs.fontWeight);
      const nextItalic = cs.fontStyle === "italic" || cs.fontStyle === "oblique";
      const nextFont = cs.fontFamily;
      for (const child of Array.from(node.childNodes)) {
        visit(child, nextColor, nextBg, nextWeight, nextItalic, nextFont, cs.textTransform);
      }
    }

    for (const child of Array.from(el.childNodes)) {
      visit(child, baseColor, null, baseWeight, baseItalic, baseFont, style.textTransform);
    }

    if (!preserveWs) {
      while (runs.length > 0) {
        const last = runs[runs.length - 1];
        last.text = last.text.replace(/ +$/, "");
        if (!last.text) runs.pop();
        else break;
      }
    }

    const hasDiff = runs.some(
      (r) =>
        r.color !== baseColor ||
        r.background_color !== null ||
        r.font_weight !== baseWeight ||
        r.italic !== baseItalic ||
        r.font_family !== baseFont
    );
    return hasDiff ? runs : undefined;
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
    const backgroundImage = slideEl.getAttribute("data-extract-bg-src") || undefined;
    const elements = [];

    function pushTextFromElement(el, style, boxX, boxY, boxW, boxH, angleRad, rotField) {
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
      const italic = style.fontStyle === "italic" || style.fontStyle === "oblique";
      const runs = collectInlineRuns(el, style);
      const innerW = Math.max(1, boxW - bl - br - pl - pr);
      const innerH = Math.max(1, boxH - bt - bb - pt - pb);
      const cx = boxX + boxW / 2;
      const cy = boxY + boxH / 2;
      const odx = (bl + pl - br - pr) / 2;
      const ody = (bt + pt - bb - pb) / 2;
      const cos = Math.cos(angleRad);
      const sin = Math.sin(angleRad);
      const tcx = cx + odx * cos - ody * sin;
      const tcy = cy + odx * sin + ody * cos;

      elements.push({
        type: "text",
        x: tcx - innerW / 2,
        y: tcy - innerH / 2,
        w: innerW,
        h: innerH,
        text,
        font_family: style.fontFamily,
        font_size_px: fontSizePx,
        font_weight: parseFontWeight(style.fontWeight),
        color: style.color,
        align: style.textAlign,
        line_height_px: parseLineHeight(style.lineHeight, fontSizePx),
        ...(italic ? { italic: true } : {}),
        ...rotField,
        ...(runs ? { runs } : {}),
      });
    }

    function emitHardShadows(style, x, y, w, h, borderRadiusPx, angleRad, rotField) {
      const shadows = parseHardBoxShadows(style.boxShadow, style.color);
      const cos = Math.cos(angleRad);
      const sin = Math.sin(angleRad);
      // Emit shadows back-to-front so CSS first shadow sits closest behind the element
      for (let i = shadows.length - 1; i >= 0; i--) {
        const sh = shadows[i];
        const sw = Math.max(1, w + sh.spread * 2);
        const shH = Math.max(1, h + sh.spread * 2);
        const scx = x + w / 2 + sh.dx * cos - sh.dy * sin;
        const scy = y + h / 2 + sh.dx * sin + sh.dy * cos;
        elements.push({
          type: "shape",
          x: scx - sw / 2,
          y: scy - shH / 2,
          w: sw,
          h: shH,
          fill_color: sh.color,
          border_color: null,
          border_width_px: 0,
          border_radius_px: borderRadiusPx > 0 ? Math.max(0, borderRadiusPx + sh.spread) : 0,
          ...rotField,
        });
      }
    }

    function walk(el, parentMat) {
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
      const rawX = rect.left - slideRect.left;
      const rawY = rect.top - slideRect.top;
      const rawW = rect.width;
      const rawH = rect.height;

      const totalMat = composeTransformMatrix(parentMat, el, style);
      const pureAngleRad = extractPureRotationRad(totalMat);
      const totalAngleDeg =
        pureAngleRad !== null ? normalizeDegSigned((pureAngleRad * 180) / Math.PI) : 0;
      const isRotated = Math.abs(totalAngleDeg) > ${ROTATION_EPSILON_DEG};
      const effectiveAngleRad = isRotated ? (totalAngleDeg * Math.PI) / 180 : 0;
      const rotField = isRotated ? { rotation_deg: totalAngleDeg } : {};

      let x = rawX;
      let y = rawY;
      let w = rawW;
      let h = rawH;
      if (isRotated) {
        const cx = rawX + rawW / 2;
        const cy = rawY + rawH / 2;
        if (el instanceof HTMLElement && el.offsetWidth > 0 && el.offsetHeight > 0) {
          w = el.offsetWidth;
          h = el.offsetHeight;
        } else {
          const unrot = unrotateAabb(rawW, rawH, effectiveAngleRad);
          w = unrot.w;
          h = unrot.h;
        }
        x = cx - w / 2;
        y = cy - h / 2;
      }

      // Priority 1: Rasterized SVG, filtered IMG, or [data-rasterize="true"] (uses raw AABB captured by Playwright)
      const rasterSrc = el.getAttribute("data-raster-src");
      if (rasterSrc) {
        if (!isHiddenSelf) {
          if (el.tagName === "IMG") {
            const borderRadiusPx = parseBorderRadiusPx(style.borderTopLeftRadius, rawW, rawH);
            emitHardShadows(style, rawX, rawY, rawW, rawH, borderRadiusPx, 0, {});
          }
          elements.push({
            type: "image",
            x: rawX,
            y: rawY,
            w: rawW,
            h: rawH,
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
          const rowHeights = [];
          let maxCols = 0;
          let detectedBorderColor = null;
          let detectedBorderWidth = 0;
          let cellPaddingX = null;
          let cellPaddingY = null;
          const tableBorders = getBorderSides(style);
          if (tableBorders.length > 0) {
            detectedBorderColor = tableBorders[0].color;
            detectedBorderWidth = tableBorders[0].width;
          }

          rowEls.forEach((tr, rowIdx) => {
            const trRect = tr.getBoundingClientRect();
            rowHeights.push(Math.max(1, trRect.height));
            const trStyle = window.getComputedStyle(tr);
            const sectionEl = tr.parentElement;
            const secStyle =
              sectionEl && sectionEl !== el ? window.getComputedStyle(sectionEl) : null;
            const sectionBg =
              secStyle && isVisibleColor(secStyle.backgroundColor)
                ? secStyle.backgroundColor
                : null;
            if (!detectedBorderColor && secStyle) {
              const secBorders = getBorderSides(secStyle);
              if (secBorders.length > 0) {
                detectedBorderColor = secBorders[0].color;
                detectedBorderWidth = secBorders[0].width;
              }
            }
            if (!detectedBorderColor) {
              const trBorders = getBorderSides(trStyle);
              if (trBorders.length > 0) {
                detectedBorderColor = trBorders[0].color;
                detectedBorderWidth = trBorders[0].width;
              }
            }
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
              if (!detectedBorderColor) {
                const cellBorders = getBorderSides(cellStyle);
                if (cellBorders.length > 0) {
                  detectedBorderColor = cellBorders[0].color;
                  detectedBorderWidth = cellBorders[0].width;
                }
              }
              if (cellPaddingX === null) {
                const pl = Math.max(0, Number.parseFloat(cellStyle.paddingLeft) || 0);
                const pr = Math.max(0, Number.parseFloat(cellStyle.paddingRight) || 0);
                const pt = Math.max(0, Number.parseFloat(cellStyle.paddingTop) || 0);
                const pb = Math.max(0, Number.parseFloat(cellStyle.paddingBottom) || 0);
                cellPaddingX = (pl + pr) / 2;
                cellPaddingY = (pt + pb) / 2;
              }

              cells.push({
                row: rowIdx,
                col: colCursor,
                text: cell.innerText.trim(),
                fill_color: cellBg,
                text_color: cellStyle.color,
                font_size_px: fontSizePx,
                bold: weight >= 600 || cell.tagName === "TH",
                font_family: cellStyle.fontFamily,
              });

              colCursor += Math.max(1, cell.colSpan || 1);
            });

            if (colCursor > maxCols) maxCols = colCursor;
          });

          if (rowEls.length > 0 && maxCols > 0) {
            const colWidths = new Array(maxCols).fill(0);
            for (const tr of rowEls) {
              let c = 0;
              for (const cell of Array.from(tr.cells)) {
                const span = Math.max(1, cell.colSpan || 1);
                if (span === 1 && c < maxCols && colWidths[c] === 0) {
                  const cw = cell.getBoundingClientRect().width;
                  if (cw > 0.5) colWidths[c] = cw;
                }
                c += span;
              }
            }
            const colEls = Array.from(el.querySelectorAll(":scope > colgroup > col, :scope > col"));
            let colIdx = 0;
            for (const colEl of colEls) {
              if (colIdx >= maxCols) break;
              const span = Math.max(1, colEl.span || 1);
              const cw = colEl.getBoundingClientRect().width;
              const perCol = cw > 0.5 ? cw / span : 0;
              for (let k = 0; k < span && colIdx < maxCols; k++, colIdx++) {
                if (colWidths[colIdx] === 0 && perCol > 0) {
                  colWidths[colIdx] = perCol;
                }
              }
            }
            const knownSum = colWidths.reduce((a, b) => a + b, 0);
            const missingCount = colWidths.filter((cw) => cw === 0).length;
            if (missingCount > 0) {
              const fallbackW = Math.max(1, (rawW > knownSum ? rawW - knownSum : rawW) / missingCount);
              for (let i = 0; i < maxCols; i++) {
                if (colWidths[i] === 0) colWidths[i] = fallbackW;
              }
            }
            elements.push({
              type: "table",
              x: rawX,
              y: rawY,
              w: rawW,
              h: rawH,
              rows: rowEls.length,
              cols: maxCols,
              cells,
              col_widths_px: colWidths,
              row_heights_px: rowHeights,
              border_color: detectedBorderColor,
              border_width_px: detectedBorderWidth,
              ...(cellPaddingX !== null ? { cell_padding_x_px: cellPaddingX } : {}),
              ...(cellPaddingY !== null ? { cell_padding_y_px: cellPaddingY } : {}),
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
            const borderRadiusPx = parseBorderRadiusPx(style.borderTopLeftRadius, rawW, rawH);
            emitHardShadows(style, rawX, rawY, rawW, rawH, borderRadiusPx, 0, {});
            elements.push({
              type: "image",
              x: rawX,
              y: rawY,
              w: rawW,
              h: rawH,
              src,
              object_fit: style.objectFit === "contain" ? "contain" : "cover",
            });
          }
        }
        return;
      }

      // Priority 4: Shape (zero-blur hard offset box-shadow + backgroundColor / border)
      if (!isHiddenSelf) {
        const hasFill = isVisibleColor(style.backgroundColor);
        const visibleBorders = getBorderSides(style);
        const borderRadiusPx = parseBorderRadiusPx(style.borderTopLeftRadius, w, h);
        emitHardShadows(style, x, y, w, h, borderRadiusPx, effectiveAngleRad, rotField);

        if (visibleBorders.length >= 1 && visibleBorders.length < 4) {
          const boxCx = x + w / 2;
          const boxCy = y + h / 2;
          const cos = Math.cos(effectiveAngleRad);
          const sin = Math.sin(effectiveAngleRad);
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
              ...rotField,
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
            const dx = barRect.x + barRect.w / 2 - boxCx;
            const dy = barRect.y + barRect.h / 2 - boxCy;
            const rcx = boxCx + dx * cos - dy * sin;
            const rcy = boxCy + dx * sin + dy * cos;
            elements.push({
              type: "shape",
              x: rcx - barRect.w / 2,
              y: rcy - barRect.h / 2,
              w: barRect.w,
              h: barRect.h,
              fill_color: b.color,
              border_color: null,
              border_width_px: 0,
              border_radius_px: 0,
              ...rotField,
            });
          }
        } else if (hasFill || visibleBorders.length === 4) {
          const primaryBorder = visibleBorders[0];
          const borderStyle =
            primaryBorder && (primaryBorder.style === "dashed" || primaryBorder.style === "dotted")
              ? primaryBorder.style
              : undefined;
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
            ...(borderStyle ? { border_style: borderStyle } : {}),
            ...rotField,
          });
        }
      }

      // Priority 5: Text leaf or recurse into children
      if (el instanceof HTMLElement && canCollapseAsTextLeaf(el)) {
        if (!isHiddenSelf) {
          pushTextFromElement(el, style, x, y, w, h, effectiveAngleRad, rotField);
        }
        return;
      }

      if (!isHiddenSelf) {
        const fontSizePx = Number.parseFloat(style.fontSize) || 16;
        const preserveWhitespace = style.whiteSpace.startsWith("pre");
        const italic = style.fontStyle === "italic" || style.fontStyle === "oblique";
        for (const node of Array.from(el.childNodes)) {
          if (node.nodeType !== Node.TEXT_NODE) continue;
          const rawText = node.textContent || "";
          let text = preserveWhitespace ? rawText.trim() : rawText.replace(/\\s+/g, " ").trim();
          if (!text) continue;
          if (style.textTransform === "uppercase") text = text.toUpperCase();
          else if (style.textTransform === "lowercase") text = text.toLowerCase();
          const range = document.createRange();
          range.selectNodeContents(node);
          const rangeRect = range.getBoundingClientRect();
          if (rangeRect.width <= 0.5 || rangeRect.height <= 0.5) continue;
          let rx = rangeRect.left - slideRect.left;
          let ry = rangeRect.top - slideRect.top;
          let rw = rangeRect.width;
          let rh = rangeRect.height;
          if (isRotated) {
            const rcx = rx + rw / 2;
            const rcy = ry + rh / 2;
            const unrot = unrotateAabb(rw, rh, effectiveAngleRad);
            rw = unrot.w;
            rh = unrot.h;
            rx = rcx - rw / 2;
            ry = rcy - rh / 2;
          }
          elements.push({
            type: "text",
            x: rx,
            y: ry,
            w: rw,
            h: rh,
            text,
            font_family: style.fontFamily,
            font_size_px: fontSizePx,
            font_weight: parseFontWeight(style.fontWeight),
            color: style.color,
            align: style.textAlign,
            line_height_px: parseLineHeight(style.lineHeight, fontSizePx),
            ...(italic ? { italic: true } : {}),
            ...rotField,
          });
        }
      }

      for (const child of sortPaintOrder(Array.from(el.children))) {
        walk(child, totalMat);
      }
    }

    for (const child of sortPaintOrder(Array.from(slideEl.children))) {
      walk(child, IDENTITY_MAT);
    }

    slidesOut.push({
      index: slideIndex,
      background_color: slideStyle.backgroundColor,
      ...(backgroundImage ? { background_image: backgroundImage } : {}),
      elements,
    });
  });

  return slidesOut;
})()`;

const HELPER_STYLE_CSS = `
[data-extract-bg-capture="true"] * { visibility: hidden !important; }
html[data-extract-isolating-page="true"],
html[data-extract-isolating-page="true"] body { background: transparent !important; }
[data-extract-isolating="true"] { background-color: transparent !important; background-image: none !important; }
[data-extract-isolating="true"] [data-extract-keep="true"] {
  background-color: transparent !important;
  background-image: none !important;
  border-color: transparent !important;
  box-shadow: none !important;
  color: transparent !important;
}
[data-extract-isolating="true"] [data-extract-keep="true"]::before,
[data-extract-isolating="true"] [data-extract-keep="true"]::after {
  visibility: hidden !important;
}
[data-extract-isolating="true"] *:not([data-extract-keep="true"]):not([data-extract-target="true"]):not([data-extract-target="true"] *) {
  visibility: hidden !important;
}
`;

export async function extractDom(options: ExtractDomOptions): Promise<LayoutIR> {
  const absOutPath = path.resolve(options.outPath);
  const absRasterDir = path.resolve(options.rasterDir);
  ensureParentDir(absOutPath);
  ensureDir(absRasterDir);

  return withSlidesPage(options.htmlPath, async (page) => {
    await page.addStyleTag({ content: HELPER_STYLE_CSS });

    // Step 0: Rasterize unique .slide-container background-image patterns (e.g. dot grids) once each
    const bgCaptures = (await page.evaluate(BROWSER_MARK_BACKGROUNDS_SCRIPT)) as Array<{
      sigId: string;
      captureKey: string;
      fileName: string;
    }>;

    const sigToPath: Record<string, string> = {};
    for (const cap of bgCaptures) {
      const absPngPath = path.join(absRasterDir, cap.fileName);
      const slideLoc = page.locator(`[data-extract-bg-capture-key="${cap.captureKey}"]`);
      await slideLoc.evaluate((el) => el.setAttribute("data-extract-bg-capture", "true"));
      try {
        await slideLoc.screenshot({ path: absPngPath });
      } finally {
        if (!page.isClosed()) {
          try {
            await page.evaluate((key: string) => {
              const el = document.querySelector(`[data-extract-bg-capture-key="${key}"]`);
              if (el) {
                el.removeAttribute("data-extract-bg-capture");
                el.removeAttribute("data-extract-bg-capture-key");
              }
            }, cap.captureKey);
          } catch {
            // Preserve the primary screenshot error
          }
        }
      }
      sigToPath[cap.sigId] = absPngPath;
    }

    if (bgCaptures.length > 0) {
      await page.evaluate((map: Record<string, string>) => {
        for (const slideEl of Array.from(document.querySelectorAll("[data-extract-bg-sig]"))) {
          const sig = slideEl.getAttribute("data-extract-bg-sig");
          if (sig && map[sig]) {
            slideEl.setAttribute("data-extract-bg-src", map[sig]);
          }
          slideEl.removeAttribute("data-extract-bg-sig");
        }
      }, sigToPath);
    }

    // Step 1: Identify and rasterize top-level <svg>, CSS-filtered loaded <img>, and
    // [data-rasterize="true"] nodes in isolation so overlapping HTML labels are never baked in.
    const rasterTargets = (await page.evaluate(BROWSER_MARK_RASTERS_SCRIPT)) as Array<{
      key: string;
      fileName: string;
    }>;

    for (const target of rasterTargets) {
      const absPngPath = path.join(absRasterDir, target.fileName);
      const loc = page.locator(`[data-extract-raster-key="${target.key}"]`);
      const savedInlineColor = await loc.evaluate((el) => {
        const isStylable = el instanceof HTMLElement || el instanceof SVGElement;
        const prevColor = isStylable ? el.style.color : "";
        const normalizedPrev = prevColor.trim().toLowerCase();
        const needsFreeze =
          normalizedPrev === "" ||
          normalizedPrev === "inherit" ||
          normalizedPrev === "currentcolor" ||
          normalizedPrev === "unset" ||
          normalizedPrev === "revert";
        if (isStylable && needsFreeze) {
          el.style.color = window.getComputedStyle(el).color;
        }
        el.setAttribute("data-extract-target", "true");
        const slideEl = el.closest(".slide-container");
        if (slideEl) {
          slideEl.setAttribute("data-extract-isolating", "true");
          let curr = el.parentElement;
          while (curr && curr !== slideEl) {
            curr.setAttribute("data-extract-keep", "true");
            curr = curr.parentElement;
          }
        }
        document.documentElement.setAttribute("data-extract-isolating-page", "true");
        return prevColor;
      });

      try {
        await loc.screenshot({ path: absPngPath, omitBackground: true });
      } finally {
        if (!page.isClosed()) {
          try {
            await page.evaluate(
              ({ key, prevColor }: { key: string; prevColor: string }) => {
                const el = document.querySelector(`[data-extract-raster-key="${key}"]`);
                if (el) {
                  if (el instanceof HTMLElement || el instanceof SVGElement) {
                    el.style.color = prevColor;
                  }
                  el.removeAttribute("data-extract-target");
                  const slideEl = el.closest(".slide-container");
                  if (slideEl) {
                    slideEl.removeAttribute("data-extract-isolating");
                    for (const kept of Array.from(slideEl.querySelectorAll("[data-extract-keep]"))) {
                      kept.removeAttribute("data-extract-keep");
                    }
                  }
                }
                document.documentElement.removeAttribute("data-extract-isolating-page");
              },
              { key: target.key, prevColor: savedInlineColor }
            );
          } catch {
            // Preserve the primary screenshot error
          }
        }
      }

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
