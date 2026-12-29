import fs from "node:fs";
import path from "node:path";
import PptxGenJSModule from "pptxgenjs";
import { cleanHex } from "./lib/colors.js";
import { ROTATION_EPSILON_DEG, computeBufferedTextRect } from "./lib/geometry.js";
import {
  DeckPlanSchema,
  LayoutIRSchema,
  type DeckPlan,
  type LayoutIR,
  type LayoutNode,
  type TableCell,
} from "./lib/schemas.js";
import {
  CliUsageError,
  ensureParentDir,
  getFlag,
  isDirectExecution,
  requireFlag,
} from "./lib/cli.js";

const USAGE =
  "npx tsx scripts/compile-pptx.ts --ir <layout_ir.json> --out <output.pptx> [--plan <plan.json>]";

// Scale 1280x720px canvas proportionally to PowerPoint LAYOUT_WIDE (13.3333... x 7.5 in = 960 x 540 pt)
export const PX_TO_IN = 1 / 96; // Exact 13.3333... / 1280 in per CSS px
export const PX_TO_PT = 0.75; // Exact 72/96 pt per CSS px matching LAYOUT_WIDE geometry

// Handle NodeNext CJS/ESM default interop cleanly across tsx (function) and native Node ESM ({ default })
type PptxInstance = PptxGenJSModule.default;
type PptxSlide = PptxGenJSModule.default.Slide;
type PptxTableRow = PptxGenJSModule.default.TableRow;

const PptxGenJS = (
  typeof PptxGenJSModule === "function" ? PptxGenJSModule : PptxGenJSModule.default
) as unknown as typeof PptxGenJSModule.default;

export interface CompilePptxOptions {
  irPath: string;
  outPath: string;
  planPath?: string;
  plan?: DeckPlan;
  title?: string;
}

export interface CompilePptxFromIROptions {
  plan?: DeckPlan;
  title?: string;
}

export interface CompilePptxResult {
  status: "ok";
  output: string;
  slides: number;
  notes_count?: number;
}

function hasRotation(deg: number | undefined): deg is number {
  return deg !== undefined && Math.abs(deg) > ROTATION_EPSILON_DEG;
}

function alphaToTransparency(alpha: number | undefined): number | undefined {
  if (alpha === undefined || !Number.isFinite(alpha) || alpha >= 0.995) return undefined;
  return Math.max(0, Math.min(99, Math.round((1 - alpha) * 100)));
}

const ALIGN_MAP = {
  LEFT: "left",
  CENTER: "center",
  RIGHT: "right",
  JUSTIFY: "justify",
} as const;

function addNodeToSlide(
  pptx: PptxInstance,
  slide: PptxSlide,
  el: LayoutNode,
  slideIndex: number
): void {
  const x = el.x * PX_TO_IN;
  const y = el.y * PX_TO_IN;
  const w = el.w * PX_TO_IN;
  const h = el.h * PX_TO_IN;

  switch (el.type) {
    case "shape": {
      const minSide = Math.min(el.w, el.h);
      const isEllipse =
        Math.abs(el.w - el.h) <= 1 && el.border_radius_px >= minSide / 2 - 0.5 && minSide > 0;
      const isRounded = !isEllipse && el.border_radius_px >= 2 && minSide > 0;
      const shapeType = isEllipse
        ? pptx.ShapeType.ellipse
        : isRounded
          ? pptx.ShapeType.roundRect
          : pptx.ShapeType.rect;
      const dashType =
        el.border_style === "dashed"
          ? "dash"
          : el.border_style === "dotted"
            ? "sysDot"
            : undefined;
      // PptxGenJS converts rectRadius as inches: adj = round(rectRadius * EMU * 100000 / min(cx, cy))
      const clampedRadiusIn = isRounded ? Math.min(el.border_radius_px, minSide / 2) * PX_TO_IN : 0;
      const fillTransparency = alphaToTransparency(el.fill_alpha);
      const borderTransparency = alphaToTransparency(el.border_alpha);

      slide.addShape(shapeType, {
        x,
        y,
        w,
        h,
        fill: el.fill_color
          ? {
              color: cleanHex(el.fill_color),
              ...(fillTransparency !== undefined ? { transparency: fillTransparency } : {}),
            }
          : undefined,
        line:
          el.border_color && el.border_width_px > 0
            ? {
                color: cleanHex(el.border_color),
                width: Math.max(0.5, el.border_width_px * PX_TO_PT),
                ...(dashType ? { dashType } : {}),
                ...(borderTransparency !== undefined ? { transparency: borderTransparency } : {}),
              }
            : { type: "none" },
        ...(isRounded ? { rectRadius: clampedRadiusIn } : {}),
        ...(hasRotation(el.rotation_deg) ? { rotate: el.rotation_deg } : {}),
      });
      return;
    }

    case "text": {
      const buffered = computeBufferedTextRect(x, y, w, h, el.align, el.rotation_deg ?? 0);
      const lineSpacingPt =
        el.line_height_px > 0 && Number.isFinite(el.line_height_px)
          ? Number((el.line_height_px * PX_TO_PT).toFixed(2))
          : undefined;
      const baseTransparency = alphaToTransparency(el.alpha);

      const boxOpts = {
        x: buffered.x,
        y: buffered.y,
        w: buffered.w,
        h: buffered.h,
        fontFace: el.font_family,
        fontSize: el.font_size_px * PX_TO_PT,
        bold: el.font_weight >= 600,
        italic: Boolean(el.italic),
        color: cleanHex(el.color),
        align: ALIGN_MAP[el.align],
        valign: "top" as const,
        margin: 0,
        ...(lineSpacingPt ? { lineSpacing: lineSpacingPt } : {}),
        ...(baseTransparency !== undefined ? { transparency: baseTransparency } : {}),
        ...(hasRotation(el.rotation_deg) ? { rotate: el.rotation_deg } : {}),
      };

      if (el.runs && el.runs.length > 0) {
        // Split embedded newlines manually because PptxGenJS closes </a:p> after the trailing
        // segment of any multi-run item containing "\n", causing spurious line breaks.
        const textItems: Array<{
          text: string;
          options: {
            fontFace: string;
            fontSize: number;
            bold: boolean;
            italic: boolean;
            color: string;
            transparency?: number;
            highlight?: string;
            hyperlink?: { url: string };
            breakLine?: boolean;
          };
        }> = [];
        for (const run of el.runs) {
          const runTransparency = alphaToTransparency(run.alpha ?? el.alpha);
          const runHref = run.href ?? el.href;
          const baseRunOpts = {
            fontFace: run.font_family ?? el.font_family,
            fontSize: el.font_size_px * PX_TO_PT,
            bold: (run.font_weight ?? el.font_weight) >= 600,
            italic: run.italic ?? Boolean(el.italic),
            color: cleanHex(run.color ?? el.color),
            ...(runTransparency !== undefined ? { transparency: runTransparency } : {}),
            ...(run.background_color ? { highlight: cleanHex(run.background_color) } : {}),
            ...(runHref ? { hyperlink: { url: runHref } } : {}),
          };
          const parts = run.text.split(/\r?\n/);
          parts.forEach((part, idx) => {
            const hasBreakAfter = idx < parts.length - 1;
            if (part.length === 0 && !hasBreakAfter) return;
            textItems.push({
              text: part,
              options: hasBreakAfter ? { ...baseRunOpts, breakLine: true } : baseRunOpts,
            });
          });
        }
        slide.addText(textItems, boxOpts);
      } else if (el.href) {
        slide.addText(
          [{ text: el.text, options: { hyperlink: { url: el.href } } }],
          boxOpts
        );
      } else {
        slide.addText(el.text, boxOpts);
      }
      return;
    }

    case "image": {
      const isDataUri = el.src.startsWith("data:");
      const isHttpUrl = el.src.startsWith("http://") || el.src.startsWith("https://");

      if (!isDataUri && !isHttpUrl && !fs.existsSync(el.src)) {
        throw new Error(
          `Image asset missing for slide ${slideIndex}, node "${el.id}": ${el.src}`
        );
      }

      slide.addImage({
        ...(isDataUri ? { data: el.src } : { path: el.src }),
        x,
        y,
        w,
        h,
        sizing: {
          type: el.object_fit === "cover" ? "cover" : "contain",
          w,
          h,
        },
      });
      return;
    }

    case "table": {
      const hasCellPadding =
        el.cell_padding_x_px !== undefined || el.cell_padding_y_px !== undefined;
      const padYPx = el.cell_padding_y_px ?? 0;
      const padXPx = el.cell_padding_x_px ?? 0;
      // PptxGenJS <=3.12 interprets all 4 margin elements as pt when margin[0] >= 1, else inches.
      const marginScale = padYPx * PX_TO_PT >= 1 ? PX_TO_PT : PX_TO_IN;
      const cellMargin: [number, number, number, number] | undefined = hasCellPadding
        ? [padYPx * marginScale, padXPx * marginScale, padYPx * marginScale, padXPx * marginScale]
        : undefined;

      const cellMap = new Map<string, TableCell>();
      const covered = new Set<string>();
      for (const c of el.cells) {
        if (c.row < 0 || c.row >= el.rows || c.col < 0 || c.col >= el.cols) {
          continue;
        }
        cellMap.set(`${c.row}:${c.col}`, c);
        const cSpan = Math.min(c.col_span ?? 1, el.cols - c.col);
        const rSpan = Math.min(c.row_span ?? 1, el.rows - c.row);
        for (let dr = 0; dr < rSpan; dr++) {
          for (let dc = 0; dc < cSpan; dc++) {
            if (dr === 0 && dc === 0) continue;
            covered.add(`${c.row + dr}:${c.col + dc}`);
          }
        }
      }

      // PptxGenJS auto-splices _hmerge/_vmerge placeholders for colspan/rowspan, so covered slots must be omitted.
      const grid: PptxTableRow[] = [];
      for (let r = 0; r < el.rows; r++) {
        const rowCells: PptxTableRow = [];
        for (let col = 0; col < el.cols; col++) {
          const key = `${r}:${col}`;
          if (covered.has(key)) continue;
          const c = cellMap.get(key);
          if (!c) {
            rowCells.push({ text: "", options: {} });
            continue;
          }
          const cSpan = Math.min(c.col_span ?? 1, el.cols - c.col);
          const rSpan = Math.min(c.row_span ?? 1, el.rows - c.row);
          const fillTransparency = alphaToTransparency(c.fill_alpha);
          rowCells.push({
            text: c.text,
            options: {
              fill: c.fill_color
                ? {
                    color: cleanHex(c.fill_color),
                    ...(fillTransparency !== undefined ? { transparency: fillTransparency } : {}),
                  }
                : undefined,
              color: cleanHex(c.text_color),
              fontSize: c.font_size_px * PX_TO_PT,
              bold: c.bold,
              valign: "middle",
              ...(c.align ? { align: ALIGN_MAP[c.align] } : {}),
              ...(c.font_family ? { fontFace: c.font_family } : {}),
              ...(cellMargin ? { margin: cellMargin } : {}),
              ...(cSpan > 1 ? { colspan: cSpan } : {}),
              ...(rSpan > 1 ? { rowspan: rSpan } : {}),
            },
          });
        }
        grid.push(rowCells);
      }

      // Pass colW as an explicit array (scalar colW triggers a PptxGenJS Math.floor width truncation bug).
      // Allocate rounded integer px for columns 0..cols-2 when el.w >= el.cols so integer-width tables
      // hit exact EMU totals (1 px = 9525 EMU); fractional el.w stays within +/-1 EMU of <a:ext cx>.
      let colWidths: number[];
      if (el.col_widths_px && el.col_widths_px.length === el.cols) {
        const rawSum = el.col_widths_px.reduce((acc, v) => acc + v, 0);
        if (el.w >= el.cols && rawSum > 0) {
          colWidths = [];
          let usedPx = 0;
          for (let i = 0; i < el.cols; i++) {
            const remainingCols = el.cols - 1 - i;
            const px =
              i === el.cols - 1
                ? Math.max(1, el.w - usedPx)
                : Math.max(
                    1,
                    Math.min(
                      el.w - usedPx - remainingCols,
                      Math.round((el.col_widths_px[i] / rawSum) * el.w)
                    )
                  );
            usedPx += px;
            colWidths.push(px * PX_TO_IN);
          }
        } else if (rawSum > 0 && el.w > 0) {
          colWidths = el.col_widths_px.map((cw) => (cw / rawSum) * w);
        } else {
          colWidths = Array.from({ length: el.cols }, () => w / el.cols);
        }
      } else {
        colWidths = Array.from({ length: el.cols }, () => w / el.cols);
      }

      const rowHeights =
        el.row_heights_px && el.row_heights_px.length === el.rows
          ? el.row_heights_px.map((rh) => Math.max(1, rh) * PX_TO_IN)
          : undefined;
      // Always pass h alongside rowH; PptxGenJS 3.12 defaults <p:xfrm><a:ext cy> to 1 in when h is omitted.
      const tableH = rowHeights ? rowHeights.reduce((acc, v) => acc + v, 0) : h;
      const isBorderless = el.border_color === null || el.border_width_px === 0;
      const hasCustomBorder =
        typeof el.border_color === "string" ||
        (el.border_width_px !== undefined && el.border_width_px > 0);
      const border = isBorderless
        ? ({ type: "none" } as const)
        : hasCustomBorder
          ? {
              pt:
                el.border_width_px !== undefined && el.border_width_px > 0
                  ? Math.max(0.5, el.border_width_px * PX_TO_PT)
                  : 0.5,
              color: typeof el.border_color === "string" ? cleanHex(el.border_color) : "CBD5E1",
            }
          : { pt: 0.5, color: "CBD5E1" };

      slide.addTable(grid, {
        x,
        y,
        w,
        h: tableH,
        ...(rowHeights ? { rowH: rowHeights } : {}),
        colW: colWidths,
        border,
      });
      return;
    }

    case "line": {
      const dashType: "dash" | "sysDot" | undefined =
        el.dash_style === "dashed"
          ? "dash"
          : el.dash_style === "dotted"
            ? "sysDot"
            : undefined;
      const beginArrowType =
        el.begin_arrow && el.begin_arrow !== "none" ? el.begin_arrow : undefined;
      const endArrowType =
        el.end_arrow && el.end_arrow !== "none" ? el.end_arrow : undefined;
      const strokeTransparency = alphaToTransparency(el.stroke_alpha);
      const lineOpts = {
        color: cleanHex(el.stroke_color),
        width: Math.max(0.5, el.stroke_width_px * PX_TO_PT),
        ...(dashType ? { dashType } : {}),
        ...(beginArrowType ? { beginArrowType } : {}),
        ...(endArrowType ? { endArrowType } : {}),
        ...(strokeTransparency !== undefined ? { transparency: strokeTransparency } : {}),
      };

      const pts = el.points;
      if (pts && pts.length >= 3) {
        const xs = pts.map((p) => p.x);
        const ys = pts.map((p) => p.y);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        const wPx = maxX - minX;
        const hPx = maxY - minY;

        // Check whether intermediate vertices deviate from the straight chord by > 0.5px
        const first = pts[0];
        const last = pts[pts.length - 1];
        const chordLen = Math.hypot(last.x - first.x, last.y - first.y);
        let maxDev = 0;
        for (let i = 1; i < pts.length - 1; i++) {
          const p = pts[i];
          const dev =
            chordLen > 0.001
              ? Math.abs(
                  (last.y - first.y) * p.x -
                    (last.x - first.x) * p.y +
                    last.x * first.y -
                    last.y * first.x
                ) / chordLen
              : Math.hypot(p.x - first.x, p.y - first.y);
          if (dev > maxDev) maxDev = dev;
        }

        if (wPx > 0.5 && hPx > 0.5 && maxDev > 0.5) {
          // PptxGenJS 3.12 supports "custGeom" at runtime for open polylines but omits it from ShapeType d.ts
          const custGeomShape = "custGeom" as Parameters<PptxSlide["addShape"]>[0];
          slide.addShape(custGeomShape, {
            x: minX * PX_TO_IN,
            y: minY * PX_TO_IN,
            w: wPx * PX_TO_IN,
            h: hPx * PX_TO_IN,
            points: pts.map((p, idx) => ({
              x: (p.x - minX) * PX_TO_IN,
              y: (p.y - minY) * PX_TO_IN,
              ...(idx === 0 ? { moveTo: true } : {}),
            })),
            line: lineOpts,
          });
          return;
        }
      }

      const startPt = pts && pts.length >= 2 ? pts[0] : { x: el.x1, y: el.y1 };
      const endPt = pts && pts.length >= 2 ? pts[pts.length - 1] : { x: el.x2, y: el.y2 };
      const minX = Math.min(startPt.x, endPt.x);
      const minY = Math.min(startPt.y, endPt.y);
      const wPx = Math.abs(endPt.x - startPt.x);
      const hPx = Math.abs(endPt.y - startPt.y);
      const flipH = endPt.x < startPt.x;
      const flipV = endPt.y < startPt.y;

      slide.addShape(pptx.ShapeType.line, {
        x: minX * PX_TO_IN,
        y: minY * PX_TO_IN,
        w: wPx * PX_TO_IN,
        h: hPx * PX_TO_IN,
        ...(flipH ? { flipH: true } : {}),
        ...(flipV ? { flipV: true } : {}),
        line: lineOpts,
      });
      return;
    }

    default: {
      const _exhaustive: never = el;
      return _exhaustive;
    }
  }
}

function resolveSlideSpeakerNotes(
  slideNotes: string | undefined,
  plan: DeckPlan | undefined,
  slideIndex: number,
  ordinal: number
): string | undefined {
  const fromIr = slideNotes?.trim();
  if (fromIr) return fromIr;
  if (!plan) return undefined;
  const planSlide =
    plan.slides.find((s) => s.index === slideIndex) ?? plan.slides[ordinal - 1];
  const fromPlan = planSlide?.speaker_notes?.trim();
  return fromPlan ? fromPlan : undefined;
}

export async function compilePptxFromIR(
  irInput: LayoutIR,
  outPath: string,
  options: CompilePptxFromIROptions = {}
): Promise<CompilePptxResult> {
  const ir = LayoutIRSchema.parse(irInput);
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13.3333... x 7.5 inches

  const effectiveTitle = (
    options.title ??
    options.plan?.meta.title ??
    ir.meta?.title ??
    ""
  ).trim();
  if (effectiveTitle) {
    pptx.title = effectiveTitle;
  }
  if (ir.meta?.author) {
    pptx.author = ir.meta.author;
  }

  let notesCount = 0;

  ir.slides.forEach((s, idx) => {
    const slide = pptx.addSlide();
    if (s.background_image) {
      const isDataUri = s.background_image.startsWith("data:");
      const isHttpUrl =
        s.background_image.startsWith("http://") || s.background_image.startsWith("https://");
      if (!isDataUri && !isHttpUrl && !fs.existsSync(s.background_image)) {
        throw new Error(`Background image missing for slide ${s.index}: ${s.background_image}`);
      }
      slide.background = isDataUri ? { data: s.background_image } : { path: s.background_image };
    } else {
      slide.background = { color: cleanHex(s.background_color) };
    }

    const sortedElements = [...s.elements].sort((a, b) => a.z_index - b.z_index);
    for (const el of sortedElements) {
      addNodeToSlide(pptx, slide, el, s.index);
    }

    const notes = resolveSlideSpeakerNotes(s.speaker_notes, options.plan, s.index, idx + 1);
    if (notes) {
      slide.addNotes(notes);
      notesCount++;
    }
  });

  const absOutPath = path.resolve(outPath);
  ensureParentDir(absOutPath);
  await pptx.writeFile({ fileName: absOutPath });

  return {
    status: "ok",
    output: outPath,
    slides: ir.slides.length,
    ...(notesCount > 0 ? { notes_count: notesCount } : {}),
  };
}

export async function compilePptx(options: CompilePptxOptions): Promise<CompilePptxResult> {
  const rawIr = fs.readFileSync(options.irPath, "utf-8");
  const ir = LayoutIRSchema.parse(JSON.parse(rawIr));
  let plan = options.plan;
  if (!plan && options.planPath) {
    const rawPlan = fs.readFileSync(path.resolve(options.planPath), "utf-8");
    plan = DeckPlanSchema.parse(JSON.parse(rawPlan));
  }
  return compilePptxFromIR(ir, options.outPath, { plan, title: options.title });
}

async function runCli(): Promise<void> {
  const args = process.argv.slice(2);
  const irPath = requireFlag(args, "--ir", USAGE);
  const outPath = requireFlag(args, "--out", USAGE);
  const planPath = getFlag(args, "--plan");

  const result = await compilePptx({ irPath, outPath, planPath });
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
