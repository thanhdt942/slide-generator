import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DeckPlanSchema, type DeckPlan } from "./lib/schemas.js";
import {
  CliUsageError,
  ensureParentDir,
  getFlag,
  isDirectExecution,
  requireFlag,
} from "./lib/cli.js";

const USAGE =
  'npx tsx scripts/compile-html.ts --html <deck.html> --out <presentation.html> [--plan <plan.json>] [--title "<Presentation Title>"] [--no-inline-assets]';

const ASSET_MIME_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
};

const VOID_HTML_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

export interface ExtractedSlide {
  ordinal: number;
  slideIndex: number;
  outerHtml: string;
  fallbackTitle: string;
}

export interface ExtractedDeck {
  lang: string | null;
  title: string | null;
  headHtml: string;
  bodyExtras: string;
  slides: ExtractedSlide[];
}

export interface BuildPresentationHtmlInput {
  deckHtml: string;
  plan?: DeckPlan;
  title?: string;
  baseDir?: string;
  inlineLocalAssets?: boolean;
}

export interface BuildPresentationHtmlOutput {
  html: string;
  slides: number;
  title: string;
  inlinedAssets: number;
}

export interface CompileHtmlOptions {
  htmlPath: string;
  outPath: string;
  planPath?: string;
  title?: string;
  inlineLocalAssets?: boolean;
}

export interface CompileHtmlResult {
  status: "ok";
  output: string;
  slides: number;
}

interface ParsedTag {
  tagName: string;
  isClosing: boolean;
  isSelfClosing: boolean;
  attrsRaw: string;
  start: number;
  end: number;
}

interface EmbeddedSlideMeta {
  ordinal: number;
  slideIndex: number;
  title: string;
  section: string;
  role: string;
  notes: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function decodeHtmlEntities(text: string): string {
  return text.replace(
    /&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos|nbsp|mdash|ndash|hellip);/g,
    (full, entity: string) => {
      switch (entity) {
        case "amp":
          return "&";
        case "lt":
          return "<";
        case "gt":
          return ">";
        case "quot":
          return '"';
        case "apos":
          return "'";
        case "nbsp":
          return " ";
        case "mdash":
          return "\u2014";
        case "ndash":
          return "\u2013";
        case "hellip":
          return "\u2026";
        default: {
          if (entity.startsWith("#x") || entity.startsWith("#X")) {
            const code = Number.parseInt(entity.slice(2), 16);
            return Number.isFinite(code) ? String.fromCodePoint(code) : full;
          }
          if (entity.startsWith("#")) {
            const code = Number.parseInt(entity.slice(1), 10);
            return Number.isFinite(code) ? String.fromCodePoint(code) : full;
          }
          return full;
        }
      }
    }
  );
}

function serializeJsonForScript(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function findTagEnd(html: string, start: number): number {
  let quote: string | null = null;
  for (let i = start + 1; i < html.length; i++) {
    const ch = html[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ">") {
      return i + 1;
    }
  }
  return html.length;
}

function readTagAt(html: string, start: number): ParsedTag | null {
  if (html[start] !== "<") return null;
  const end = findTagEnd(html, start);
  const raw = html.slice(start, end);
  const match = raw.match(/^<\s*(\/)?\s*([a-zA-Z][a-zA-Z0-9:-]*)([\s\S]*?)(\/)?\s*>$/);
  if (!match) return null;
  const tagName = match[2].toLowerCase();
  const isClosing = Boolean(match[1]);
  const isSelfClosing = Boolean(match[4]) || VOID_HTML_TAGS.has(tagName);
  return {
    tagName,
    isClosing,
    isSelfClosing,
    attrsRaw: match[3] ?? "",
    start,
    end,
  };
}

function getAttr(attrsRaw: string, attrName: string): string | null {
  const escaped = attrName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(
    `(?:^|\\s)${escaped}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>` + "`" + `]+))`,
    "i"
  );
  const m = attrsRaw.match(re);
  if (!m) return null;
  return m[1] ?? m[2] ?? m[3] ?? "";
}

function hasClassToken(attrsRaw: string, token: string): boolean {
  const cls = getAttr(attrsRaw, "class");
  if (!cls) return false;
  return cls.split(/\s+/).includes(token);
}

function findRawTextElementClose(html: string, from: number, tagName: string): number {
  const re = new RegExp(`<\\/\\s*${tagName}\\s*>`, "ig");
  re.lastIndex = from;
  const m = re.exec(html);
  return m ? m.index + m[0].length : html.length;
}

function findMatchingCloseEnd(html: string, openTag: ParsedTag): number {
  if (openTag.isSelfClosing) return openTag.end;
  if (openTag.tagName === "style" || openTag.tagName === "script") {
    return findRawTextElementClose(html, openTag.end, openTag.tagName);
  }

  let depth = 1;
  let pos = openTag.end;
  while (pos < html.length) {
    const lt = html.indexOf("<", pos);
    if (lt === -1) return html.length;

    if (html.startsWith("<!--", lt)) {
      const commentEnd = html.indexOf("-->", lt + 4);
      pos = commentEnd === -1 ? html.length : commentEnd + 3;
      continue;
    }

    if (html[lt + 1] === "!" || html[lt + 1] === "?") {
      pos = findTagEnd(html, lt);
      continue;
    }

    const tag = readTagAt(html, lt);
    if (!tag) {
      pos = lt + 1;
      continue;
    }

    if (!tag.isClosing && (tag.tagName === "style" || tag.tagName === "script")) {
      const rawEnd = findRawTextElementClose(html, tag.end, tag.tagName);
      if (tag.tagName === openTag.tagName) {
        depth--;
        if (depth === 0) return rawEnd;
      }
      pos = rawEnd;
      continue;
    }

    if (tag.tagName === openTag.tagName) {
      if (tag.isClosing) {
        depth--;
        if (depth === 0) return tag.end;
      } else if (!tag.isSelfClosing) {
        depth++;
      }
    }

    pos = tag.end;
  }

  return html.length;
}

function findElementRange(
  html: string,
  targetTagName: string
): { openTag: ParsedTag; closeStart: number; closeEnd: number } | null {
  let pos = 0;
  while (pos < html.length) {
    const lt = html.indexOf("<", pos);
    if (lt === -1) return null;

    if (html.startsWith("<!--", lt)) {
      const commentEnd = html.indexOf("-->", lt + 4);
      pos = commentEnd === -1 ? html.length : commentEnd + 3;
      continue;
    }

    if (html[lt + 1] === "!" || html[lt + 1] === "?") {
      pos = findTagEnd(html, lt);
      continue;
    }

    const tag = readTagAt(html, lt);
    if (!tag) {
      pos = lt + 1;
      continue;
    }

    if (!tag.isClosing && tag.tagName === targetTagName) {
      const closeEnd = findMatchingCloseEnd(html, tag);
      const closeRe = new RegExp(`<\\/\\s*${targetTagName}\\s*>$`, "i");
      const slice = html.slice(tag.end, closeEnd);
      const closeMatch = slice.match(closeRe);
      const closeStart = closeMatch ? closeEnd - closeMatch[0].length : closeEnd;
      return { openTag: tag, closeStart, closeEnd };
    }

    if (!tag.isClosing && (tag.tagName === "style" || tag.tagName === "script")) {
      pos = findRawTextElementClose(html, tag.end, tag.tagName);
      continue;
    }

    pos = tag.end;
  }
  return null;
}

function stripHeadMetaAndTitle(headInner: string): { title: string | null; cleanedHead: string } {
  let extractedTitle: string | null = null;
  const parts: string[] = [];
  let pos = 0;
  let lastKeep = 0;

  while (pos < headInner.length) {
    const lt = headInner.indexOf("<", pos);
    if (lt === -1) break;

    if (headInner.startsWith("<!--", lt)) {
      const commentEnd = headInner.indexOf("-->", lt + 4);
      pos = commentEnd === -1 ? headInner.length : commentEnd + 3;
      continue;
    }

    const tag = readTagAt(headInner, lt);
    if (!tag) {
      pos = lt + 1;
      continue;
    }

    if (!tag.isClosing && tag.tagName === "style") {
      pos = findRawTextElementClose(headInner, tag.end, "style");
      continue;
    }

    if (!tag.isClosing && tag.tagName === "script") {
      pos = findRawTextElementClose(headInner, tag.end, "script");
      continue;
    }

    if (!tag.isClosing && tag.tagName === "title") {
      const closeEnd = findMatchingCloseEnd(headInner, tag);
      const rawInner = headInner
        .slice(tag.end, closeEnd)
        .replace(/<\/\s*title\s*>$/i, "")
        .trim();
      if (!extractedTitle && rawInner) {
        extractedTitle = decodeHtmlEntities(rawInner);
      }
      parts.push(headInner.slice(lastKeep, tag.start));
      lastKeep = closeEnd;
      pos = closeEnd;
      continue;
    }

    if (!tag.isClosing && tag.tagName === "meta") {
      const hasCharset = /\bcharset\s*=/i.test(tag.attrsRaw);
      const metaName = (getAttr(tag.attrsRaw, "name") ?? "").trim().toLowerCase();
      if (hasCharset || metaName === "viewport") {
        parts.push(headInner.slice(lastKeep, tag.start));
        lastKeep = tag.end;
      }
    }

    pos = tag.end;
  }

  parts.push(headInner.slice(lastKeep));
  return {
    title: extractedTitle,
    cleanedHead: parts.join("").trim(),
  };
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

function extractFallbackSlideTitle(slideHtml: string, slideNumber: number): string {
  const headingMatch = slideHtml.match(/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/i);
  if (headingMatch) {
    const plain = decodeHtmlEntities(headingMatch[1].replace(/<[^>]+>/g, " "))
      .replace(/\s+/g, " ")
      .trim();
    if (plain) return plain;
  }
  return `Slide ${slideNumber}`;
}

export function extractSlidesFromDeckHtml(deckHtml: string): ExtractedDeck {
  const htmlRange = findElementRange(deckHtml, "html");
  const lang = htmlRange ? getAttr(htmlRange.openTag.attrsRaw, "lang") : null;

  const headRange = findElementRange(deckHtml, "head");
  const rawHeadInner = headRange ? deckHtml.slice(headRange.openTag.end, headRange.closeStart) : "";
  const { title, cleanedHead } = stripHeadMetaAndTitle(rawHeadInner);

  const bodyRange = findElementRange(deckHtml, "body");
  let bodyInner: string;
  if (bodyRange) {
    bodyInner = deckHtml.slice(bodyRange.openTag.end, bodyRange.closeStart);
  } else {
    bodyInner = headRange
      ? deckHtml.slice(0, headRange.openTag.start) + deckHtml.slice(headRange.closeEnd)
      : deckHtml;
  }

  const slides: ExtractedSlide[] = [];
  const bodyExtras: string[] = [];
  const seenIndices = new Set<number>();
  let pos = 0;

  while (pos < bodyInner.length) {
    const lt = bodyInner.indexOf("<", pos);
    if (lt === -1) break;

    if (bodyInner.startsWith("<!--", lt)) {
      const commentEnd = bodyInner.indexOf("-->", lt + 4);
      pos = commentEnd === -1 ? bodyInner.length : commentEnd + 3;
      continue;
    }

    if (bodyInner[lt + 1] === "!" || bodyInner[lt + 1] === "?") {
      pos = findTagEnd(bodyInner, lt);
      continue;
    }

    const tag = readTagAt(bodyInner, lt);
    if (!tag) {
      pos = lt + 1;
      continue;
    }

    if (tag.isClosing) {
      pos = tag.end;
      continue;
    }

    if (hasClassToken(tag.attrsRaw, "slide-container")) {
      const closeEnd = findMatchingCloseEnd(bodyInner, tag);
      const outerHtml = bodyInner.slice(tag.start, closeEnd);
      const ordinal = slides.length + 1;
      const slideIndex = parseUniqueSlideIndex(
        getAttr(tag.attrsRaw, "data-slide-index"),
        ordinal,
        seenIndices
      );
      slides.push({
        ordinal,
        slideIndex,
        outerHtml,
        fallbackTitle: extractFallbackSlideTitle(outerHtml, ordinal),
      });
      pos = closeEnd;
      continue;
    }

    if (tag.tagName === "style" || tag.tagName === "svg") {
      const closeEnd = findMatchingCloseEnd(bodyInner, tag);
      bodyExtras.push(bodyInner.slice(tag.start, closeEnd));
      pos = closeEnd;
      continue;
    }

    if (tag.tagName === "script") {
      pos = findRawTextElementClose(bodyInner, tag.end, "script");
      continue;
    }

    pos = tag.end;
  }

  if (slides.length === 0) {
    throw new Error("No .slide-container elements found in input HTML.");
  }

  return {
    lang: lang?.trim() || null,
    title,
    headHtml: cleanedHead,
    bodyExtras: bodyExtras.join("\n"),
    slides,
  };
}

function tryInlineLocalUri(
  rawUri: string,
  baseDir: string | undefined,
  cache: Map<string, string | null>
): string | null {
  const trimmed = rawUri.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("data:") ||
    lower.startsWith("http://") ||
    lower.startsWith("https://") ||
    lower.startsWith("//") ||
    lower.startsWith("#") ||
    lower.startsWith("blob:") ||
    lower.startsWith("javascript:") ||
    lower.startsWith("mailto:")
  ) {
    return null;
  }

  let absPath: string | null = null;
  if (lower.startsWith("file://")) {
    try {
      absPath = fileURLToPath(trimmed.split(/[?#]/)[0]);
    } catch {
      return null;
    }
  } else if (baseDir) {
    const cleanRel = trimmed.split(/[?#]/)[0];
    let decoded = cleanRel;
    try {
      decoded = decodeURIComponent(cleanRel);
    } catch {
      decoded = cleanRel;
    }
    absPath = path.resolve(baseDir, decoded);
  } else {
    return null;
  }

  if (cache.has(absPath)) {
    return cache.get(absPath) ?? null;
  }

  const ext = path.extname(absPath).toLowerCase();
  const mime = ASSET_MIME_TYPES[ext];
  if (!mime) {
    cache.set(absPath, null);
    return null;
  }

  try {
    if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) {
      cache.set(absPath, null);
      return null;
    }
    const base64 = fs.readFileSync(absPath).toString("base64");
    const dataUri = `data:${mime};base64,${base64}`;
    cache.set(absPath, dataUri);
    return dataUri;
  } catch {
    cache.set(absPath, null);
    return null;
  }
}

function inlineCssUrls(
  cssText: string,
  baseDir: string | undefined,
  cache: Map<string, string | null>,
  counter: { count: number }
): string {
  return cssText.replace(
    /url\(\s*(?:"([^"]+)"|'([^']+)'|([^)'"\s]+))\s*\)/gi,
    (full, dq?: string, sq?: string, bare?: string) => {
      const uri = dq ?? sq ?? bare ?? "";
      const inlined = tryInlineLocalUri(uri, baseDir, cache);
      if (!inlined) return full;
      counter.count++;
      return `url("${inlined}")`;
    }
  );
}

function inlineLocalAssetsInMarkup(
  markup: string,
  baseDir: string | undefined,
  cache: Map<string, string | null>,
  counter: { count: number }
): string {
  if (!markup) return markup;

  // 1. Inline CSS url(...) inside <style>...</style> blocks
  let out = markup.replace(
    /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi,
    (_m, open: string, cssBody: string, close: string) =>
      `${open}${inlineCssUrls(cssBody, baseDir, cache, counter)}${close}`
  );

  // 2. Inline CSS url(...) inside inline style="..." or style='...' attributes
  out = out.replace(
    /(\bstyle\s*=\s*)(?:"([^"]*)"|'([^']*)')/gi,
    (full, prefix: string, dq?: string, sq?: string) => {
      if (dq !== undefined) {
        const replaced = inlineCssUrls(dq, baseDir, cache, counter);
        return replaced === dq ? full : `${prefix}"${replaced.replace(/"/g, "'")}"`;
      }
      if (sq !== undefined) {
        const replaced = inlineCssUrls(sq, baseDir, cache, counter);
        return replaced === sq ? full : `${prefix}'${replaced}'`;
      }
      return full;
    }
  );

  // 3. Inline local src/href/xlink:href on <img> and SVG <image> tags
  out = out.replace(/<(img|image)\b([^>]*?)>/gi, (full, tagName: string, attrs: string) => {
    const attrPattern =
      tagName.toLowerCase() === "img"
        ? /(\bsrc\s*=\s*)(?:"([^"]*)"|'([^']*)')/i
        : /(\b(?:xlink:)?href\s*=\s*)(?:"([^"]*)"|'([^']*)')/i;
    const replacedAttrs = attrs.replace(
      attrPattern,
      (attrMatch: string, prefix: string, dq?: string, sq?: string) => {
        const uri = dq ?? sq ?? "";
        const inlined = tryInlineLocalUri(uri, baseDir, cache);
        if (!inlined) return attrMatch;
        counter.count++;
        return dq !== undefined ? `${prefix}"${inlined}"` : `${prefix}'${inlined}'`;
      }
    );
    return replacedAttrs === attrs ? full : `<${tagName}${replacedAttrs}>`;
  });

  return out;
}

const PRESENTER_CSS = `
/* Slide Generator — Standalone Interactive Presentation Shell */
html,
body {
  width: 100%;
  height: 100%;
  margin: 0 !important;
  padding: 0 !important;
  background: #090d16 !important;
  overflow: hidden;
}

.sg-pres-app {
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
  background: radial-gradient(circle at 50% 42%, #131b2e 0%, #090d16 74%);
}

.sg-pres-app [hidden] {
  display: none !important;
}

.sg-pres-ui-font,
.sg-pres-grid-bar,
.sg-pres-notes,
.sg-pres-hud,
.sg-pres-toast,
.sg-pres-blackout,
.sg-pres-help,
.sg-pres-slot-meta {
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  box-sizing: border-box;
}

.sg-pres-workspace {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: row;
  position: relative;
  overflow: hidden;
}

/* Stage mode (default single-slide presenter view) */
body.sg-pres-mode-stage .sg-pres-grid-bar {
  display: none;
}

body.sg-pres-mode-stage .sg-pres-stage {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px 20px;
  overflow: hidden;
  position: relative;
}

body.sg-pres-fullscreen.sg-pres-mode-stage .sg-pres-stage {
  padding: 0;
}

body.sg-pres-mode-stage .sg-pres-viewport {
  width: 1280px;
  height: 720px;
  flex-shrink: 0;
  position: relative;
  transform-origin: center center;
  transform: scale(var(--sg-scale, 1));
  box-shadow: 0 26px 84px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.09);
  border-radius: 3px;
  overflow: hidden;
}

body.sg-pres-fullscreen.sg-pres-mode-stage .sg-pres-viewport {
  box-shadow: none;
  border-radius: 0;
}

body.sg-pres-mode-stage .sg-pres-slot {
  display: none;
  width: 1280px;
  height: 720px;
}

body.sg-pres-mode-stage .sg-pres-slot.sg-pres-active {
  display: block;
}

body.sg-pres-mode-stage .sg-pres-slot-frame {
  width: 1280px;
  height: 720px;
  position: relative;
  overflow: hidden;
}

body.sg-pres-mode-stage .sg-pres-slot-meta {
  display: none;
}

/* Overview Grid mode (G) */
body.sg-pres-mode-grid .sg-pres-grid-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 28px;
  background: rgba(15, 23, 42, 0.92);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  color: #f8fafc;
  flex-shrink: 0;
  z-index: 20;
}

.sg-pres-grid-bar-left {
  display: flex;
  align-items: baseline;
  gap: 12px;
  min-width: 0;
}

.sg-pres-grid-title {
  font-size: 15px;
  font-weight: 700;
  color: #f8fafc;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sg-pres-grid-count {
  font-size: 13px;
  color: #94a3b8;
  white-space: nowrap;
}

body.sg-pres-mode-grid .sg-pres-stage {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 28px 32px 104px 32px;
  display: block;
}

body.sg-pres-mode-grid .sg-pres-viewport {
  width: 100%;
  max-width: 1440px;
  height: auto;
  margin: 0 auto;
  transform: none !important;
  box-shadow: none;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 24px;
}

body.sg-pres-mode-grid .sg-pres-slot {
  display: flex;
  flex-direction: column;
  gap: 10px;
  cursor: pointer;
  padding: 8px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 2px solid rgba(255, 255, 255, 0.08);
  transition: border-color 140ms ease, background-color 140ms ease, transform 140ms ease;
  outline: none;
}

body.sg-pres-mode-grid .sg-pres-slot:hover,
body.sg-pres-mode-grid .sg-pres-slot:focus-visible {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(148, 163, 184, 0.65);
  transform: translateY(-2px);
}

body.sg-pres-mode-grid .sg-pres-slot.sg-pres-active {
  border-color: #38bdf8;
  background: rgba(56, 189, 248, 0.12);
}

body.sg-pres-mode-grid .sg-pres-slot-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 7px;
  background: #0f172a;
}

body.sg-pres-mode-grid .sg-pres-slot-frame > .slide-container {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: top left;
  transform: scale(var(--sg-thumb-scale, 0.25));
  pointer-events: none;
}

body.sg-pres-mode-grid .sg-pres-slot-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 4px 2px 4px;
  color: #cbd5e1;
  font-size: 13px;
  line-height: 1.3;
}

.sg-pres-slot-num {
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  color: #f8fafc;
  flex-shrink: 0;
}

body.sg-pres-mode-grid .sg-pres-slot.sg-pres-active .sg-pres-slot-num {
  background: #38bdf8;
  color: #090d16;
}

.sg-pres-slot-title {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Speaker Notes Drawer (N) */
.sg-pres-notes {
  width: 356px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: #0f172a;
  border-left: 1px solid rgba(255, 255, 255, 0.1);
  color: #e2e8f0;
  z-index: 30;
}

.sg-pres-notes-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 14px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.09);
}

.sg-pres-notes-head-title {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #94a3b8;
}

.sg-pres-timer {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  padding: 3px 6px 3px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.sg-pres-timer-val {
  font-variant-numeric: tabular-nums;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  font-weight: 600;
  color: #f8fafc;
  margin-right: 2px;
}

.sg-pres-notes-slide-info {
  padding: 14px 18px 12px 18px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sg-pres-notes-badges {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.sg-pres-notes-badge {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.16);
  color: #7dd3fc;
}

.sg-pres-notes-section {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  color: #cbd5e1;
}

.sg-pres-notes-title {
  font-size: 15px;
  font-weight: 700;
  line-height: 1.35;
  color: #f8fafc;
}

.sg-pres-notes-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 18px;
  font-size: 15px;
  line-height: 1.65;
  color: #e2e8f0;
  white-space: pre-wrap;
}

.sg-pres-notes-body.sg-pres-notes-empty {
  color: #64748b;
  font-style: italic;
}

.sg-pres-notes-next {
  padding: 12px 18px;
  border-top: 1px solid rgba(255, 255, 255, 0.09);
  font-size: 12px;
  line-height: 1.4;
  color: #94a3b8;
  background: rgba(2, 6, 23, 0.45);
}

@media (max-width: 960px) {
  .sg-pres-workspace {
    flex-direction: column;
  }
  .sg-pres-notes {
    width: 100%;
    height: 230px;
    border-left: none;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
  }
}

/* Floating Presenter HUD */
.sg-pres-hud {
  position: fixed;
  left: 50%;
  bottom: 14px;
  transform: translateX(-50%);
  z-index: 1000;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.88);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.45);
  color: #f8fafc;
  transition: opacity 220ms ease, transform 220ms ease, left 180ms ease;
}

@media (min-width: 961px) {
  body.sg-pres-notes-open .sg-pres-hud {
    left: calc(50% - 178px);
  }
}

.sg-pres-hud.sg-pres-hud-hidden {
  opacity: 0;
  transform: translate(-50%, 10px);
  pointer-events: none;
}

.sg-pres-btn,
.sg-pres-icon-btn,
.sg-pres-counter-btn {
  appearance: none;
  border: none;
  background: transparent;
  color: #e2e8f0;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 999px;
  transition: background-color 120ms ease, color 120ms ease;
  position: relative;
}

.sg-pres-btn {
  width: 34px;
  height: 34px;
  padding: 0;
}

.sg-pres-btn--labeled {
  width: auto;
  height: 32px;
  padding: 0 12px;
  font-size: 13px;
  font-weight: 600;
  background: rgba(255, 255, 255, 0.08);
}

.sg-pres-btn--labeled kbd {
  font-size: 11px;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.14);
  color: #f8fafc;
  font-family: ui-monospace, SFMono-Regular, monospace;
}

.sg-pres-icon-btn {
  width: 26px;
  height: 26px;
  padding: 0;
}

.sg-pres-counter-btn {
  height: 34px;
  padding: 0 12px;
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.sg-pres-btn:hover,
.sg-pres-icon-btn:hover,
.sg-pres-counter-btn:hover {
  background: rgba(255, 255, 255, 0.13);
  color: #ffffff;
}

.sg-pres-btn:focus-visible,
.sg-pres-icon-btn:focus-visible,
.sg-pres-counter-btn:focus-visible {
  outline: 2px solid #38bdf8;
  outline-offset: 2px;
}

.sg-pres-btn:disabled {
  opacity: 0.35;
  cursor: default;
  background: transparent;
}

.sg-pres-btn[aria-pressed="true"] {
  background: rgba(56, 189, 248, 0.22);
  color: #7dd3fc;
}

.sg-pres-notes-dot {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #38bdf8;
}

.sg-pres-sep {
  width: 1px;
  height: 18px;
  background: rgba(255, 255, 255, 0.14);
  margin: 0 4px;
}

.sg-pres-jump-form {
  display: inline-flex;
  align-items: center;
}

.sg-pres-jump-input {
  width: 56px;
  height: 28px;
  padding: 0 8px;
  border-radius: 999px;
  border: 1px solid #38bdf8;
  background: rgba(2, 6, 23, 0.85);
  color: #f8fafc;
  font-size: 13px;
  font-weight: 600;
  text-align: center;
  font-variant-numeric: tabular-nums;
  outline: none;
}

/* Thin bottom progress bar */
.sg-pres-progress {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3px;
  background: rgba(255, 255, 255, 0.08);
  z-index: 990;
  pointer-events: none;
}

.sg-pres-progress-bar {
  height: 100%;
  width: 0%;
  background: linear-gradient(90deg, #38bdf8, #818cf8);
  transition: width 160ms ease;
}

/* Digit-jump toast */
.sg-pres-toast {
  position: fixed;
  top: 20px;
  right: 24px;
  z-index: 1200;
  padding: 8px 14px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #f8fafc;
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.4);
}

/* Blackout overlay (B / .) */
.sg-pres-blackout {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: #000000;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 32px;
  cursor: pointer;
}

.sg-pres-blackout-hint {
  color: rgba(255, 255, 255, 0.32);
  font-size: 13px;
  letter-spacing: 0.02em;
}

/* Shortcuts help modal (?) */
.sg-pres-help {
  position: fixed;
  inset: 0;
  z-index: 1500;
  background: rgba(2, 6, 23, 0.72);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.sg-pres-help-card {
  width: 100%;
  max-width: 520px;
  border-radius: 16px;
  background: #0f172a;
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.6);
  color: #e2e8f0;
  overflow: hidden;
}

.sg-pres-help-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.sg-pres-help-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #f8fafc;
}

.sg-pres-help-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px 20px;
  padding: 18px 20px 22px 20px;
}

.sg-pres-help-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 13px;
  color: #cbd5e1;
}

.sg-pres-help-keys {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.sg-pres-help-keys kbd {
  padding: 2px 7px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.14);
  font-family: ui-monospace, SFMono-Regular, monospace;
  font-size: 11px;
  font-weight: 600;
  color: #f8fafc;
}

@media (max-width: 560px) {
  .sg-pres-help-grid {
    grid-template-columns: 1fr;
  }
}

/* Exact 16:9 Print / Save as PDF support */
@page {
  size: 1280px 720px;
  margin: 0;
}

@media print {
  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  html,
  body,
  body.sg-pres-mode-stage,
  body.sg-pres-mode-grid {
    width: 1280px !important;
    height: auto !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow: visible !important;
    background: #ffffff !important;
  }

  .sg-pres-hud,
  .sg-pres-progress,
  .sg-pres-grid-bar,
  .sg-pres-notes,
  .sg-pres-toast,
  .sg-pres-blackout,
  .sg-pres-help,
  .sg-pres-slot-meta {
    display: none !important;
  }

  .sg-pres-app,
  .sg-pres-workspace,
  .sg-pres-stage,
  .sg-pres-viewport {
    display: block !important;
    position: static !important;
    width: 1280px !important;
    max-width: none !important;
    height: auto !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow: visible !important;
    transform: none !important;
    box-shadow: none !important;
    border-radius: 0 !important;
    background: transparent !important;
  }

  .sg-pres-slot {
    display: block !important;
    width: 1280px !important;
    height: 720px !important;
    margin: 0 !important;
    padding: 0 !important;
    border: none !important;
    border-radius: 0 !important;
    background: transparent !important;
    overflow: hidden !important;
    page-break-after: always;
    break-after: page;
  }

  .sg-pres-slot:last-child {
    page-break-after: auto;
    break-after: auto;
  }

  .sg-pres-slot-frame {
    width: 1280px !important;
    height: 720px !important;
    aspect-ratio: auto !important;
    border: none !important;
    border-radius: 0 !important;
    overflow: hidden !important;
  }

  .sg-pres-slot-frame > .slide-container {
    position: relative !important;
    top: auto !important;
    left: auto !important;
    transform: none !important;
    pointer-events: auto !important;
  }
}
`;

const PRESENTER_SCRIPT = `
(function () {
  "use strict";

  var dataEl = document.getElementById("sg-pres-data");
  var deckData = { title: document.title || "Presentation", slides: [] };
  if (dataEl && dataEl.textContent) {
    try {
      deckData = JSON.parse(dataEl.textContent);
    } catch (_) {
      deckData = { title: document.title || "Presentation", slides: [] };
    }
  }

  var stage = document.querySelector("[data-sg-stage]");
  var viewport = document.querySelector("[data-sg-viewport]");
  var slots = Array.prototype.slice.call(document.querySelectorAll(".sg-pres-slot"));
  var hud = document.querySelector("[data-sg-hud]");
  var counterEl = document.querySelector("[data-sg-counter]");
  var progressEl = document.querySelector("[data-sg-progress]");
  var notesDrawer = document.querySelector("[data-sg-notes]");
  var notesIndexEl = document.querySelector("[data-sg-notes-index]");
  var notesSectionEl = document.querySelector("[data-sg-notes-section]");
  var notesTitleEl = document.querySelector("[data-sg-notes-title]");
  var notesBodyEl = document.querySelector("[data-sg-notes-body]");
  var notesNextEl = document.querySelector("[data-sg-notes-next]");
  var notesDotEl = document.querySelector("[data-sg-notes-dot]");
  var blackoutEl = document.querySelector("[data-sg-blackout]");
  var helpEl = document.querySelector("[data-sg-help]");
  var toastEl = document.querySelector("[data-sg-toast]");
  var jumpForm = document.querySelector("[data-sg-jump-form]");
  var jumpInput = document.querySelector("[data-sg-jump-input]");
  var counterBtn = document.querySelector('[data-sg-action="jump-open"]');
  var prevBtn = document.querySelector('[data-sg-action="prev"]');
  var nextBtn = document.querySelector('[data-sg-action="next"]');
  var gridBtn = document.querySelector('[data-sg-action="grid"]');
  var notesBtn = document.querySelector('[data-sg-action="notes"]');
  var fsBtn = document.querySelector('[data-sg-action="fullscreen"]');
  var timerValEl = document.querySelector("[data-sg-timer-val]");
  var timerToggleBtn = document.querySelector('[data-sg-action="timer-toggle"]');

  var total = slots.length;
  if (total === 0 || !stage || !viewport) return;

  var current = 0;
  var hudTimer = null;
  var hudHovered = false;
  var digitBuffer = "";
  var digitTimer = null;
  var timerSeconds = 0;
  var timerInterval = null;
  var touchStartX = 0;
  var touchStartY = 0;
  var touchTracking = false;

  function clampIndex(idx) {
    if (idx < 0) return 0;
    if (idx >= total) return total - 1;
    return idx;
  }

  function parseHashIndex() {
    var raw = window.location.hash || "";
    var match = raw.match(/^#(?:slide-)?(\\d+)$/i);
    if (!match) return null;
    var num = parseInt(match[1], 10);
    if (!isFinite(num) || num < 1) return null;
    return clampIndex(num - 1);
  }

  function syncHash(idx) {
    var target = "#slide-" + (idx + 1);
    if (window.location.hash === target) return;
    try {
      window.history.replaceState(null, "", target);
    } catch (_) {
      try {
        window.location.hash = target;
      } catch (_err) {
        // Ignore restricted history environments
      }
    }
  }

  function updateScale() {
    if (document.body.classList.contains("sg-pres-mode-grid")) {
      var firstFrame = viewport.querySelector(".sg-pres-slot-frame");
      if (firstFrame) {
        var thumbScale = firstFrame.clientWidth / 1280;
        if (thumbScale > 0) {
          viewport.style.setProperty("--sg-thumb-scale", String(thumbScale));
        }
      }
      return;
    }

    var cs = window.getComputedStyle(stage);
    var padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    var padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    var availW = Math.max(1, stage.clientWidth - padX);
    var availH = Math.max(1, stage.clientHeight - padY);
    var scale = Math.min(availW / 1280, availH / 720);
    viewport.style.setProperty("--sg-scale", String(scale));
  }

  function updateNotesPanel() {
    var meta = deckData.slides[current] || {
      title: "Slide " + (current + 1),
      section: "",
      notes: "",
    };
    if (notesIndexEl) {
      notesIndexEl.textContent = "Slide " + (current + 1) + " / " + total;
    }
    if (notesSectionEl) {
      if (meta.section) {
        notesSectionEl.textContent = meta.section;
        notesSectionEl.hidden = false;
      } else {
        notesSectionEl.textContent = "";
        notesSectionEl.hidden = true;
      }
    }
    if (notesTitleEl) {
      notesTitleEl.textContent = meta.title || "Slide " + (current + 1);
    }
    var hasNotes = Boolean(meta.notes && meta.notes.trim());
    if (notesDotEl) {
      notesDotEl.hidden = !hasNotes;
    }
    if (notesBodyEl) {
      notesBodyEl.textContent = hasNotes ? meta.notes : "No speaker notes for this slide.";
      notesBodyEl.classList.toggle("sg-pres-notes-empty", !hasNotes);
    }
    if (notesNextEl) {
      if (current < total - 1) {
        var nextMeta = deckData.slides[current + 1];
        notesNextEl.textContent =
          "Next (" + (current + 2) + "/" + total + "): " + (nextMeta && nextMeta.title ? nextMeta.title : "Slide " + (current + 2));
      } else {
        notesNextEl.textContent = "End of presentation";
      }
    }
  }

  function renderSlide(idx, shouldSyncHash) {
    current = clampIndex(idx);
    for (var i = 0; i < total; i++) {
      var active = i === current;
      slots[i].classList.toggle("sg-pres-active", active);
      slots[i].setAttribute("aria-current", active ? "true" : "false");
    }
    if (counterEl) {
      counterEl.textContent = current + 1 + " / " + total;
    }
    if (progressEl) {
      var pct = total > 1 ? ((current + 1) / total) * 100 : 100;
      progressEl.style.width = pct.toFixed(2) + "%";
    }
    if (prevBtn) prevBtn.disabled = current === 0;
    if (nextBtn) nextBtn.disabled = current === total - 1;
    updateNotesPanel();
    if (shouldSyncHash) {
      syncHash(current);
    }
  }

  function setGridMode(enabled) {
    document.body.classList.toggle("sg-pres-mode-grid", enabled);
    document.body.classList.toggle("sg-pres-mode-stage", !enabled);
    if (gridBtn) gridBtn.setAttribute("aria-pressed", enabled ? "true" : "false");
    if (enabled) {
      showHud(true);
      requestAnimationFrame(function () {
        updateScale();
        var activeSlot = slots[current];
        if (activeSlot && typeof activeSlot.scrollIntoView === "function") {
          activeSlot.scrollIntoView({ block: "nearest" });
        }
      });
    } else {
      requestAnimationFrame(updateScale);
      scheduleHudHide();
    }
  }

  function setNotesOpen(open) {
    if (!notesDrawer) return;
    notesDrawer.hidden = !open;
    document.body.classList.toggle("sg-pres-notes-open", open);
    if (notesBtn) notesBtn.setAttribute("aria-pressed", open ? "true" : "false");
    requestAnimationFrame(updateScale);
    if (open) {
      showHud(true);
    } else {
      scheduleHudHide();
    }
  }

  function setBlackout(open) {
    if (!blackoutEl) return;
    blackoutEl.hidden = !open;
  }

  function setHelpOpen(open) {
    if (!helpEl) return;
    helpEl.hidden = !open;
    if (open) showHud(true);
  }

  function toggleFullscreen() {
    var root = document.documentElement;
    if (!document.fullscreenElement) {
      if (root.requestFullscreen) {
        root.requestFullscreen().catch(function () {});
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
  }

  function syncFullscreenState() {
    var isFs = Boolean(document.fullscreenElement);
    document.body.classList.toggle("sg-pres-fullscreen", isFs);
    if (fsBtn) fsBtn.setAttribute("aria-pressed", isFs ? "true" : "false");
    requestAnimationFrame(updateScale);
  }

  function clearHudTimer() {
    if (hudTimer) {
      clearTimeout(hudTimer);
      hudTimer = null;
    }
  }

  function canAutoHideHud() {
    if (hudHovered) return false;
    if (document.body.classList.contains("sg-pres-mode-grid")) return false;
    if (notesDrawer && !notesDrawer.hidden) return false;
    if (helpEl && !helpEl.hidden) return false;
    if (jumpForm && !jumpForm.hidden) return false;
    return true;
  }

  function scheduleHudHide() {
    clearHudTimer();
    if (!hud || !canAutoHideHud()) return;
    hudTimer = setTimeout(function () {
      if (hud && canAutoHideHud()) {
        hud.classList.add("sg-pres-hud-hidden");
      }
    }, 2600);
  }

  function showHud(keepOpen) {
    if (!hud) return;
    hud.classList.remove("sg-pres-hud-hidden");
    clearHudTimer();
    if (!keepOpen) {
      scheduleHudHide();
    }
  }

  function openJumpInput() {
    if (!jumpForm || !jumpInput || !counterBtn) return;
    counterBtn.hidden = true;
    jumpForm.hidden = false;
    jumpInput.value = String(current + 1);
    jumpInput.focus();
    jumpInput.select();
    showHud(true);
  }

  function closeJumpInput() {
    if (!jumpForm || !counterBtn) return;
    jumpForm.hidden = true;
    counterBtn.hidden = false;
    scheduleHudHide();
  }

  function clearDigitBuffer() {
    digitBuffer = "";
    if (digitTimer) {
      clearTimeout(digitTimer);
      digitTimer = null;
    }
    if (toastEl) {
      toastEl.hidden = true;
      toastEl.textContent = "";
    }
  }

  function formatTimer(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  function updateTimerDisplay() {
    if (timerValEl) timerValEl.textContent = formatTimer(timerSeconds);
  }

  function toggleTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
      if (timerToggleBtn) timerToggleBtn.setAttribute("aria-pressed", "false");
    } else {
      timerInterval = setInterval(function () {
        timerSeconds++;
        updateTimerDisplay();
      }, 1000);
      if (timerToggleBtn) timerToggleBtn.setAttribute("aria-pressed", "true");
    }
  }

  function resetTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
      if (timerToggleBtn) timerToggleBtn.setAttribute("aria-pressed", "false");
    }
    timerSeconds = 0;
    updateTimerDisplay();
  }

  // Click bindings
  document.addEventListener("click", function (ev) {
    var target = ev.target;
    if (!(target instanceof Element)) return;

    if (blackoutEl && !blackoutEl.hidden && blackoutEl.contains(target)) {
      setBlackout(false);
      return;
    }

    if (helpEl && !helpEl.hidden && target === helpEl) {
      setHelpOpen(false);
      return;
    }

    var actionBtn = target.closest("[data-sg-action]");
    if (actionBtn) {
      var action = actionBtn.getAttribute("data-sg-action");
      if (action === "prev") renderSlide(current - 1, true);
      else if (action === "next") renderSlide(current + 1, true);
      else if (action === "grid") setGridMode(!document.body.classList.contains("sg-pres-mode-grid"));
      else if (action === "grid-close") setGridMode(false);
      else if (action === "notes") setNotesOpen(Boolean(notesDrawer && notesDrawer.hidden));
      else if (action === "notes-close") setNotesOpen(false);
      else if (action === "print") window.print();
      else if (action === "fullscreen") toggleFullscreen();
      else if (action === "help") setHelpOpen(Boolean(helpEl && helpEl.hidden));
      else if (action === "help-close") setHelpOpen(false);
      else if (action === "jump-open") openJumpInput();
      else if (action === "timer-toggle") toggleTimer();
      else if (action === "timer-reset") resetTimer();
      return;
    }

    if (document.body.classList.contains("sg-pres-mode-grid")) {
      var clickedSlot = target.closest(".sg-pres-slot");
      if (clickedSlot) {
        var ord = parseInt(clickedSlot.getAttribute("data-sg-ordinal") || "0", 10);
        renderSlide(isFinite(ord) ? ord : 0, true);
        setGridMode(false);
      }
    }
  });

  if (jumpForm && jumpInput) {
    jumpForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var val = parseInt(jumpInput.value.trim(), 10);
      if (isFinite(val) && val >= 1) {
        renderSlide(val - 1, true);
      }
      closeJumpInput();
    });
    jumpInput.addEventListener("blur", function () {
      closeJumpInput();
    });
    jumpInput.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        ev.preventDefault();
        closeJumpInput();
      }
    });
  }

  // Keyboard navigation
  document.addEventListener("keydown", function (ev) {
    var activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
    if (
      activeTag === "input" ||
      activeTag === "textarea" ||
      activeTag === "select" ||
      (document.activeElement && document.activeElement.getAttribute("contenteditable") === "true")
    ) {
      return;
    }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;

    var key = ev.key;

    if (blackoutEl && !blackoutEl.hidden) {
      if (key === "Escape" || key === "b" || key === "B" || key === ".") {
        ev.preventDefault();
        setBlackout(false);
      }
      return;
    }

    if (key === "Escape") {
      if (helpEl && !helpEl.hidden) {
        ev.preventDefault();
        setHelpOpen(false);
        return;
      }
      if (digitBuffer) {
        ev.preventDefault();
        clearDigitBuffer();
        return;
      }
      if (document.body.classList.contains("sg-pres-mode-grid")) {
        ev.preventDefault();
        setGridMode(false);
        return;
      }
      if (notesDrawer && !notesDrawer.hidden) {
        ev.preventDefault();
        setNotesOpen(false);
        return;
      }
      return;
    }

    if (helpEl && !helpEl.hidden) {
      if (key === "?") {
        ev.preventDefault();
        setHelpOpen(false);
      }
      return;
    }

    if (/^[0-9]$/.test(key)) {
      ev.preventDefault();
      digitBuffer = (digitBuffer + key).slice(0, 4);
      if (toastEl) {
        toastEl.textContent = "Go to slide: " + digitBuffer + " (Enter)";
        toastEl.hidden = false;
      }
      if (digitTimer) clearTimeout(digitTimer);
      digitTimer = setTimeout(clearDigitBuffer, 1800);
      return;
    }

    if (key === "Enter" && digitBuffer) {
      ev.preventDefault();
      var targetNum = parseInt(digitBuffer, 10);
      clearDigitBuffer();
      if (isFinite(targetNum) && targetNum >= 1) {
        renderSlide(targetNum - 1, true);
        if (document.body.classList.contains("sg-pres-mode-grid")) {
          setGridMode(false);
        }
      }
      return;
    }

    if (key === "ArrowRight" || key === "ArrowDown" || key === "PageDown" || key === " " || key === "l" || key === "L" || key === "j" || key === "J") {
      if (!document.body.classList.contains("sg-pres-mode-grid")) {
        ev.preventDefault();
        renderSlide(current + 1, true);
      }
      return;
    }

    if (key === "ArrowLeft" || key === "ArrowUp" || key === "PageUp" || key === "Backspace" || key === "h" || key === "H" || key === "k" || key === "K") {
      if (!document.body.classList.contains("sg-pres-mode-grid")) {
        ev.preventDefault();
        renderSlide(current - 1, true);
      }
      return;
    }

    if (key === "Home") {
      ev.preventDefault();
      renderSlide(0, true);
      return;
    }

    if (key === "End") {
      ev.preventDefault();
      renderSlide(total - 1, true);
      return;
    }

    if (key === "g" || key === "G") {
      ev.preventDefault();
      setGridMode(!document.body.classList.contains("sg-pres-mode-grid"));
      return;
    }

    if (key === "n" || key === "N") {
      ev.preventDefault();
      setNotesOpen(Boolean(notesDrawer && notesDrawer.hidden));
      return;
    }

    if (key === "f" || key === "F") {
      ev.preventDefault();
      toggleFullscreen();
      return;
    }

    if (key === "b" || key === "B" || key === ".") {
      ev.preventDefault();
      setBlackout(true);
      return;
    }

    if (key === "p" || key === "P") {
      ev.preventDefault();
      window.print();
      return;
    }

    if (key === "?") {
      ev.preventDefault();
      setHelpOpen(true);
    }
  });

  // Touch swipe navigation on stage
  stage.addEventListener(
    "touchstart",
    function (ev) {
      if (document.body.classList.contains("sg-pres-mode-grid") || ev.touches.length !== 1) {
        touchTracking = false;
        return;
      }
      touchTracking = true;
      touchStartX = ev.touches[0].clientX;
      touchStartY = ev.touches[0].clientY;
    },
    { passive: true }
  );

  stage.addEventListener(
    "touchend",
    function (ev) {
      if (!touchTracking || ev.changedTouches.length !== 1) return;
      touchTracking = false;
      var dx = ev.changedTouches[0].clientX - touchStartX;
      var dy = ev.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        renderSlide(dx < 0 ? current + 1 : current - 1, true);
      }
    },
    { passive: true }
  );

  // Pointer auto-hide for HUD
  document.addEventListener("mousemove", function () {
    showHud(false);
  });

  if (hud) {
    hud.addEventListener("mouseenter", function () {
      hudHovered = true;
      showHud(true);
    });
    hud.addEventListener("mouseleave", function () {
      hudHovered = false;
      scheduleHudHide();
    });
  }

  window.addEventListener("hashchange", function () {
    var fromHash = parseHashIndex();
    if (fromHash !== null && fromHash !== current) {
      renderSlide(fromHash, false);
    }
  });

  window.addEventListener("resize", updateScale);
  document.addEventListener("fullscreenchange", syncFullscreenState);

  if (typeof ResizeObserver !== "undefined") {
    var ro = new ResizeObserver(function () {
      updateScale();
    });
    ro.observe(stage);
  }

  // Initial slide & layout sync
  var startIdx = parseHashIndex();
  renderSlide(startIdx !== null ? startIdx : 0, false);
  updateScale();
  scheduleHudHide();
})();
`;

export function buildPresentationHtml(
  input: BuildPresentationHtmlInput
): BuildPresentationHtmlOutput {
  const extracted = extractSlidesFromDeckHtml(input.deckHtml);
  const inlineAssets = input.inlineLocalAssets ?? true;
  const cache = new Map<string, string | null>();
  const counter = { count: 0 };

  const headHtml = inlineAssets
    ? inlineLocalAssetsInMarkup(extracted.headHtml, input.baseDir, cache, counter)
    : extracted.headHtml;
  const bodyExtras = inlineAssets
    ? inlineLocalAssetsInMarkup(extracted.bodyExtras, input.baseDir, cache, counter)
    : extracted.bodyExtras;

  const plan = input.plan ? DeckPlanSchema.parse(input.plan) : undefined;
  const planSlidesByIndex = new Map<number, DeckPlan["slides"][number]>();
  if (plan) {
    for (const ps of plan.slides) {
      planSlidesByIndex.set(ps.index, ps);
    }
  }

  const resolvedTitle =
    input.title?.trim() || plan?.meta.title.trim() || extracted.title?.trim() || "Presentation";
  const resolvedLang = extracted.lang || plan?.meta.language || "en";

  const embeddedSlides: EmbeddedSlideMeta[] = [];
  const slotHtmlParts: string[] = [];

  for (let i = 0; i < extracted.slides.length; i++) {
    const slide = extracted.slides[i];
    const planSlide = planSlidesByIndex.get(slide.slideIndex) ?? plan?.slides[i];
    const slideTitle = planSlide?.title?.trim() || slide.fallbackTitle;
    const slideSection = planSlide?.section?.trim() || "";
    const slideRole = planSlide?.role || "";
    const slideNotes = planSlide?.speaker_notes ?? "";

    const processedSlideHtml = inlineAssets
      ? inlineLocalAssetsInMarkup(slide.outerHtml, input.baseDir, cache, counter)
      : slide.outerHtml;

    embeddedSlides.push({
      ordinal: i,
      slideIndex: slide.slideIndex,
      title: slideTitle,
      section: slideSection,
      role: slideRole,
      notes: slideNotes,
    });

    const numLabel = String(i + 1).padStart(2, "0");
    const activeClass = i === 0 ? " sg-pres-active" : "";
    slotHtmlParts.push(
      `          <div class="sg-pres-slot${activeClass}" data-sg-slot-index="${slide.slideIndex}" data-sg-ordinal="${i}" tabindex="0">\n` +
        `            <div class="sg-pres-slot-frame">\n` +
        `${processedSlideHtml}\n` +
        `            </div>\n` +
        `            <div class="sg-pres-slot-meta" aria-hidden="true">\n` +
        `              <span class="sg-pres-slot-num">${numLabel}</span>\n` +
        `              <span class="sg-pres-slot-title">${escapeHtml(slideTitle)}</span>\n` +
        `            </div>\n` +
        `          </div>`
    );
  }

  const totalSlides = embeddedSlides.length;
  const embeddedJson = serializeJsonForScript({
    title: resolvedTitle,
    slides: embeddedSlides,
  });

  const html = `<!DOCTYPE html>
<html lang="${escapeHtml(resolvedLang)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(resolvedTitle)}</title>
${headHtml ? `${headHtml}\n` : ""}  <style id="sg-presenter-style">${PRESENTER_CSS}</style>
</head>
<body class="sg-pres-mode-stage">
${bodyExtras ? `${bodyExtras}\n` : ""}  <div class="sg-pres-app" data-sg-app>
    <header class="sg-pres-grid-bar" aria-label="Slide overview header">
      <div class="sg-pres-grid-bar-left">
        <span class="sg-pres-grid-title">${escapeHtml(resolvedTitle)}</span>
        <span class="sg-pres-grid-count">${totalSlides} ${totalSlides === 1 ? "slide" : "slides"}</span>
      </div>
      <button type="button" class="sg-pres-btn sg-pres-btn--labeled" data-sg-action="grid-close" aria-label="Close slide overview">
        Close <kbd>Esc</kbd>
      </button>
    </header>

    <div class="sg-pres-workspace">
      <main class="sg-pres-stage" data-sg-stage aria-label="Slide presentation stage">
        <div class="sg-pres-viewport" data-sg-viewport>
${slotHtmlParts.join("\n")}
        </div>
      </main>

      <aside class="sg-pres-notes" data-sg-notes aria-label="Speaker notes" hidden>
        <div class="sg-pres-notes-head">
          <div class="sg-pres-notes-head-title">Speaker Notes</div>
          <div class="sg-pres-timer" aria-label="Presentation timer">
            <span class="sg-pres-timer-val" data-sg-timer-val>00:00</span>
            <button type="button" class="sg-pres-icon-btn" data-sg-action="timer-toggle" title="Start or pause timer" aria-label="Start or pause timer" aria-pressed="false">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>
            </button>
            <button type="button" class="sg-pres-icon-btn" data-sg-action="timer-reset" title="Reset timer" aria-label="Reset timer">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
            </button>
          </div>
          <button type="button" class="sg-pres-icon-btn" data-sg-action="notes-close" title="Close notes (N)" aria-label="Close speaker notes">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="sg-pres-notes-slide-info">
          <div class="sg-pres-notes-badges">
            <span class="sg-pres-notes-badge" data-sg-notes-index>Slide 1 / ${totalSlides}</span>
            <span class="sg-pres-notes-section" data-sg-notes-section hidden></span>
          </div>
          <div class="sg-pres-notes-title" data-sg-notes-title></div>
        </div>
        <div class="sg-pres-notes-body" data-sg-notes-body></div>
        <div class="sg-pres-notes-next" data-sg-notes-next></div>
      </aside>
    </div>

    <nav class="sg-pres-hud" data-sg-hud aria-label="Presentation controls">
      <button type="button" class="sg-pres-btn" data-sg-action="prev" title="Previous slide (Left Arrow)" aria-label="Previous slide">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>
      </button>
      <button type="button" class="sg-pres-counter-btn" data-sg-action="jump-open" title="Click or type slide number + Enter" aria-label="Jump to slide">
        <span data-sg-counter>1 / ${totalSlides}</span>
      </button>
      <form class="sg-pres-jump-form" data-sg-jump-form hidden>
        <input class="sg-pres-jump-input" data-sg-jump-input type="text" inputmode="numeric" pattern="[0-9]*" aria-label="Slide number" />
      </form>
      <button type="button" class="sg-pres-btn" data-sg-action="next" title="Next slide (Right Arrow or Space)" aria-label="Next slide">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
      </button>
      <span class="sg-pres-sep" aria-hidden="true"></span>
      <button type="button" class="sg-pres-btn" data-sg-action="grid" title="Slide overview grid (G)" aria-label="Toggle slide overview grid" aria-pressed="false">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
      </button>
      <button type="button" class="sg-pres-btn" data-sg-action="notes" title="Speaker notes (N)" aria-label="Toggle speaker notes" aria-pressed="false">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>
        <span class="sg-pres-notes-dot" data-sg-notes-dot hidden></span>
      </button>
      <button type="button" class="sg-pres-btn" data-sg-action="print" title="Print / Save as PDF (P)" aria-label="Print or save as PDF">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
      </button>
      <button type="button" class="sg-pres-btn" data-sg-action="fullscreen" title="Fullscreen (F)" aria-label="Toggle fullscreen" aria-pressed="false">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
      </button>
      <button type="button" class="sg-pres-btn" data-sg-action="help" title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
      </button>
    </nav>

    <div class="sg-pres-progress" aria-hidden="true">
      <div class="sg-pres-progress-bar" data-sg-progress></div>
    </div>

    <div class="sg-pres-toast" data-sg-toast hidden aria-live="polite"></div>

    <div class="sg-pres-blackout" data-sg-blackout hidden role="dialog" aria-label="Presentation paused">
      <div class="sg-pres-blackout-hint">Presentation paused — press B or Esc to resume</div>
    </div>

    <div class="sg-pres-help" data-sg-help hidden role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
      <div class="sg-pres-help-card">
        <div class="sg-pres-help-head">
          <h2 class="sg-pres-help-title">Keyboard Shortcuts</h2>
          <button type="button" class="sg-pres-icon-btn" data-sg-action="help-close" aria-label="Close shortcuts">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="sg-pres-help-grid">
          <div class="sg-pres-help-row"><span>Next slide</span><span class="sg-pres-help-keys"><kbd>&rarr;</kbd><kbd>Space</kbd></span></div>
          <div class="sg-pres-help-row"><span>Previous slide</span><span class="sg-pres-help-keys"><kbd>&larr;</kbd><kbd>PgUp</kbd></span></div>
          <div class="sg-pres-help-row"><span>First / Last</span><span class="sg-pres-help-keys"><kbd>Home</kbd><kbd>End</kbd></span></div>
          <div class="sg-pres-help-row"><span>Jump to slide</span><span class="sg-pres-help-keys"><kbd>1-9</kbd><kbd>Enter</kbd></span></div>
          <div class="sg-pres-help-row"><span>Overview grid</span><span class="sg-pres-help-keys"><kbd>G</kbd></span></div>
          <div class="sg-pres-help-row"><span>Speaker notes</span><span class="sg-pres-help-keys"><kbd>N</kbd></span></div>
          <div class="sg-pres-help-row"><span>Fullscreen</span><span class="sg-pres-help-keys"><kbd>F</kbd></span></div>
          <div class="sg-pres-help-row"><span>Blackout screen</span><span class="sg-pres-help-keys"><kbd>B</kbd><kbd>.</kbd></span></div>
          <div class="sg-pres-help-row"><span>Print / Save PDF</span><span class="sg-pres-help-keys"><kbd>P</kbd></span></div>
          <div class="sg-pres-help-row"><span>Close overlay</span><span class="sg-pres-help-keys"><kbd>Esc</kbd></span></div>
        </div>
      </div>
    </div>
  </div>
  <script id="sg-pres-data" type="application/json">${embeddedJson}</script>
  <script>${PRESENTER_SCRIPT}</script>
</body>
</html>
`;

  return {
    html,
    slides: totalSlides,
    title: resolvedTitle,
    inlinedAssets: counter.count,
  };
}

export async function compileHtml(options: CompileHtmlOptions): Promise<CompileHtmlResult> {
  const absHtmlPath = path.resolve(options.htmlPath);
  if (!fs.existsSync(absHtmlPath)) {
    throw new Error(`Input HTML file not found: ${absHtmlPath}`);
  }
  const deckHtml = fs.readFileSync(absHtmlPath, "utf-8");

  let plan: DeckPlan | undefined;
  if (options.planPath) {
    const absPlanPath = path.resolve(options.planPath);
    if (!fs.existsSync(absPlanPath)) {
      throw new Error(`Plan file not found: ${absPlanPath}`);
    }
    plan = DeckPlanSchema.parse(JSON.parse(fs.readFileSync(absPlanPath, "utf-8")));
  }

  const built = buildPresentationHtml({
    deckHtml,
    plan,
    title: options.title,
    baseDir: path.dirname(absHtmlPath),
    inlineLocalAssets: options.inlineLocalAssets ?? true,
  });

  const absOutPath = path.resolve(options.outPath);
  ensureParentDir(absOutPath);
  fs.writeFileSync(absOutPath, built.html, "utf-8");

  return {
    status: "ok",
    output: options.outPath,
    slides: built.slides,
  };
}

async function runCli(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log(`Usage: ${USAGE}`);
    return;
  }

  const htmlPath = requireFlag(args, "--html", USAGE);
  const outPath = requireFlag(args, "--out", USAGE);
  const planPath = getFlag(args, "--plan");
  const title = getFlag(args, "--title");
  const inlineLocalAssets = !args.includes("--no-inline-assets");

  const result = await compileHtml({
    htmlPath,
    outPath,
    planPath,
    title,
    inlineLocalAssets,
  });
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
