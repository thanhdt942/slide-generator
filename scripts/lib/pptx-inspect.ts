import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

export interface PptxThemeColors {
  [slot: string]: string;
}

export interface PptxSlideSummary {
  index: number;
  path: string;
  layout_ref?: string;
  title_guess?: string;
  text_snippets: string[];
  shape_count: number;
  table_count: number;
  image_count: number;
  colors: string[];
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
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error(`File "${label}" is not a valid ZIP/PPTX archive (EOCD signature missing)`);
  }

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  let cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);

  for (let i = 0; i < totalEntries; i++) {
    if (cdOffset + 46 > zipBuffer.length || zipBuffer.readUInt32LE(cdOffset) !== 0x02014b50) {
      throw new Error(`File "${label}" has a corrupt ZIP central directory`);
    }
    const method = zipBuffer.readUInt16LE(cdOffset + 10);
    const compressedSize = zipBuffer.readUInt32LE(cdOffset + 20);
    const nameLen = zipBuffer.readUInt16LE(cdOffset + 28);
    const extraLen = zipBuffer.readUInt16LE(cdOffset + 30);
    const commentLen = zipBuffer.readUInt16LE(cdOffset + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(cdOffset + 42);
    const name = zipBuffer.subarray(cdOffset + 46, cdOffset + 46 + nameLen).toString("utf-8");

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

    const rawData = zipBuffer.subarray(dataStart, dataEnd);
    let content: Buffer;
    if (method === 0) {
      content = rawData;
    } else if (method === 8) {
      content = zlib.inflateRawSync(rawData);
    } else {
      throw new Error(`Unsupported ZIP compression method ${method} for entry "${name}"`);
    }
    entries.set(name, content);

    cdOffset += 46 + nameLen + extraLen + commentLen;
  }

  return entries;
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_m, dec: string) =>
      String.fromCodePoint(Number.parseInt(dec, 10))
    );
}

function classifyAspectRatio(widthIn: number, heightIn: number): string {
  if (heightIn <= 0) return "unknown";
  const ratio = widthIn / heightIn;
  if (Math.abs(ratio - 16 / 9) < 0.05) return "16:9";
  if (Math.abs(ratio - 16 / 10) < 0.05) return "16:10";
  if (Math.abs(ratio - 4 / 3) < 0.05) return "4:3";
  return `${widthIn.toFixed(2)}:${heightIn.toFixed(2)}`;
}

function parseThemeXml(xml: string): {
  colors: PptxThemeColors;
  fonts: { major?: string; minor?: string };
} {
  const colors: PptxThemeColors = {};
  const schemeMatch = xml.match(/<a:clrScheme\b[^>]*>([\s\S]*?)<\/a:clrScheme>/);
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

  const majorMatch = xml.match(/<a:majorFont>[\s\S]*?<a:latin\b[^>]*typeface="([^"]+)"/);
  const minorMatch = xml.match(/<a:minorFont>[\s\S]*?<a:latin\b[^>]*typeface="([^"]+)"/);
  const fonts: { major?: string; minor?: string } = {};
  if (majorMatch?.[1]) fonts.major = decodeXmlEntities(majorMatch[1]);
  if (minorMatch?.[1]) fonts.minor = decodeXmlEntities(minorMatch[1]);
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
  const pRegex = /<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g;
  let pm: RegExpExecArray | null;
  while ((pm = pRegex.exec(xml)) !== null) {
    const runs: string[] = [];
    const tRegex = /<a:t\b[^>]*>([\s\S]*?)<\/a:t>/g;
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

  // 1. Slide dimensions from ppt/presentation.xml
  let slideSizeIn: { width: number; height: number } | null = null;
  let aspectRatio: string | null = null;
  const presXml = entries.get("ppt/presentation.xml")?.toString("utf-8");
  if (presXml) {
    const szMatch = presXml.match(/<p:sldSz\b[^>]*cx="(\d+)"[^>]*cy="(\d+)"/);
    const szMatchRev = !szMatch
      ? presXml.match(/<p:sldSz\b[^>]*cy="(\d+)"[^>]*cx="(\d+)"/)
      : null;
    const cxStr = szMatch?.[1] ?? szMatchRev?.[2];
    const cyStr = szMatch?.[2] ?? szMatchRev?.[1];
    if (cxStr && cyStr) {
      const width = Math.round((Number.parseInt(cxStr, 10) / EMU_PER_INCH) * 100) / 100;
      const height = Math.round((Number.parseInt(cyStr, 10) / EMU_PER_INCH) * 100) / 100;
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

  // Also scan slide masters and layouts for colors/fonts
  for (const [entryPath, buf] of entries.entries()) {
    if (/^ppt\/(?:slideMasters|slideLayouts)\/[^/]+\.xml$/i.test(entryPath)) {
      const xml = buf.toString("utf-8");
      collectColorsFromXml(xml, colorCounts);
      collectFontsFromXml(xml, fontCounts);
    }
  }

  // 3. Slides in numeric order
  const slideEntries = Array.from(entries.entries())
    .map(([entryPath, buf]) => {
      const m = entryPath.match(/^ppt\/slides\/slide(\d+)\.xml$/i);
      return m ? { index: Number.parseInt(m[1], 10), path: entryPath, buf } : null;
    })
    .filter((x): x is { index: number; path: string; buf: Buffer } => x !== null)
    .sort((a, b) => a.index - b.index);

  const slides: PptxSlideSummary[] = slideEntries.map(({ index, path: slidePath, buf }) => {
    const xml = buf.toString("utf-8");
    const colors = collectColorsFromXml(xml, colorCounts);
    collectFontsFromXml(xml, fontCounts);
    const textSnippets = extractParagraphSnippets(xml);
    const shapeCount = (xml.match(/<p:sp\b/g) ?? []).length;
    const tableCount = (xml.match(/<a:tbl\b/g) ?? []).length;
    const imageCount = (xml.match(/<p:pic\b/g) ?? []).length;

    const relsPath = `ppt/slides/_rels/slide${index}.xml.rels`;
    const relsXml = entries.get(relsPath)?.toString("utf-8");
    const layoutMatch = relsXml?.match(/Target="([^"]*slideLayouts\/[^"]+)"/i);

    return {
      index,
      path: slidePath,
      ...(layoutMatch?.[1] ? { layout_ref: layoutMatch[1] } : {}),
      ...(textSnippets[0] ? { title_guess: textSnippets[0] } : {}),
      text_snippets: textSnippets,
      shape_count: shapeCount,
      table_count: tableCount,
      image_count: imageCount,
      colors,
    };
  });

  // 4. Embedded media extraction with strict ZIP-slip protection
  const absOutAssets = options.outAssetsDir ? path.resolve(options.outAssetsDir) : null;
  if (absOutAssets) {
    fs.mkdirSync(absOutAssets, { recursive: true });
  }
  const usedNames = new Set<string>();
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
