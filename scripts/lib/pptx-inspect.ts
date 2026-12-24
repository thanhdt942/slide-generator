import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

export interface PptxThemeColors {
  [slot: string]: string;
}

export interface PptxSlideElementSummary {
  type: "shape" | "text" | "image" | "table";
  x_pct: number;
  y_pct: number;
  w_pct: number;
  h_pct: number;
  shape_preset?: string;
  fill_hex?: string;
  border_hex?: string;
  border_pt?: number;
  rotation_deg?: number;
  text?: string;
  font_family?: string;
  font_size_pt?: number;
  bold?: boolean;
  text_color_hex?: string;
  table_rows?: number;
  table_cols?: number;
  media_ref?: string;
}

export interface PptxSlideSummary {
  index: number;
  path: string;
  layout_ref?: string;
  background_hex?: string;
  title_guess?: string;
  text_snippets: string[];
  shape_count: number;
  table_count: number;
  image_count: number;
  colors: string[];
  elements: PptxSlideElementSummary[];
}

export interface PptxMediaEntry {
  zip_path: string;
  file_name: string;
  bytes: number;
  extracted_path?: string;
}

export interface PptxInspectReport {
  source_path: string;
  slide_size_in: { width: number; height: number } | null;
  aspect_ratio: string | null;
  slide_count: number;
  theme_fonts: { major?: string; minor?: string };
  fonts: Array<{ name: string; count: number }>;
  theme_colors: PptxThemeColors;
  top_colors: Array<{ hex: string; count: number }>;
  slides: PptxSlideSummary[];
  media: PptxMediaEntry[];
}

export interface InspectPptxOptions {
  outAssetsDir?: string;
}

const EMU_PER_INCH = 914400;
const EMU_PER_PT = 12700;
const MAX_ZIP_ENTRY_BYTES = 64 * 1024 * 1024; // 64 MiB cap against decompression bombs
const MAX_ELEMENTS_PER_SLIDE = 40;

const DEFAULT_COLOR_MAP: Readonly<Record<string, string>> = {
  bg1: "lt1",
  tx1: "dk1",
  bg2: "lt2",
  tx2: "dk2",
  accent1: "accent1",
  accent2: "accent2",
  accent3: "accent3",
  accent4: "accent4",
  accent5: "accent5",
  accent6: "accent6",
  hlink: "hlink",
  folHlink: "folHlink",
};

interface EmuBox {
  x: number;
  y: number;
  w: number;
  h: number;
  rotDeg?: number;
}

interface GroupTransform {
  offX: number;
  offY: number;
  extX: number;
  extY: number;
  chOffX: number;
  chOffY: number;
  chExtX: number;
  chExtY: number;
}

interface SlideContainerMetadata {
  backgroundXml?: string;
  colorMap?: Record<string, string>;
  placeholdersByType: Map<string, EmuBox>;
  placeholdersByIdx: Map<string, EmuBox>;
  masterPath?: string;
}

interface ResolvedSlideContext {
  colorMap: Record<string, string>;
  backgroundHex?: string;
  layoutMeta?: SlideContainerMetadata;
  masterMeta?: SlideContainerMetadata;
}

/**
 * Pure-Node ZIP archive reader using the central directory (handles data descriptors
 * written by PowerPoint, Google Slides, LibreOffice, and PptxGenJS).
 */
export function readZipEntries(zipBuffer: Buffer, label = "archive"): Map<string, Buffer> {
  const entries = new Map<string, Buffer>();
  if (zipBuffer.length < 22) {
    throw new Error(`File "${label}" is not a valid ZIP/PPTX archive (too small)`);
  }

  let eocdOffset = -1;
  for (let i = zipBuffer.length - 22; i >= Math.max(0, zipBuffer.length - 65557); i--) {
    if (
      zipBuffer.readUInt32LE(i) === 0x06054b50 &&
      zipBuffer.readUInt16LE(i + 20) === zipBuffer.length - (i + 22)
    ) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error(`File "${label}" is not a valid ZIP/PPTX archive (EOCD signature missing)`);
  }

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  let cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);
  if (totalEntries === 0xffff || cdOffset === 0xffffffff) {
    throw new Error(`File "${label}" uses ZIP64 extensions, which are not supported`);
  }

  for (let i = 0; i < totalEntries; i++) {
    if (cdOffset + 46 > zipBuffer.length || zipBuffer.readUInt32LE(cdOffset) !== 0x02014b50) {
      throw new Error(`File "${label}" has a corrupt ZIP central directory`);
    }
    const method = zipBuffer.readUInt16LE(cdOffset + 10);
    const compressedSize = zipBuffer.readUInt32LE(cdOffset + 20);
    const uncompressedSize = zipBuffer.readUInt32LE(cdOffset + 24);
    const nameLen = zipBuffer.readUInt16LE(cdOffset + 28);
    const extraLen = zipBuffer.readUInt16LE(cdOffset + 30);
    const commentLen = zipBuffer.readUInt16LE(cdOffset + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(cdOffset + 42);

    if (
      compressedSize === 0xffffffff ||
      uncompressedSize === 0xffffffff ||
      localHeaderOffset === 0xffffffff
    ) {
      throw new Error(`File "${label}" uses ZIP64 entry headers, which are not supported`);
    }
    if (cdOffset + 46 + nameLen + extraLen + commentLen > zipBuffer.length) {
      throw new Error(`File "${label}" has a truncated ZIP central directory entry`);
    }
    const rawName = zipBuffer.subarray(cdOffset + 46, cdOffset + 46 + nameLen).toString("utf-8");
    const name = rawName.replace(/\\/g, "/");

    if (
      localHeaderOffset + 30 > zipBuffer.length ||
      zipBuffer.readUInt32LE(localHeaderOffset) !== 0x04034b50
    ) {
      throw new Error(`File "${label}" has a corrupt local file header for "${name}"`);
    }
    const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > zipBuffer.length) {
      throw new Error(`File "${label}" entry "${name}" extends past end of archive`);
    }
    if (uncompressedSize > MAX_ZIP_ENTRY_BYTES) {
      throw new Error(
        `File "${label}" entry "${name}" exceeds the ${MAX_ZIP_ENTRY_BYTES}-byte safety limit`
      );
    }

    const rawData = zipBuffer.subarray(dataStart, dataEnd);
    let content: Buffer;
    if (method === 0) {
      if (rawData.length > MAX_ZIP_ENTRY_BYTES) {
        throw new Error(
          `File "${label}" entry "${name}" exceeds the ${MAX_ZIP_ENTRY_BYTES}-byte safety limit`
        );
      }
      content = rawData;
    } else if (method === 8) {
      content = zlib.inflateRawSync(rawData, { maxOutputLength: MAX_ZIP_ENTRY_BYTES });
    } else {
      throw new Error(`Unsupported ZIP compression method ${method} for entry "${name}"`);
    }
    entries.set(name, content);

    cdOffset += 46 + nameLen + extraLen + commentLen;
  }

  return entries;
}

function decodeXmlEntities(text: string): string {
  return text.replace(
    /&(?:amp|lt|gt|quot|apos|#x[0-9a-fA-F]+|#\d+);/g,
    (entity) => {
      switch (entity) {
        case "&amp;":
          return "&";
        case "&lt;":
          return "<";
        case "&gt;":
          return ">";
        case "&quot;":
          return '"';
        case "&apos;":
          return "'";
        default: {
          const cp = entity.startsWith("&#x")
            ? Number.parseInt(entity.slice(3, -1), 16)
            : Number.parseInt(entity.slice(2, -1), 10);
          return Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff
            ? String.fromCodePoint(cp)
            : entity;
        }
      }
    }
  );
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function classifyAspectRatio(widthIn: number, heightIn: number): string {
  if (heightIn <= 0) return "unknown";
  const ratio = widthIn / heightIn;
  if (Math.abs(ratio - 16 / 9) < 0.05) return "16:9";
  if (Math.abs(ratio - 16 / 10) < 0.05) return "16:10";
  if (Math.abs(ratio - 4 / 3) < 0.05) return "4:3";
  return `${widthIn.toFixed(2)}:${heightIn.toFixed(2)}`;
}

function extractLatinTypeface(fontBlockXml: string | undefined): string | undefined {
  if (!fontBlockXml) return undefined;
  const m = fontBlockXml.match(/<a:latin\b[^>]*typeface="([^"]*)"/);
  const name = m?.[1] ? decodeXmlEntities(m[1]).trim() : "";
  return name || undefined;
}

function resolveThemeFont(
  rawTypeface: string | undefined,
  themeFonts: { major?: string; minor?: string }
): string | undefined {
  if (!rawTypeface) return undefined;
  const cleaned = decodeXmlEntities(rawTypeface).trim();
  if (!cleaned) return undefined;
  if (cleaned.startsWith("+mj")) return themeFonts.major;
  if (cleaned.startsWith("+mn")) return themeFonts.minor;
  return cleaned;
}

function parseColorMapTag(xml: string): Record<string, string> | undefined {
  const tag =
    xml.match(/<p:clrMap\b[^>]*\/?>/)?.[0] ??
    xml.match(/<a:overrideClrMapping\b[^>]*\/?>/)?.[0];
  if (!tag) return undefined;
  const map: Record<string, string> = {};
  const attrRe = /\b(bg1|tx1|bg2|tx2|accent[1-6]|hlink|folHlink)="([a-zA-Z0-9]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = attrRe.exec(tag)) !== null) {
    map[m[1]] = m[2];
  }
  return Object.keys(map).length > 0 ? map : undefined;
}

function resolveColorFromXml(
  xmlFragment: string,
  themeColors: PptxThemeColors,
  colorMap: Readonly<Record<string, string>> = DEFAULT_COLOR_MAP
): string | undefined {
  const srgb = xmlFragment.match(/<a:srgbClr\b[^>]*val="([0-9A-Fa-f]{6})"/);
  if (srgb?.[1]) {
    return `#${srgb[1].toUpperCase()}`;
  }
  const sys = xmlFragment.match(/<a:sysClr\b[^>]*lastClr="([0-9A-Fa-f]{6})"/);
  if (sys?.[1]) {
    return `#${sys[1].toUpperCase()}`;
  }
  const scheme = xmlFragment.match(/<a:schemeClr\b[^>]*val="([a-zA-Z0-9]+)"/);
  if (scheme?.[1]) {
    const key = scheme[1];
    const mappedKey = colorMap[key] ?? DEFAULT_COLOR_MAP[key] ?? key;
    return themeColors[mappedKey] ?? themeColors[key];
  }
  return undefined;
}

function extractSolidFillColor(
  xmlFragment: string,
  themeColors: PptxThemeColors,
  colorMap: Readonly<Record<string, string>> = DEFAULT_COLOR_MAP
): string | undefined {
  const solidMatch = xmlFragment.match(/<a:solidFill\b[^>]*?(?<!\/)>([\s\S]*?)<\/a:solidFill>/);
  if (!solidMatch) return undefined;
  return resolveColorFromXml(solidMatch[1], themeColors, colorMap);
}

function extractRawBackgroundXml(xml: string): string | undefined {
  return xml.match(/<p:bg\b[^>]*?(?<!\/)>([\s\S]*?)<\/p:bg>/)?.[1];
}

function resolveBackgroundXmlHex(
  bgXml: string | undefined,
  themeColors: PptxThemeColors,
  colorMap: Readonly<Record<string, string>>
): string | undefined {
  if (!bgXml) return undefined;
  const solid = extractSolidFillColor(bgXml, themeColors, colorMap);
  if (solid) return solid;
  const bgRef = bgXml.match(/<p:bgRef\b[^>]*?(?<!\/)>([\s\S]*?)<\/p:bgRef>/);
  if (bgRef) return resolveColorFromXml(bgRef[1], themeColors, colorMap);
  return undefined;
}

function parseXfrmBox(xmlFragment: string): EmuBox | undefined {
  const xfrmMatch = xmlFragment.match(/<(a|p):xfrm\b([^>]*?)(?<!\/)>([\s\S]*?)<\/\1:xfrm>/);
  if (!xfrmMatch) return undefined;
  const attrs = xfrmMatch[2];
  const body = xfrmMatch[3];
  const offTag = body.match(/<a:off\b[^>]*\/?>/)?.[0];
  const extTag = body.match(/<a:ext\b[^>]*\/?>/)?.[0];
  if (!offTag || !extTag) return undefined;

  const xStr = offTag.match(/\bx="(-?\d+)"/)?.[1];
  const yStr = offTag.match(/\by="(-?\d+)"/)?.[1];
  const cxStr = extTag.match(/\bcx="(\d+)"/)?.[1];
  const cyStr = extTag.match(/\bcy="(\d+)"/)?.[1];
  if (!xStr || !yStr || !cxStr || !cyStr) return undefined;

  const x = Number.parseInt(xStr, 10);
  const y = Number.parseInt(yStr, 10);
  const w = Number.parseInt(cxStr, 10);
  const h = Number.parseInt(cyStr, 10);
  if (w <= 0 || h <= 0) return undefined;

  let rotDeg: number | undefined;
  const rotStr = attrs.match(/\brot="(-?\d+)"/)?.[1];
  if (rotStr) {
    let deg = (((Number.parseInt(rotStr, 10) / 60000) % 360) + 360) % 360;
    if (deg > 180) deg -= 360;
    const rounded = round1(deg);
    if (rounded !== 0) rotDeg = rounded;
  }

  return { x, y, w, h, ...(rotDeg !== undefined ? { rotDeg } : {}) };
}

function parseGroupTransform(grpSpPrXml: string): GroupTransform | undefined {
  const xfrmMatch = grpSpPrXml.match(/<a:xfrm\b[^>]*?(?<!\/)>([\s\S]*?)<\/a:xfrm>/);
  if (!xfrmMatch) return undefined;
  const body = xfrmMatch[1];
  const offTag = body.match(/<a:off\b[^>]*\/?>/)?.[0];
  const extTag = body.match(/<a:ext\b[^>]*\/?>/)?.[0];
  const chOffTag = body.match(/<a:chOff\b[^>]*\/?>/)?.[0];
  const chExtTag = body.match(/<a:chExt\b[^>]*\/?>/)?.[0];
  if (!offTag || !extTag || !chOffTag || !chExtTag) return undefined;

  const offX = Number.parseInt(offTag.match(/\bx="(-?\d+)"/)?.[1] ?? "", 10);
  const offY = Number.parseInt(offTag.match(/\by="(-?\d+)"/)?.[1] ?? "", 10);
  const extX = Number.parseInt(extTag.match(/\bcx="(\d+)"/)?.[1] ?? "", 10);
  const extY = Number.parseInt(extTag.match(/\bcy="(\d+)"/)?.[1] ?? "", 10);
  const chOffX = Number.parseInt(chOffTag.match(/\bx="(-?\d+)"/)?.[1] ?? "", 10);
  const chOffY = Number.parseInt(chOffTag.match(/\by="(-?\d+)"/)?.[1] ?? "", 10);
  const chExtX = Number.parseInt(chExtTag.match(/\bcx="(\d+)"/)?.[1] ?? "", 10);
  const chExtY = Number.parseInt(chExtTag.match(/\bcy="(\d+)"/)?.[1] ?? "", 10);

  if (
    [offX, offY, extX, extY, chOffX, chOffY, chExtX, chExtY].some((n) => !Number.isFinite(n)) ||
    extX <= 0 ||
    extY <= 0 ||
    chExtX <= 0 ||
    chExtY <= 0
  ) {
    return undefined;
  }
  return { offX, offY, extX, extY, chOffX, chOffY, chExtX, chExtY };
}

function applyGroupStack(box: EmuBox, stack: readonly GroupTransform[]): EmuBox {
  let { x, y, w, h } = box;
  for (let i = stack.length - 1; i >= 0; i--) {
    const g = stack[i];
    const sx = g.extX / g.chExtX;
    const sy = g.extY / g.chExtY;
    x = g.offX + (x - g.chOffX) * sx;
    y = g.offY + (y - g.chOffY) * sy;
    w = w * sx;
    h = h * sy;
  }
  return { x, y, w, h, ...(box.rotDeg !== undefined ? { rotDeg: box.rotDeg } : {}) };
}

function parseRelsMap(relsXml: string | undefined, baseDir: string): Map<string, string> {
  const map = new Map<string, string>();
  if (!relsXml) return map;
  const relRe = /<Relationship\b[^>]*>/gi;
  let rm: RegExpExecArray | null;
  while ((rm = relRe.exec(relsXml)) !== null) {
    const tag = rm[0];
    const id = tag.match(/\bId="([^"]+)"/)?.[1];
    const target = tag.match(/\bTarget="([^"]+)"/)?.[1];
    if (id && target) {
      const normalizedTarget = target.startsWith("/")
        ? target.slice(1)
        : path.posix.normalize(path.posix.join(baseDir, target.replace(/\\/g, "/")));
      map.set(id, normalizedTarget);
    }
  }
  return map;
}

function parseContainerMetadata(xml: string, masterPath?: string): SlideContainerMetadata {
  const placeholdersByType = new Map<string, EmuBox>();
  const placeholdersByIdx = new Map<string, EmuBox>();
  const backgroundXml = extractRawBackgroundXml(xml);
  const colorMap = parseColorMapTag(xml);

  const spRe = /<p:sp\b[^>]*?(?<!\/)>([\s\S]*?)<\/p:sp>/g;
  let m: RegExpExecArray | null;
  while ((m = spRe.exec(xml)) !== null) {
    const spXml = m[1];
    const phTag = spXml.match(/<p:ph\b[^>]*\/?>/)?.[0];
    if (!phTag) continue;
    const spPr = spXml.match(/<p:spPr\b[^>]*?(?<!\/)>([\s\S]*?)<\/p:spPr>/)?.[1];
    if (!spPr) continue;
    const box = parseXfrmBox(spPr);
    if (!box) continue;
    const phIdx = phTag.match(/\bidx="([^"]+)"/)?.[1];
    const phType = phTag.match(/\btype="([^"]+)"/)?.[1] ?? (phIdx ? undefined : "body");
    if (phIdx && !placeholdersByIdx.has(phIdx)) placeholdersByIdx.set(phIdx, box);
    if (phType && !placeholdersByType.has(phType)) placeholdersByType.set(phType, box);
  }

  return {
    backgroundXml,
    colorMap,
    placeholdersByType,
    placeholdersByIdx,
    ...(masterPath ? { masterPath } : {}),
  };
}

function lookupPlaceholderBox(
  elementXml: string,
  layoutMeta?: SlideContainerMetadata,
  masterMeta?: SlideContainerMetadata
): EmuBox | undefined {
  const phTag = elementXml.match(/<p:ph\b[^>]*\/?>/)?.[0];
  if (!phTag) return undefined;
  const phIdx = phTag.match(/\bidx="([^"]+)"/)?.[1];
  const phType = phTag.match(/\btype="([^"]+)"/)?.[1] ?? (phIdx ? undefined : "body");
  for (const container of [layoutMeta, masterMeta]) {
    if (!container) continue;
    const byIdx = phIdx ? container.placeholdersByIdx.get(phIdx) : undefined;
    if (byIdx) return byIdx;
    const byType = phType ? container.placeholdersByType.get(phType) : undefined;
    if (byType) return byType;
  }
  return undefined;
}

function parseThemeXml(xml: string): {
  colors: PptxThemeColors;
  fonts: { major?: string; minor?: string };
} {
  const colors: PptxThemeColors = {};
  const schemeMatch = xml.match(/<a:clrScheme\b[^>]*?(?<!\/)>([\s\S]*?)<\/a:clrScheme>/);
  if (schemeMatch) {
    const slotPattern = /<a:([a-zA-Z0-9]+)>([\s\S]*?)<\/a:\1>/g;
    let m: RegExpExecArray | null;
    while ((m = slotPattern.exec(schemeMatch[1])) !== null) {
      const slot = m[1];
      const body = m[2];
      const srgb = body.match(/<a:srgbClr\b[^>]*val="([0-9A-Fa-f]{6})"/);
      const sys = body.match(/<a:sysClr\b[^>]*lastClr="([0-9A-Fa-f]{6})"/);
      const hex = srgb?.[1] ?? sys?.[1];
      if (hex) {
        colors[slot] = `#${hex.toUpperCase()}`;
      }
    }
  }

  const majorBlock = xml.match(/<a:majorFont\b[^>]*?(?<!\/)>([\s\S]*?)<\/a:majorFont>/)?.[1];
  const minorBlock = xml.match(/<a:minorFont\b[^>]*?(?<!\/)>([\s\S]*?)<\/a:minorFont>/)?.[1];
  const fonts: { major?: string; minor?: string } = {};
  const major = extractLatinTypeface(majorBlock);
  const minor = extractLatinTypeface(minorBlock);
  if (major) fonts.major = major;
  if (minor) fonts.minor = minor;
  return { colors, fonts };
}

function collectColorsFromXml(xml: string, counts: Map<string, number>): string[] {
  const seen = new Set<string>();
  const re = /<a:srgbClr\b[^>]*val="([0-9A-Fa-f]{6})"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) {
    const hex = `#${m[1].toUpperCase()}`;
    seen.add(hex);
    counts.set(hex, (counts.get(hex) ?? 0) + 1);
  }
  return Array.from(seen);
}

function collectFontsFromXml(xml: string, counts: Map<string, number>): void {
  const re = /\btypeface="([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) {
    const name = decodeXmlEntities(m[1]).trim();
    if (!name || name.startsWith("+")) continue;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
}

function extractParagraphSnippets(xml: string): string[] {
  const snippets: string[] = [];
  const pRegex = /<a:p\b[^>]*?(?<!\/)>([\s\S]*?)<\/a:p>/g;
  let pm: RegExpExecArray | null;
  while ((pm = pRegex.exec(xml)) !== null) {
    const runs: string[] = [];
    const tRegex = /<a:t\b[^>]*?(?<!\/)>([\s\S]*?)<\/a:t>/g;
    let tm: RegExpExecArray | null;
    while ((tm = tRegex.exec(pm[1])) !== null) {
      runs.push(decodeXmlEntities(tm[1]));
    }
    const line = runs.join("").replace(/\s+/g, " ").trim();
    if (line) {
      snippets.push(line);
      if (snippets.length >= 25) break;
    }
  }
  return snippets;
}

function extractShapeStyleFallback(
  spXml: string,
  themeColors: PptxThemeColors,
  themeFonts: { major?: string; minor?: string },
  colorMap: Readonly<Record<string, string>>
): { fillHex?: string; borderHex?: string; textColorHex?: string; fontFamily?: string } {
  const styleBlock = spXml.match(/<p:style\b[^>]*?(?<!\/)>([\s\S]*?)<\/p:style>/)?.[1];
  if (!styleBlock) return {};

  let fillHex: string | undefined;
  const fillRef = styleBlock.match(
    /<a:fillRef\b[^>]*\bidx="([1-9]\d*)"[^>]*?(?<!\/)>([\s\S]*?)<\/a:fillRef>/
  );
  if (fillRef) {
    fillHex = resolveColorFromXml(fillRef[2], themeColors, colorMap);
  }

  let borderHex: string | undefined;
  const lnRef = styleBlock.match(
    /<a:lnRef\b[^>]*\bidx="([1-9]\d*)"[^>]*?(?<!\/)>([\s\S]*?)<\/a:lnRef>/
  );
  if (lnRef) {
    borderHex = resolveColorFromXml(lnRef[2], themeColors, colorMap);
  }

  let textColorHex: string | undefined;
  let fontFamily: string | undefined;
  const fontRef = styleBlock.match(
    /<a:fontRef\b((?:[^>"'/]|"[^"]*"|'[^']*'|\/(?!>))*)(?:\/>|>([\s\S]*?)<\/a:fontRef>)/
  );
  if (fontRef) {
    const idx = fontRef[1].match(/\bidx="(major|minor)"/i)?.[1]?.toLowerCase();
    if (idx === "major") fontFamily = themeFonts.major;
    else if (idx === "minor") fontFamily = themeFonts.minor;
    if (fontRef[2]) {
      textColorHex = resolveColorFromXml(fontRef[2], themeColors, colorMap);
    }
  }

  return { fillHex, borderHex, textColorHex, fontFamily };
}

function extractTypographyFromTxBody(
  txBody: string,
  themeColors: PptxThemeColors,
  themeFonts: { major?: string; minor?: string },
  colorMap: Readonly<Record<string, string>>
): { fontFamily?: string; fontSizePt?: number; bold?: boolean; textColorHex?: string } {
  let fontFamily: string | undefined;
  let fontSizePt: number | undefined;
  let bold: boolean | undefined;
  let textColorHex: string | undefined;

  const scanTag = (tagName: "rPr" | "defRPr"): void => {
    const re = new RegExp(
      `<a:${tagName}\\b((?:[^>"'/]|"[^"]*"|'[^']*'|\\/(?!>))*)(?:\\/>|>([\\s\\S]*?)<\\/a:${tagName}>)`,
      "g"
    );
    let m: RegExpExecArray | null;
    while ((m = re.exec(txBody)) !== null) {
      const attrs = m[1] ?? "";
      const body = m[2] ?? "";
      if (fontSizePt === undefined) {
        const szStr = attrs.match(/\bsz="(\d+)"/)?.[1];
        if (szStr) fontSizePt = round1(Number.parseInt(szStr, 10) / 100);
      }
      if (bold === undefined) {
        const bStr = attrs.match(/\bb="([01])"/)?.[1];
        if (bStr) bold = bStr === "1";
      }
      if (textColorHex === undefined && body) {
        textColorHex = extractSolidFillColor(body, themeColors, colorMap);
      }
      if (fontFamily === undefined && body) {
        const rawFont = body.match(/<a:latin\b[^>]*typeface="([^"]+)"/)?.[1];
        fontFamily = resolveThemeFont(rawFont, themeFonts);
      }
      if (
        fontSizePt !== undefined &&
        bold !== undefined &&
        textColorHex !== undefined &&
        fontFamily !== undefined
      ) {
        break;
      }
    }
  };

  scanTag("rPr");
  scanTag("defRPr");
  return { fontFamily, fontSizePt, bold, textColorHex };
}

function extractShapeElement(
  spXml: string,
  slideSizeEmu: { cx: number; cy: number },
  groupStack: readonly GroupTransform[],
  themeColors: PptxThemeColors,
  themeFonts: { major?: string; minor?: string },
  slideCtx: ResolvedSlideContext
): PptxSlideElementSummary | null {
  const spPr = spXml.match(/<p:spPr\b[^>]*?(?<!\/)>([\s\S]*?)<\/p:spPr>/)?.[1] ?? "";
  let box = parseXfrmBox(spPr);
  if (!box) {
    box = lookupPlaceholderBox(spXml, slideCtx.layoutMeta, slideCtx.masterMeta);
  }
  if (!box) return null;

  const mapped = groupStack.length > 0 ? applyGroupStack(box, groupStack) : box;
  const preset = spPr.match(/<a:prstGeom\b[^>]*prst="([^"]+)"/)?.[1];
  const styleFallback = extractShapeStyleFallback(spXml, themeColors, themeFonts, slideCtx.colorMap);

  // Strip <a:ln> and <a:effectLst> (both self-closing and paired) before reading shape fill
  const spPrForFill = spPr
    .replace(/<a:ln\b[^>]*\/>/g, "")
    .replace(/<a:ln\b[^>]*?(?<!\/)>[\s\S]*?<\/a:ln>/g, "")
    .replace(/<a:effectLst\b[^>]*\/>/g, "")
    .replace(/<a:effectLst\b[^>]*?(?<!\/)>[\s\S]*?<\/a:effectLst>/g, "");
  const explicitNoFill = /<a:noFill\b/.test(spPrForFill);
  const fillHex = explicitNoFill
    ? undefined
    : (extractSolidFillColor(spPrForFill, themeColors, slideCtx.colorMap) ?? styleFallback.fillHex);

  let borderHex: string | undefined;
  let borderPt: number | undefined;
  const lnMatch = spPr.match(/<a:ln\b([^>]*?)(?<!\/)>([\s\S]*?)<\/a:ln>/);
  if (lnMatch) {
    if (!/<a:noFill\b/.test(lnMatch[2])) {
      borderHex =
        extractSolidFillColor(lnMatch[2], themeColors, slideCtx.colorMap) ??
        styleFallback.borderHex;
      const wStr = lnMatch[1].match(/\bw="(\d+)"/)?.[1];
      if (wStr) {
        const pt = round2(Number.parseInt(wStr, 10) / EMU_PER_PT);
        if (pt > 0) borderPt = pt;
      } else if (borderHex) {
        borderPt = 1;
      }
    }
  } else if (styleFallback.borderHex) {
    borderHex = styleFallback.borderHex;
    borderPt = 1;
  }

  const txBody = spXml.match(/<p:txBody\b[^>]*?(?<!\/)>([\s\S]*?)<\/p:txBody>/)?.[1] ?? "";
  const snippets = txBody ? extractParagraphSnippets(txBody) : [];
  const joinedText = snippets.join(" / ");
  const text = joinedText
    ? joinedText.length > 160
      ? `${joinedText.slice(0, 157)}...`
      : joinedText
    : undefined;

  const typo = txBody
    ? extractTypographyFromTxBody(txBody, themeColors, themeFonts, slideCtx.colorMap)
    : {};
  const fontFamily = typo.fontFamily ?? (text ? styleFallback.fontFamily : undefined);
  const textColorHex = typo.textColorHex ?? (text ? styleFallback.textColorHex : undefined);

  const hasVisibleBox = Boolean(
    fillHex || borderHex || /<a:(?:gradFill|blipFill|pattFill)\b/.test(spPrForFill)
  );
  // Skip empty invisible placeholder frames (e.g. blank footer/date/slide-number slots)
  if (!hasVisibleBox && !text) {
    return null;
  }
  const type: "shape" | "text" = !hasVisibleBox && text ? "text" : "shape";

  return {
    type,
    x_pct: round1((mapped.x / slideSizeEmu.cx) * 100),
    y_pct: round1((mapped.y / slideSizeEmu.cy) * 100),
    w_pct: round1((mapped.w / slideSizeEmu.cx) * 100),
    h_pct: round1((mapped.h / slideSizeEmu.cy) * 100),
    ...(preset && type === "shape" ? { shape_preset: preset } : {}),
    ...(fillHex ? { fill_hex: fillHex } : {}),
    ...(borderHex ? { border_hex: borderHex } : {}),
    ...(borderPt !== undefined && borderHex ? { border_pt: borderPt } : {}),
    ...(mapped.rotDeg !== undefined ? { rotation_deg: mapped.rotDeg } : {}),
    ...(text ? { text } : {}),
    ...(fontFamily ? { font_family: fontFamily } : {}),
    ...(typo.fontSizePt !== undefined ? { font_size_pt: typo.fontSizePt } : {}),
    ...(typo.bold !== undefined ? { bold: typo.bold } : {}),
    ...(textColorHex ? { text_color_hex: textColorHex } : {}),
  };
}

function extractPicElement(
  picXml: string,
  slideSizeEmu: { cx: number; cy: number },
  groupStack: readonly GroupTransform[],
  slideRels: ReadonlyMap<string, string>,
  mediaNameByZipPath: ReadonlyMap<string, string>,
  slideCtx: ResolvedSlideContext
): PptxSlideElementSummary | null {
  const spPr = picXml.match(/<p:spPr\b[^>]*?(?<!\/)>([\s\S]*?)<\/p:spPr>/)?.[1] ?? "";
  let box = parseXfrmBox(spPr);
  if (!box) {
    box = lookupPlaceholderBox(picXml, slideCtx.layoutMeta, slideCtx.masterMeta);
  }
  if (!box) return null;
  const mapped = groupStack.length > 0 ? applyGroupStack(box, groupStack) : box;

  const embedId = picXml.match(/<a:blip\b[^>]*\br:embed="([^"]+)"/)?.[1];
  const resolvedZipPath = embedId ? slideRels.get(embedId) : undefined;
  const mediaRef = resolvedZipPath
    ? (mediaNameByZipPath.get(resolvedZipPath.toLowerCase()) ?? path.posix.basename(resolvedZipPath))
    : undefined;

  return {
    type: "image",
    x_pct: round1((mapped.x / slideSizeEmu.cx) * 100),
    y_pct: round1((mapped.y / slideSizeEmu.cy) * 100),
    w_pct: round1((mapped.w / slideSizeEmu.cx) * 100),
    h_pct: round1((mapped.h / slideSizeEmu.cy) * 100),
    ...(mapped.rotDeg !== undefined ? { rotation_deg: mapped.rotDeg } : {}),
    ...(mediaRef ? { media_ref: mediaRef } : {}),
  };
}

function extractGraphicFrameElement(
  frameXml: string,
  slideSizeEmu: { cx: number; cy: number },
  groupStack: readonly GroupTransform[]
): PptxSlideElementSummary | null {
  if (!/<a:tbl\b/.test(frameXml)) return null;
  const box = parseXfrmBox(frameXml);
  if (!box) return null;
  const mapped = groupStack.length > 0 ? applyGroupStack(box, groupStack) : box;
  const tableRows = (frameXml.match(/<a:tr\b/g) ?? []).length;
  const tableCols = (frameXml.match(/<a:gridCol\b/g) ?? []).length;
  return {
    type: "table",
    x_pct: round1((mapped.x / slideSizeEmu.cx) * 100),
    y_pct: round1((mapped.y / slideSizeEmu.cy) * 100),
    w_pct: round1((mapped.w / slideSizeEmu.cx) * 100),
    h_pct: round1((mapped.h / slideSizeEmu.cy) * 100),
    ...(tableRows > 0 ? { table_rows: tableRows } : {}),
    ...(tableCols > 0 ? { table_cols: tableCols } : {}),
  };
}

function extractSlideElements(
  slideXml: string,
  slideSizeEmu: { cx: number; cy: number } | null,
  themeColors: PptxThemeColors,
  themeFonts: { major?: string; minor?: string },
  slideRels: ReadonlyMap<string, string>,
  mediaNameByZipPath: ReadonlyMap<string, string>,
  slideCtx: ResolvedSlideContext
): PptxSlideElementSummary[] {
  if (!slideSizeEmu || slideSizeEmu.cx <= 0 || slideSizeEmu.cy <= 0) {
    return [];
  }
  const rawSpTree = slideXml.match(/<p:spTree\b[^>]*?(?<!\/)>([\s\S]*?)<\/p:spTree>/)?.[1];
  if (!rawSpTree) return [];

  // Deduplicate modern PowerPoint <mc:AlternateContent> branches by dropping <mc:Fallback>
  const spTree = rawSpTree
    .replace(/<mc:Fallback\b[^>]*\/>/g, "")
    .replace(/<mc:Fallback\b[^>]*?(?<!\/)>[\s\S]*?<\/mc:Fallback>/g, "");

  const elements: PptxSlideElementSummary[] = [];
  const groupStack: GroupTransform[] = [];
  const groupHasTransform: boolean[] = [];

  // Guard every opening tag against self-closing `/>` so <p:grpSpPr/> or <p:grpSp/> never swallow subsequent elements
  const tokenRe =
    /<p:grpSp\b[^>]*\/>|<p:grpSp\b[^>]*?(?<!\/)>|<\/p:grpSp>|<p:grpSpPr\b[^>]*\/>|<p:grpSpPr\b[^>]*?(?<!\/)>[\s\S]*?<\/p:grpSpPr>|<p:sp\b[^>]*\/>|<p:sp\b[^>]*?(?<!\/)>[\s\S]*?<\/p:sp>|<p:pic\b[^>]*\/>|<p:pic\b[^>]*?(?<!\/)>[\s\S]*?<\/p:pic>|<p:graphicFrame\b[^>]*\/>|<p:graphicFrame\b[^>]*?(?<!\/)>[\s\S]*?<\/p:graphicFrame>/g;

  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(spTree)) !== null) {
    const tok = m[0];
    if (tok.endsWith("/>")) {
      continue;
    }
    if (tok.startsWith("<p:grpSp") && !tok.startsWith("<p:grpSpPr")) {
      groupHasTransform.push(false);
    } else if (tok.startsWith("<p:grpSpPr")) {
      const tr = parseGroupTransform(tok);
      if (tr && groupHasTransform.length > 0 && !groupHasTransform[groupHasTransform.length - 1]) {
        groupStack.push(tr);
        groupHasTransform[groupHasTransform.length - 1] = true;
      }
    } else if (tok === "</p:grpSp>") {
      const hadTr = groupHasTransform.pop();
      if (hadTr) groupStack.pop();
    } else if (elements.length < MAX_ELEMENTS_PER_SLIDE) {
      let el: PptxSlideElementSummary | null = null;
      if (tok.startsWith("<p:sp")) {
        el = extractShapeElement(tok, slideSizeEmu, groupStack, themeColors, themeFonts, slideCtx);
      } else if (tok.startsWith("<p:pic")) {
        el = extractPicElement(
          tok,
          slideSizeEmu,
          groupStack,
          slideRels,
          mediaNameByZipPath,
          slideCtx
        );
      } else if (tok.startsWith("<p:graphicFrame")) {
        el = extractGraphicFrameElement(tok, slideSizeEmu, groupStack);
      }
      if (el) elements.push(el);
    }
  }

  return elements;
}

function resolveOrderedSlideEntries(
  entries: ReadonlyMap<string, Buffer>,
  presXml: string | undefined
): Array<{ index: number; path: string; buf: Buffer }> {
  const presRelsXml = entries.get("ppt/_rels/presentation.xml.rels")?.toString("utf-8");
  if (presXml && presRelsXml) {
    const relTargets = parseRelsMap(presRelsXml, "ppt");
    const sldIdLst = presXml.match(/<p:sldIdLst\b[^>]*?(?<!\/)>([\s\S]*?)<\/p:sldIdLst>/)?.[1];
    if (sldIdLst) {
      const ordered: Array<{ index: number; path: string; buf: Buffer }> = [];
      const seenPaths = new Set<string>();
      const sldRe = /<p:sldId\b[^>]*\br:id="([^"]+)"/gi;
      let sm: RegExpExecArray | null;
      while ((sm = sldRe.exec(sldIdLst)) !== null) {
        const slidePath = relTargets.get(sm[1]);
        if (!slidePath || seenPaths.has(slidePath)) continue;
        const buf = entries.get(slidePath);
        if (!buf) continue;
        seenPaths.add(slidePath);
        ordered.push({ index: ordered.length + 1, path: slidePath, buf });
      }
      if (ordered.length > 0) {
        return ordered;
      }
    }
  }

  // Fallback: numeric sort of ppt/slides/slideN.xml
  return Array.from(entries.entries())
    .map(([entryPath, buf]) => {
      const m = entryPath.match(/^ppt\/slides\/slide(\d+)\.xml$/i);
      return m ? { num: Number.parseInt(m[1], 10), path: entryPath, buf } : null;
    })
    .filter((x): x is { num: number; path: string; buf: Buffer } => x !== null)
    .sort((a, b) => a.num - b.num)
    .map((entry, idx) => ({ index: idx + 1, path: entry.path, buf: entry.buf }));
}

function isSafeMediaZipPath(zipPath: string): boolean {
  const normalized = zipPath.replace(/\\/g, "/");
  if (!normalized.startsWith("ppt/media/")) return false;
  const rel = normalized.slice("ppt/media/".length);
  if (!rel || rel.includes("/") || rel === "." || rel === "..") return false;
  return true;
}

function sanitizeMediaFilename(rawName: string): string {
  const base = path.posix.basename(rawName.replace(/\\/g, "/"));
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "");
  return cleaned || "media.bin";
}

export function inspectPptxFile(
  pptxPath: string,
  options: InspectPptxOptions = {}
): PptxInspectReport {
  const absPptx = path.resolve(pptxPath);
  if (!fs.existsSync(absPptx)) {
    throw new Error(`PPTX file not found: ${absPptx}`);
  }
  const zipBuf = fs.readFileSync(absPptx);
  const entries = readZipEntries(zipBuf, pptxPath);
  const entriesLower = new Map<string, Buffer>();
  for (const [k, v] of entries.entries()) {
    entriesLower.set(k.toLowerCase(), v);
  }

  // 1. Slide dimensions from ppt/presentation.xml
  let slideSizeIn: { width: number; height: number } | null = null;
  let slideSizeEmu: { cx: number; cy: number } | null = null;
  let aspectRatio: string | null = null;
  const presXml = entriesLower.get("ppt/presentation.xml")?.toString("utf-8");
  if (presXml) {
    const szMatch = presXml.match(/<p:sldSz\b[^>]*cx="(\d+)"[^>]*cy="(\d+)"/);
    const szMatchRev = !szMatch
      ? presXml.match(/<p:sldSz\b[^>]*cy="(\d+)"[^>]*cx="(\d+)"/)
      : null;
    const cxStr = szMatch?.[1] ?? szMatchRev?.[2];
    const cyStr = szMatch?.[2] ?? szMatchRev?.[1];
    if (cxStr && cyStr) {
      const cx = Number.parseInt(cxStr, 10);
      const cy = Number.parseInt(cyStr, 10);
      slideSizeEmu = { cx, cy };
      const width = round2(cx / EMU_PER_INCH);
      const height = round2(cy / EMU_PER_INCH);
      slideSizeIn = { width, height };
      aspectRatio = classifyAspectRatio(width, height);
    }
  }

  // 2. Theme colors & major/minor fonts
  const colorCounts = new Map<string, number>();
  const fontCounts = new Map<string, number>();
  let themeColors: PptxThemeColors = {};
  let themeFonts: { major?: string; minor?: string } = {};

  const themeEntry = Array.from(entries.entries())
    .filter(([k]) => /^ppt\/theme\/theme\d+\.xml$/i.test(k))
    .sort(([a], [b]) => a.localeCompare(b))[0];
  if (themeEntry) {
    const themeXml = themeEntry[1].toString("utf-8");
    const parsedTheme = parseThemeXml(themeXml);
    themeColors = parsedTheme.colors;
    themeFonts = parsedTheme.fonts;
    if (themeFonts.major) fontCounts.set(themeFonts.major, (fontCounts.get(themeFonts.major) ?? 0) + 1);
    if (themeFonts.minor) fontCounts.set(themeFonts.minor, (fontCounts.get(themeFonts.minor) ?? 0) + 1);
  }

  // Parse slideMasters and slideLayouts (backgrounds, <p:clrMap>, placeholders) with case-insensitive keys
  const masterMetaByLowerPath = new Map<string, SlideContainerMetadata>();
  const layoutMetaByLowerPath = new Map<string, SlideContainerMetadata>();
  for (const [entryPath, buf] of entries.entries()) {
    const lower = entryPath.toLowerCase();
    if (/^ppt\/slideMasters\/[^/]+\.xml$/i.test(entryPath)) {
      const xml = buf.toString("utf-8");
      collectColorsFromXml(xml, colorCounts);
      collectFontsFromXml(xml, fontCounts);
      masterMetaByLowerPath.set(lower, parseContainerMetadata(xml));
    } else if (/^ppt\/slideLayouts\/[^/]+\.xml$/i.test(entryPath)) {
      const xml = buf.toString("utf-8");
      collectColorsFromXml(xml, colorCounts);
      collectFontsFromXml(xml, fontCounts);
      const layoutFile = path.posix.basename(entryPath);
      const layoutRelsXml = entriesLower
        .get(`ppt/slidelayouts/_rels/${layoutFile.toLowerCase()}.rels`)
        ?.toString("utf-8");
      const layoutRels = parseRelsMap(layoutRelsXml, "ppt/slideLayouts");
      const masterPath = Array.from(layoutRels.values()).find((t) =>
        t.toLowerCase().startsWith("ppt/slidemasters/")
      );
      layoutMetaByLowerPath.set(lower, parseContainerMetadata(xml, masterPath));
    }
  }

  const defaultMasterMeta = Array.from(masterMetaByLowerPath.values())[0];

  // 3. Embedded media extraction first so slide elements can correlate exact sanitized media_ref
  const absOutAssets = options.outAssetsDir ? path.resolve(options.outAssetsDir) : null;
  if (absOutAssets) {
    fs.mkdirSync(absOutAssets, { recursive: true });
  }
  const usedNames = new Set<string>();
  const mediaNameByLowerZipPath = new Map<string, string>();
  const media: PptxMediaEntry[] = [];

  const mediaEntries = Array.from(entries.entries())
    .filter(([entryPath]) => isSafeMediaZipPath(entryPath))
    .sort(([a], [b]) => a.localeCompare(b));

  for (const [zipPath, buf] of mediaEntries) {
    let fileName = sanitizeMediaFilename(zipPath);
    if (usedNames.has(fileName.toLowerCase())) {
      const ext = path.extname(fileName);
      const stem = fileName.slice(0, fileName.length - ext.length);
      let n = 2;
      while (usedNames.has(`${stem}_${n}${ext}`.toLowerCase())) {
        n++;
      }
      fileName = `${stem}_${n}${ext}`;
    }
    usedNames.add(fileName.toLowerCase());
    mediaNameByLowerZipPath.set(zipPath.toLowerCase(), fileName);

    const entry: PptxMediaEntry = {
      zip_path: zipPath,
      file_name: fileName,
      bytes: buf.length,
    };

    if (absOutAssets) {
      const destPath = path.resolve(absOutAssets, fileName);
      const rel = path.relative(absOutAssets, destPath);
      if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) {
        throw new Error(`Refusing to extract media entry outside target directory: "${zipPath}"`);
      }
      fs.writeFileSync(destPath, buf);
      entry.extracted_path = destPath;
    }

    media.push(entry);
  }

  // 4. Slides in real presentation order (<p:sldIdLst> + presentation.xml.rels, numeric fallback)
  const slideEntries = resolveOrderedSlideEntries(entries, presXml);

  const slides: PptxSlideSummary[] = slideEntries.map(({ index, path: slidePath, buf }) => {
    const xml = buf.toString("utf-8");
    const colors = collectColorsFromXml(xml, colorCounts);
    collectFontsFromXml(xml, fontCounts);
    const textSnippets = extractParagraphSnippets(xml);
    const shapeCount = (xml.match(/<p:sp\b/g) ?? []).length;
    const tableCount = (xml.match(/<a:tbl\b/g) ?? []).length;
    const imageCount = (xml.match(/<p:pic\b/g) ?? []).length;

    const slideFile = path.posix.basename(slidePath);
    const relsXml = entriesLower
      .get(`ppt/slides/_rels/${slideFile.toLowerCase()}.rels`)
      ?.toString("utf-8");
    const slideRels = parseRelsMap(relsXml, "ppt/slides");
    const layoutMatch = relsXml?.match(/Target="([^"]*slideLayouts\/[^"]+)"/i);
    const resolvedLayoutPath = Array.from(slideRels.values()).find((t) =>
      t.toLowerCase().startsWith("ppt/slidelayouts/")
    );
    const layoutMeta = resolvedLayoutPath
      ? layoutMetaByLowerPath.get(resolvedLayoutPath.toLowerCase())
      : undefined;
    const masterMeta =
      (layoutMeta?.masterPath
        ? masterMetaByLowerPath.get(layoutMeta.masterPath.toLowerCase())
        : undefined) ?? defaultMasterMeta;

    // Effective color map cascades: defaults -> master clrMap -> layout override -> slide override
    const colorMap: Record<string, string> = {
      ...DEFAULT_COLOR_MAP,
      ...(masterMeta?.colorMap ?? {}),
      ...(layoutMeta?.colorMap ?? {}),
      ...(parseColorMapTag(xml) ?? {}),
    };

    const backgroundHex =
      resolveBackgroundXmlHex(extractRawBackgroundXml(xml), themeColors, colorMap) ??
      resolveBackgroundXmlHex(layoutMeta?.backgroundXml, themeColors, colorMap) ??
      resolveBackgroundXmlHex(masterMeta?.backgroundXml, themeColors, colorMap);

    const slideCtx: ResolvedSlideContext = {
      colorMap,
      backgroundHex,
      layoutMeta,
      masterMeta,
    };

    const elements = extractSlideElements(
      xml,
      slideSizeEmu,
      themeColors,
      themeFonts,
      slideRels,
      mediaNameByLowerZipPath,
      slideCtx
    );

    return {
      index,
      path: slidePath,
      ...(layoutMatch?.[1] ? { layout_ref: layoutMatch[1] } : {}),
      ...(backgroundHex ? { background_hex: backgroundHex } : {}),
      ...(textSnippets[0] ? { title_guess: textSnippets[0] } : {}),
      text_snippets: textSnippets,
      shape_count: shapeCount,
      table_count: tableCount,
      image_count: imageCount,
      colors,
      elements,
    };
  });

  const topColors = Array.from(colorCounts.entries())
    .map(([hex, count]) => ({ hex, count }))
    .sort((a, b) => b.count - a.count || a.hex.localeCompare(b.hex))
    .slice(0, 20);

  const fonts = Array.from(fontCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return {
    source_path: absPptx,
    slide_size_in: slideSizeIn,
    aspect_ratio: aspectRatio,
    slide_count: slides.length,
    theme_fonts: themeFonts,
    fonts,
    theme_colors: themeColors,
    top_colors: topColors,
    slides,
    media,
  };
}
