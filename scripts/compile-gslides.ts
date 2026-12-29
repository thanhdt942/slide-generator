import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import dotenv from "dotenv";
import { google, type slides_v1 } from "googleapis";
import { hexToRgbFloat } from "./lib/colors.js";
import { ROTATION_EPSILON_DEG, computeBufferedTextRect } from "./lib/geometry.js";
import {
  DeckPlanSchema,
  LayoutIRSchema,
  type ArrowHeadType,
  type DeckPlan,
  type ImageNode,
  type LayoutIR,
  type LayoutNode,
  type TextNode,
} from "./lib/schemas.js";
import { CliUsageError, getFlag, isDirectExecution, requireFlag } from "./lib/cli.js";

const USAGE =
  'npx tsx scripts/compile-gslides.ts --ir <layout_ir.json> --title "<Presentation Title>" [--plan <plan.json>]';

export const MAX_BATCH_REQUESTS = 300;
const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/presentations",
  "https://www.googleapis.com/auth/drive.file",
];

export interface DriveApiSubset {
  files: {
    create(params: {
      requestBody: { name: string };
      media: { mimeType: string; body: Readable };
      fields: string;
    }): Promise<{ data: { id?: string | null } }>;
    delete(params: { fileId: string }): Promise<unknown>;
  };
  permissions: {
    create(params: {
      fileId: string;
      requestBody: { role: string; type: string };
    }): Promise<unknown>;
  };
}

export interface SlidesApiSubset {
  presentations: {
    create(params: {
      requestBody: { title: string };
    }): Promise<{
      data: {
        presentationId?: string | null;
        slides?: Array<{ objectId?: string | null }> | null;
      };
    }>;
    get?(params: {
      presentationId: string;
      fields?: string;
    }): Promise<{
      data: {
        slides?: Array<{
          objectId?: string | null;
          slideProperties?: {
            notesPage?: {
              notesProperties?: {
                speakerNotesObjectId?: string | null;
              } | null;
            } | null;
          } | null;
        }> | null;
      };
    }>;
    batchUpdate(params: {
      presentationId: string;
      requestBody: { requests: slides_v1.Schema$Request[] };
    }): Promise<unknown>;
  };
}

export interface CompileGslidesOptions {
  irPath: string;
  title: string;
  planPath?: string;
  plan?: DeckPlan;
  credentialsPath?: string;
  clients?: {
    slidesApi: SlidesApiSubset;
    driveApi: DriveApiSubset;
  };
}

export interface CompileGslidesResult {
  status: "ok";
  presentation_id: string;
  url: string;
  notes_count?: number;
}

export function pxToEmu(px: number): number {
  return Math.round(px * 0.5625 * 12700);
}

export function pxToPt(px: number): number {
  return Number((px * 0.5625).toFixed(2));
}

export function chunkRequests<T>(
  requests: readonly T[],
  chunkSize: number = MAX_BATCH_REQUESTS
): T[][] {
  if (chunkSize <= 0) {
    throw new Error("chunkSize must be a positive integer");
  }
  const chunks: T[][] = [];
  for (let i = 0; i < requests.length; i += chunkSize) {
    chunks.push(requests.slice(i, i + chunkSize));
  }
  return chunks;
}

function isHttpUrl(src: string): boolean {
  return src.startsWith("http://") || src.startsWith("https://");
}

function inferMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".gif":
      return "image/gif";
    case ".webp":
      return "image/webp";
    default:
      return "application/octet-stream";
  }
}

function extensionFromMimeType(mimeType: string): string {
  switch (mimeType.toLowerCase()) {
    case "image/png":
      return ".png";
    case "image/jpeg":
      return ".jpg";
    case "image/gif":
      return ".gif";
    case "image/webp":
      return ".webp";
    default:
      return ".bin";
  }
}

function mapParagraphAlignment(align: TextNode["align"]): string {
  switch (align) {
    case "LEFT":
      return "START";
    case "CENTER":
      return "CENTER";
    case "RIGHT":
      return "END";
    case "JUSTIFY":
      return "JUSTIFIED";
    default: {
      const _exhaustive: never = align;
      return _exhaustive;
    }
  }
}

function mapGoogleArrowType(arrow: ArrowHeadType | undefined): string | undefined {
  switch (arrow) {
    case "triangle":
      return "FILL_ARROW";
    case "arrow":
      return "OPEN_ARROW";
    case "stealth":
      return "STEALTH_ARROW";
    case "diamond":
      return "FILL_DIAMOND";
    case "oval":
      return "FILL_CIRCLE";
    default:
      return undefined;
  }
}

function makeElementProperties(
  pageObjectId: string,
  xPx: number,
  yPx: number,
  wPx: number,
  hPx: number,
  rotationDeg: number = 0
): slides_v1.Schema$PageElementProperties {
  const size = {
    width: { magnitude: Math.max(1, pxToEmu(wPx)), unit: "EMU" },
    height: { magnitude: Math.max(1, pxToEmu(hPx)), unit: "EMU" },
  };
  if (Math.abs(rotationDeg) <= ROTATION_EPSILON_DEG) {
    return {
      pageObjectId,
      size,
      transform: {
        scaleX: 1,
        scaleY: 1,
        translateX: pxToEmu(xPx),
        translateY: pxToEmu(yPx),
        unit: "EMU",
      },
    };
  }
  const rad = (rotationDeg * Math.PI) / 180;
  const cosRaw = Math.cos(rad);
  const sinRaw = Math.sin(rad);
  const cos = Number(cosRaw.toFixed(6));
  const sin = Number(sinRaw.toFixed(6));
  const shearX = sin === 0 ? 0 : -sin;
  const cx = xPx + wPx / 2;
  const cy = yPx + hPx / 2;
  const tx = cx - (cosRaw * (wPx / 2) - sinRaw * (hPx / 2));
  const ty = cy - (sinRaw * (wPx / 2) + cosRaw * (hPx / 2));
  return {
    pageObjectId,
    size,
    transform: {
      scaleX: cos,
      shearX,
      shearY: sin,
      scaleY: cos,
      translateX: pxToEmu(tx),
      translateY: pxToEmu(ty),
      unit: "EMU",
    },
  };
}

function buildElementRequests(
  slideObjectId: string,
  el: LayoutNode,
  objectId: string,
  resolvedImageUrls: ReadonlyMap<string, string>
): slides_v1.Schema$Request[] {
  const requests: slides_v1.Schema$Request[] = [];

  switch (el.type) {
    case "shape": {
      const minSide = Math.min(el.w, el.h);
      const isEllipse =
        Math.abs(el.w - el.h) <= 1 && el.border_radius_px >= minSide / 2 - 0.5 && minSide > 0;
      // Google Slides lacks per-shape corner-radius adjustment on ROUND_RECTANGLE, so keep the
      // >= 8px threshold (vs. >= 2px exact rectRadius in PPTX) to avoid over-rounding small boxes.
      const shapeType = isEllipse
        ? "ELLIPSE"
        : el.border_radius_px >= 8
          ? "ROUND_RECTANGLE"
          : "RECTANGLE";
      const hasBorder = Boolean(el.border_color && el.border_width_px > 0);
      const dashStyle =
        el.border_style === "dashed"
          ? "DASH"
          : el.border_style === "dotted"
            ? "DOT"
            : undefined;

      requests.push({
        createShape: {
          objectId,
          shapeType,
          elementProperties: makeElementProperties(
            slideObjectId,
            el.x,
            el.y,
            el.w,
            el.h,
            el.rotation_deg ?? 0
          ),
        },
      });

      const shapeProperties: slides_v1.Schema$ShapeProperties = {
        shapeBackgroundFill: el.fill_color
          ? {
              solidFill: {
                color: { rgbColor: hexToRgbFloat(el.fill_color) },
                ...(el.fill_alpha !== undefined ? { alpha: el.fill_alpha } : {}),
              },
            }
          : { propertyState: "NOT_RENDERED" },
        outline:
          hasBorder && el.border_color
            ? {
                outlineFill: {
                  solidFill: {
                    color: { rgbColor: hexToRgbFloat(el.border_color) },
                    ...(el.border_alpha !== undefined ? { alpha: el.border_alpha } : {}),
                  },
                },
                weight: {
                  magnitude: Math.max(0.5, pxToPt(el.border_width_px)),
                  unit: "PT",
                },
                ...(dashStyle ? { dashStyle } : {}),
              }
            : { propertyState: "NOT_RENDERED" },
      };

      const fieldList: string[] = [];
      if (el.fill_color) {
        fieldList.push("shapeBackgroundFill.solidFill.color");
        if (el.fill_alpha !== undefined) fieldList.push("shapeBackgroundFill.solidFill.alpha");
      } else {
        fieldList.push("shapeBackgroundFill.propertyState");
      }
      if (hasBorder) {
        fieldList.push("outline.outlineFill.solidFill.color", "outline.weight");
        if (el.border_alpha !== undefined) fieldList.push("outline.outlineFill.solidFill.alpha");
        if (dashStyle) fieldList.push("outline.dashStyle");
      } else {
        fieldList.push("outline.propertyState");
      }

      requests.push({
        updateShapeProperties: {
          objectId,
          shapeProperties,
          fields: fieldList.join(","),
        },
      });
      return requests;
    }

    case "text": {
      const buffered = computeBufferedTextRect(
        el.x,
        el.y,
        el.w,
        el.h,
        el.align,
        el.rotation_deg ?? 0
      );

      requests.push({
        createShape: {
          objectId,
          shapeType: "TEXT_BOX",
          elementProperties: makeElementProperties(
            slideObjectId,
            buffered.x,
            buffered.y,
            buffered.w,
            buffered.h,
            el.rotation_deg ?? 0
          ),
        },
      });

      if (el.text.length > 0) {
        requests.push({
          insertText: {
            objectId,
            insertionIndex: 0,
            text: el.text,
          },
        });

        const baseBold = el.font_weight >= 600;
        const baseItalic = Boolean(el.italic);
        const baseTextFields = ["fontFamily", "fontSize", "bold", "foregroundColor"];
        const baseTextStyle: slides_v1.Schema$TextStyle = {
          fontFamily: el.font_family,
          fontSize: { magnitude: pxToPt(el.font_size_px), unit: "PT" },
          bold: baseBold,
          foregroundColor: {
            opaqueColor: { rgbColor: hexToRgbFloat(el.color) },
          },
        };
        if (baseItalic) {
          baseTextStyle.italic = true;
          baseTextFields.push("italic");
        }
        if (el.href) {
          baseTextStyle.link = { url: el.href };
          baseTextFields.push("link");
        }

        requests.push({
          updateTextStyle: {
            objectId,
            textRange: { type: "ALL" },
            style: baseTextStyle,
            fields: baseTextFields.join(","),
          },
        });

        if (el.runs && el.runs.length > 0) {
          const joinedRuns = el.runs.map((r) => r.text).join("");
          if (joinedRuns !== el.text) {
            throw new Error(
              `Text node "${el.id}" runs concatenation (${joinedRuns.length} chars) does not match text (${el.text.length} chars)`
            );
          }
          let cursor = 0;
          for (const run of el.runs) {
            const start = cursor;
            const end = cursor + run.text.length;
            cursor = end;
            if (run.text.length === 0) continue;

            const runStyle: slides_v1.Schema$TextStyle = {};
            const runFields: string[] = [];
            if (run.color && run.color !== el.color) {
              runStyle.foregroundColor = {
                opaqueColor: { rgbColor: hexToRgbFloat(run.color) },
              };
              runFields.push("foregroundColor");
            }
            if (run.background_color) {
              runStyle.backgroundColor = {
                opaqueColor: { rgbColor: hexToRgbFloat(run.background_color) },
              };
              runFields.push("backgroundColor");
            }
            if (run.font_weight !== undefined && run.font_weight >= 600 !== baseBold) {
              runStyle.bold = run.font_weight >= 600;
              runFields.push("bold");
            }
            if (run.italic !== undefined && run.italic !== baseItalic) {
              runStyle.italic = run.italic;
              runFields.push("italic");
            }
            if (run.font_family && run.font_family !== el.font_family) {
              runStyle.fontFamily = run.font_family;
              runFields.push("fontFamily");
            }
            if (run.href && run.href !== el.href) {
              runStyle.link = { url: run.href };
              runFields.push("link");
            }

            if (runFields.length > 0) {
              requests.push({
                updateTextStyle: {
                  objectId,
                  textRange: { type: "FIXED_RANGE", startIndex: start, endIndex: end },
                  style: runStyle,
                  fields: runFields.join(","),
                },
              });
            }
          }
        }

        const paragraphStyle: slides_v1.Schema$ParagraphStyle = {
          alignment: mapParagraphAlignment(el.align),
        };
        const paragraphFields = ["alignment"];
        if (el.line_height_px > 0 && el.font_size_px > 0) {
          // Google Slides lineSpacing is % of normal single spacing (~1.2em CSS)
          const pct = Number(
            Math.max(70, Math.min(300, (el.line_height_px / (el.font_size_px * 1.2)) * 100)).toFixed(1)
          );
          paragraphStyle.lineSpacing = pct;
          paragraphFields.push("lineSpacing");
        }

        requests.push({
          updateParagraphStyle: {
            objectId,
            textRange: { type: "ALL" },
            style: paragraphStyle,
            fields: paragraphFields.join(","),
          },
        });
      }
      return requests;
    }

    case "image": {
      const publicUrl = resolvedImageUrls.get(el.src) ?? el.src;
      requests.push({
        createImage: {
          objectId,
          url: publicUrl,
          elementProperties: makeElementProperties(slideObjectId, el.x, el.y, el.w, el.h),
        },
      });
      return requests;
    }

    case "table": {
      const MIN_GSLIDES_COL_WIDTH_EMU = 406400; // Google Slides API minimum column width (32 pt)
      requests.push({
        createTable: {
          objectId,
          rows: el.rows,
          columns: el.cols,
          elementProperties: makeElementProperties(slideObjectId, el.x, el.y, el.w, el.h),
        },
      });

      if (el.col_widths_px && el.col_widths_px.length === el.cols) {
        // Scale proportionally to el.w and iteratively rebalance unlocked columns after applying
        // the 32 pt minimum so narrow columns do not widen the table past el.w when budget allows.
        const totalEmu = Math.max(0, pxToEmu(el.w));
        const rawSum = el.col_widths_px.reduce((acc, v) => acc + v, 0);
        const colWidthsEmu = new Array<number>(el.cols).fill(MIN_GSLIDES_COL_WIDTH_EMU);
        if (rawSum > 0 && totalEmu > el.cols * MIN_GSLIDES_COL_WIDTH_EMU) {
          const locked = new Array<boolean>(el.cols).fill(false);
          let remainingEmu = totalEmu;
          let unlockedRawSum = rawSum;
          let changed = true;
          while (changed && unlockedRawSum > 0) {
            changed = false;
            for (let i = 0; i < el.cols; i++) {
              if (locked[i]) continue;
              const share = (el.col_widths_px[i] / unlockedRawSum) * remainingEmu;
              if (share <= MIN_GSLIDES_COL_WIDTH_EMU) {
                locked[i] = true;
                colWidthsEmu[i] = MIN_GSLIDES_COL_WIDTH_EMU;
                remainingEmu -= MIN_GSLIDES_COL_WIDTH_EMU;
                unlockedRawSum -= el.col_widths_px[i];
                changed = true;
              }
            }
          }
          const unlockedIndices: number[] = [];
          for (let i = 0; i < el.cols; i++) {
            if (!locked[i]) unlockedIndices.push(i);
          }
          if (unlockedIndices.length > 0 && unlockedRawSum > 0) {
            let assigned = 0;
            for (let u = 0; u < unlockedIndices.length; u++) {
              const idx = unlockedIndices[u];
              const width =
                u === unlockedIndices.length - 1
                  ? Math.max(MIN_GSLIDES_COL_WIDTH_EMU, remainingEmu - assigned)
                  : Math.max(
                      MIN_GSLIDES_COL_WIDTH_EMU,
                      Math.min(
                        remainingEmu -
                          assigned -
                          (unlockedIndices.length - 1 - u) * MIN_GSLIDES_COL_WIDTH_EMU,
                        Math.round((el.col_widths_px[idx] / unlockedRawSum) * remainingEmu)
                      )
                    );
              colWidthsEmu[idx] = width;
              assigned += width;
            }
          }
        } else if (rawSum <= 0 || totalEmu <= 0) {
          el.col_widths_px.forEach((cw, i) => {
            colWidthsEmu[i] = Math.max(MIN_GSLIDES_COL_WIDTH_EMU, pxToEmu(cw));
          });
        }

        colWidthsEmu.forEach((widthEmu, colIdx) => {
          requests.push({
            updateTableColumnProperties: {
              objectId,
              columnIndices: [colIdx],
              tableColumnProperties: {
                columnWidth: {
                  magnitude: widthEmu,
                  unit: "EMU",
                },
              },
              fields: "columnWidth",
            },
          });
        });
      }

      if (el.row_heights_px && el.row_heights_px.length === el.rows) {
        el.row_heights_px.forEach((rh, rowIdx) => {
          requests.push({
            updateTableRowProperties: {
              objectId,
              rowIndices: [rowIdx],
              tableRowProperties: {
                minRowHeight: {
                  magnitude: Math.max(1, pxToEmu(rh)),
                  unit: "EMU",
                },
              },
              fields: "minRowHeight",
            },
          });
        });
      }

      if (el.border_color === null || el.border_width_px === 0) {
        requests.push({
          updateTableBorderProperties: {
            objectId,
            borderPosition: "ALL",
            tableBorderProperties: {
              tableBorderFill: {
                solidFill: {
                  color: { rgbColor: { red: 0, green: 0, blue: 0 } },
                  alpha: 0,
                },
              },
            },
            fields: "tableBorderFill.solidFill.color,tableBorderFill.solidFill.alpha",
          },
        });
      } else {
        const borderProps: slides_v1.Schema$TableBorderProperties = {};
        const borderFields: string[] = [];
        if (typeof el.border_color === "string") {
          borderProps.tableBorderFill = {
            solidFill: {
              color: { rgbColor: hexToRgbFloat(el.border_color) },
            },
          };
          borderFields.push("tableBorderFill.solidFill.color");
        }
        if (el.border_width_px !== undefined && el.border_width_px > 0) {
          borderProps.weight = {
            magnitude: Math.max(0.5, pxToPt(el.border_width_px)),
            unit: "PT",
          };
          borderFields.push("weight");
        }
        if (borderFields.length > 0) {
          requests.push({
            updateTableBorderProperties: {
              objectId,
              borderPosition: "ALL",
              tableBorderProperties: borderProps,
              fields: borderFields.join(","),
            },
          });
        }
      }

      const alignMiddle =
        el.row_heights_px !== undefined ||
        el.col_widths_px !== undefined ||
        el.border_color !== undefined ||
        el.border_width_px !== undefined;

      for (const cell of el.cells) {
        if (cell.row < 0 || cell.row >= el.rows || cell.col < 0 || cell.col >= el.cols) {
          continue;
        }
        const cSpan = Math.min(cell.col_span ?? 1, el.cols - cell.col);
        const rSpan = Math.min(cell.row_span ?? 1, el.rows - cell.row);
        if (cSpan > 1 || rSpan > 1) {
          requests.push({
            mergeTableCells: {
              objectId,
              tableRange: {
                location: { rowIndex: cell.row, columnIndex: cell.col },
                rowSpan: rSpan,
                columnSpan: cSpan,
              },
            },
          });
        }
      }

      for (const cell of el.cells) {
        if (cell.row < 0 || cell.row >= el.rows || cell.col < 0 || cell.col >= el.cols) {
          continue;
        }
        const cellLocation: slides_v1.Schema$TableCellLocation = {
          rowIndex: cell.row,
          columnIndex: cell.col,
        };

        if (cell.text.length > 0) {
          requests.push({
            insertText: {
              objectId,
              cellLocation,
              insertionIndex: 0,
              text: cell.text,
            },
          });

          const textFields = ["fontSize", "bold", "foregroundColor"];
          const textStyle: slides_v1.Schema$TextStyle = {
            fontSize: { magnitude: pxToPt(cell.font_size_px), unit: "PT" },
            bold: cell.bold,
            foregroundColor: {
              opaqueColor: { rgbColor: hexToRgbFloat(cell.text_color) },
            },
          };
          if (cell.font_family) {
            textStyle.fontFamily = cell.font_family;
            textFields.push("fontFamily");
          }

          requests.push({
            updateTextStyle: {
              objectId,
              cellLocation,
              textRange: { type: "ALL" },
              style: textStyle,
              fields: textFields.join(","),
            },
          });

          if (cell.align) {
            requests.push({
              updateParagraphStyle: {
                objectId,
                cellLocation,
                textRange: { type: "ALL" },
                style: {
                  alignment: mapParagraphAlignment(cell.align),
                },
                fields: "alignment",
              },
            });
          }
        }

        const cellProps: slides_v1.Schema$TableCellProperties = {};
        const cellFields: string[] = [];
        if (cell.fill_color) {
          cellProps.tableCellBackgroundFill = {
            solidFill: {
              color: { rgbColor: hexToRgbFloat(cell.fill_color) },
              ...(cell.fill_alpha !== undefined ? { alpha: cell.fill_alpha } : {}),
            },
          };
          cellFields.push("tableCellBackgroundFill.solidFill.color");
          if (cell.fill_alpha !== undefined) {
            cellFields.push("tableCellBackgroundFill.solidFill.alpha");
          }
        }
        if (alignMiddle) {
          cellProps.contentAlignment = "MIDDLE";
          cellFields.push("contentAlignment");
        }
        if (cellFields.length > 0) {
          requests.push({
            updateTableCellProperties: {
              objectId,
              tableRange: {
                location: cellLocation,
                rowSpan: 1,
                columnSpan: 1,
              },
              tableCellProperties: cellProps,
              fields: cellFields.join(","),
            },
          });
        }
      }
      return requests;
    }

    case "line": {
      const simplifiedPts: Array<{ x: number; y: number }> = [];
      if (el.points && el.points.length >= 2) {
        for (const pt of el.points) {
          if (
            simplifiedPts.length > 0 &&
            Math.hypot(
              pt.x - simplifiedPts[simplifiedPts.length - 1].x,
              pt.y - simplifiedPts[simplifiedPts.length - 1].y
            ) <= 0.1
          ) {
            continue;
          }
          while (simplifiedPts.length >= 2) {
            const a = simplifiedPts[simplifiedPts.length - 2];
            const b = simplifiedPts[simplifiedPts.length - 1];
            const chordLen = Math.hypot(pt.x - a.x, pt.y - a.y);
            const dev =
              chordLen > 0.001
                ? Math.abs((pt.y - a.y) * b.x - (pt.x - a.x) * b.y + pt.x * a.y - pt.y * a.x) /
                  chordLen
                : 0;
            const forwardDot = (b.x - a.x) * (pt.x - b.x) + (b.y - a.y) * (pt.y - b.y);
            if (dev <= 0.5 && forwardDot >= 0) {
              simplifiedPts.pop();
            } else {
              break;
            }
          }
          simplifiedPts.push({ x: pt.x, y: pt.y });
        }
      }

      const segments: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
      if (simplifiedPts.length >= 2) {
        for (let i = 0; i < simplifiedPts.length - 1; i++) {
          const p1 = simplifiedPts[i];
          const p2 = simplifiedPts[i + 1];
          if (Math.hypot(p2.x - p1.x, p2.y - p1.y) > 0.1) {
            segments.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });
          }
        }
      }
      if (segments.length === 0) {
        segments.push({ x1: el.x1, y1: el.y1, x2: el.x2, y2: el.y2 });
      }

      const dashStyle =
        el.dash_style === "dashed"
          ? "DASH"
          : el.dash_style === "dotted"
            ? "DOT"
            : undefined;
      const startArrow = mapGoogleArrowType(el.begin_arrow);
      const endArrow = mapGoogleArrowType(el.end_arrow);

      segments.forEach((seg, segIdx) => {
        const segObjectId = segments.length === 1 ? objectId : `${objectId}_seg${segIdx}`;
        const dx = seg.x2 - seg.x1;
        const dy = seg.y2 - seg.y1;
        const wEmu = Math.abs(pxToEmu(dx));
        const hEmu = Math.abs(pxToEmu(dy));
        const scaleX = dx < 0 ? -1 : 1;
        const scaleY = dy < 0 ? -1 : 1;

        requests.push({
          createLine: {
            objectId: segObjectId,
            category: "STRAIGHT",
            elementProperties: {
              pageObjectId: slideObjectId,
              size: {
                width: { magnitude: wEmu, unit: "EMU" },
                height: { magnitude: hEmu, unit: "EMU" },
              },
              transform: {
                scaleX,
                scaleY,
                shearX: 0,
                shearY: 0,
                translateX: pxToEmu(seg.x1),
                translateY: pxToEmu(seg.y1),
                unit: "EMU",
              },
            },
          },
        });

        const lineProperties: slides_v1.Schema$LineProperties = {
          lineFill: {
            solidFill: {
              color: { rgbColor: hexToRgbFloat(el.stroke_color) },
              ...(el.stroke_alpha !== undefined ? { alpha: el.stroke_alpha } : {}),
            },
          },
          weight: {
            magnitude: Math.max(0.5, pxToPt(el.stroke_width_px)),
            unit: "PT",
          },
        };
        const fields = ["lineFill.solidFill.color", "weight"];
        if (el.stroke_alpha !== undefined) {
          fields.push("lineFill.solidFill.alpha");
        }

        if (dashStyle) {
          lineProperties.dashStyle = dashStyle;
          fields.push("dashStyle");
        }
        if (segIdx === 0 && startArrow) {
          lineProperties.startArrow = startArrow;
          fields.push("startArrow");
        }
        if (segIdx === segments.length - 1 && endArrow) {
          lineProperties.endArrow = endArrow;
          fields.push("endArrow");
        }

        requests.push({
          updateLineProperties: {
            objectId: segObjectId,
            lineProperties,
            fields: fields.join(","),
          },
        });
      });
      return requests;
    }

    default: {
      const _exhaustive: never = el;
      return _exhaustive;
    }
  }
}

export function buildPresentationRequests(
  irInput: LayoutIR,
  resolvedImageUrls: ReadonlyMap<string, string> = new Map(),
  initialSlideId?: string
): slides_v1.Schema$Request[] {
  const ir = LayoutIRSchema.parse(irInput);
  const requests: slides_v1.Schema$Request[] = [];

  ir.slides.forEach((slide, slideIdx) => {
    const slideObjectId = `slide_${String(slideIdx + 1).padStart(3, "0")}`;

    requests.push({
      createSlide: {
        objectId: slideObjectId,
        insertionIndex: slideIdx,
        slideLayoutReference: { predefinedLayout: "BLANK" },
      },
    });

    const bgImageUrl = slide.background_image
      ? (resolvedImageUrls.get(slide.background_image) ?? slide.background_image)
      : undefined;

    requests.push({
      updatePageProperties: {
        objectId: slideObjectId,
        pageProperties: {
          pageBackgroundFill: bgImageUrl
            ? {
                stretchedPictureFill: {
                  contentUrl: bgImageUrl,
                },
              }
            : {
                solidFill: {
                  color: { rgbColor: hexToRgbFloat(slide.background_color) },
                },
              },
        },
        fields: bgImageUrl
          ? "pageBackgroundFill.stretchedPictureFill.contentUrl"
          : "pageBackgroundFill.solidFill.color",
      },
    });

    const sortedElements = [...slide.elements].sort((a, b) => a.z_index - b.z_index);
    sortedElements.forEach((el, elIdx) => {
      const objectId = `el_${String(slideIdx + 1).padStart(3, "0")}_${String(elIdx + 1).padStart(4, "0")}`;
      requests.push(...buildElementRequests(slideObjectId, el, objectId, resolvedImageUrls));
    });
  });

  if (initialSlideId && ir.slides.length > 0) {
    requests.push({
      deleteObject: { objectId: initialSlideId },
    });
  }

  return requests;
}

function createGoogleAuth(credentialsPath: string) {
  const absPath = path.resolve(credentialsPath);
  if (!fs.existsSync(absPath)) {
    throw new Error(`Google credentials file not found: ${absPath}`);
  }
  // GoogleAuth natively supports both service_account and authorized_user OAuth2 JSON files
  return new google.auth.GoogleAuth({
    keyFile: absPath,
    scopes: GOOGLE_SCOPES,
  });
}

interface PreparedUpload {
  originalSrc: string;
  name: string;
  mimeType: string;
  buffer: Buffer;
}

function prepareUploadCandidates(ir: LayoutIR): PreparedUpload[] {
  const uniqueSources = new Set<string>();
  for (const slide of ir.slides) {
    if (slide.background_image && !isHttpUrl(slide.background_image)) {
      uniqueSources.add(slide.background_image);
    }
    for (const el of slide.elements) {
      if (el.type === "image" && !isHttpUrl((el as ImageNode).src)) {
        uniqueSources.add(el.src);
      }
    }
  }

  const uploads: PreparedUpload[] = [];
  let idx = 0;

  for (const src of uniqueSources) {
    idx++;
    if (src.startsWith("data:")) {
      const match = src.match(/^data:([^;]+);base64,(.+)$/i);
      if (!match) {
        throw new Error(
          `Unsupported non-base64 data URI image for Google Slides upload: ${src.slice(0, 64)}`
        );
      }
      const mimeType = match[1].trim();
      uploads.push({
        originalSrc: src,
        name: `slide-gen-temp-${Date.now()}-${idx}${extensionFromMimeType(mimeType)}`,
        mimeType,
        buffer: Buffer.from(match[2], "base64"),
      });
      continue;
    }

    const absPath = path.resolve(src);
    if (!fs.existsSync(absPath)) {
      throw new Error(`Local raster/image file not found for Google Drive upload: ${absPath}`);
    }
    uploads.push({
      originalSrc: src,
      name: `slide-gen-temp-${Date.now()}-${idx}-${path.basename(absPath)}`,
      mimeType: inferMimeType(absPath),
      buffer: fs.readFileSync(absPath),
    });
  }

  return uploads;
}

async function uploadTemporaryDriveImages(
  drive: DriveApiSubset,
  ir: LayoutIR,
  uploadedFileIds: string[]
): Promise<Map<string, string>> {
  // Pre-validate and load every local asset and data URI before creating any remote Drive file
  const preparedUploads = prepareUploadCandidates(ir);
  const urlMap = new Map<string, string>();

  for (const item of preparedUploads) {
    const body = Readable.from(item.buffer);
    let fileId: string | null | undefined;
    try {
      const created = await drive.files.create({
        requestBody: { name: item.name },
        media: { mimeType: item.mimeType, body },
        fields: "id",
      });
      fileId = created.data.id;
    } finally {
      if (!body.destroyed) {
        body.destroy();
      }
    }

    if (!fileId) {
      throw new Error(`Google Drive did not return a file ID for ${item.name}`);
    }
    // Track immediately after creation (before setting public permissions) so finally cleans up partial failures
    uploadedFileIds.push(fileId);

    await drive.permissions.create({
      fileId,
      requestBody: {
        role: "reader",
        type: "anyone",
      },
    });

    urlMap.set(item.originalSrc, `https://drive.google.com/uc?export=download&id=${fileId}`);
  }

  return urlMap;
}

export interface SlideNotesTarget {
  objectId?: string | null;
  slideProperties?: {
    notesPage?: {
      notesProperties?: {
        speakerNotesObjectId?: string | null;
      } | null;
    } | null;
  } | null;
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

export function buildSpeakerNotesRequests(
  irInput: LayoutIR,
  presentationSlides: readonly SlideNotesTarget[],
  plan?: DeckPlan
): slides_v1.Schema$Request[] {
  const ir = LayoutIRSchema.parse(irInput);
  const notesShapeBySlideId = new Map<string, string>();
  for (const slide of presentationSlides) {
    const slideId = slide.objectId;
    const notesObjId = slide.slideProperties?.notesPage?.notesProperties?.speakerNotesObjectId;
    if (slideId && notesObjId) {
      notesShapeBySlideId.set(slideId, notesObjId);
    }
  }

  const requests: slides_v1.Schema$Request[] = [];
  ir.slides.forEach((slide, slideIdx) => {
    const notes = resolveSlideSpeakerNotes(slide.speaker_notes, plan, slide.index, slideIdx + 1);
    if (!notes) return;
    const slideObjectId = `slide_${String(slideIdx + 1).padStart(3, "0")}`;
    const speakerNotesObjectId = notesShapeBySlideId.get(slideObjectId);
    if (!speakerNotesObjectId) return;
    requests.push({
      insertText: {
        objectId: speakerNotesObjectId,
        insertionIndex: 0,
        text: notes,
      },
    });
  });
  return requests;
}

export async function compileGslides(options: CompileGslidesOptions): Promise<CompileGslidesResult> {
  const rawIr = fs.readFileSync(options.irPath, "utf-8");
  const ir = LayoutIRSchema.parse(JSON.parse(rawIr));
  let plan = options.plan;
  if (!plan && options.planPath) {
    const rawPlan = fs.readFileSync(path.resolve(options.planPath), "utf-8");
    plan = DeckPlanSchema.parse(JSON.parse(rawPlan));
  }

  let slidesApi: SlidesApiSubset;
  let driveApi: DriveApiSubset;

  if (options.clients) {
    slidesApi = options.clients.slidesApi;
    driveApi = options.clients.driveApi;
  } else {
    const credentialsPath = (
      options.credentialsPath ??
      process.env.GOOGLE_CREDENTIALS_PATH ??
      ""
    ).trim();
    if (!credentialsPath) {
      throw new Error(
        "GOOGLE_CREDENTIALS_PATH is not set. Configure a Service Account or OAuth2 credentials JSON file."
      );
    }
    const auth = createGoogleAuth(credentialsPath);
    slidesApi = google.slides({ version: "v1", auth }) as unknown as SlidesApiSubset;
    driveApi = google.drive({ version: "v3", auth }) as unknown as DriveApiSubset;
  }

  const uploadedFileIds: string[] = [];

  try {
    const urlMap = await uploadTemporaryDriveImages(driveApi, ir, uploadedFileIds);

    const presentation = await slidesApi.presentations.create({
      requestBody: {
        title: options.title,
      },
    });

    const presentationId = presentation.data.presentationId;
    if (!presentationId) {
      throw new Error("Google Slides API did not return a presentationId.");
    }

    const initialSlideId = presentation.data.slides?.[0]?.objectId ?? undefined;
    const allRequests = buildPresentationRequests(ir, urlMap, initialSlideId);
    const batches = chunkRequests(allRequests, MAX_BATCH_REQUESTS);

    for (const requests of batches) {
      await slidesApi.presentations.batchUpdate({
        presentationId,
        requestBody: { requests },
      });
    }

    let notesCount = 0;
    const hasAnyNotes = ir.slides.some((s, idx) =>
      Boolean(resolveSlideSpeakerNotes(s.speaker_notes, plan, s.index, idx + 1))
    );
    if (hasAnyNotes && typeof slidesApi.presentations.get === "function") {
      const fetched = await slidesApi.presentations.get({
        presentationId,
        fields: "slides(objectId,slideProperties.notesPage.notesProperties.speakerNotesObjectId)",
      });
      const notesRequests = buildSpeakerNotesRequests(ir, fetched.data.slides ?? [], plan);
      notesCount = notesRequests.length;
      for (const noteBatch of chunkRequests(notesRequests, MAX_BATCH_REQUESTS)) {
        await slidesApi.presentations.batchUpdate({
          presentationId,
          requestBody: { requests: noteBatch },
        });
      }
    }

    return {
      status: "ok",
      presentation_id: presentationId,
      url: `https://docs.google.com/presentation/d/${presentationId}/edit`,
      ...(notesCount > 0 ? { notes_count: notesCount } : {}),
    };
  } finally {
    if (uploadedFileIds.length > 0) {
      const results = await Promise.allSettled(
        uploadedFileIds.map((fileId) => driveApi.files.delete({ fileId }))
      );
      results.forEach((result, idx) => {
        if (result.status === "rejected") {
          console.warn(
            `[compile-gslides] Warning: failed to delete temporary Drive file "${uploadedFileIds[idx]}": ${String(result.reason)}`
          );
        }
      });
    }
  }
}

async function runCli(): Promise<void> {
  dotenv.config();
  const args = process.argv.slice(2);
  const irPath = requireFlag(args, "--ir", USAGE);
  const title = requireFlag(args, "--title", USAGE);
  const planPath = getFlag(args, "--plan");

  const result = await compileGslides({ irPath, title, planPath });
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
