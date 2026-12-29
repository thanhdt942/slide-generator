export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface RgbFloat {
  red: number;
  green: number;
  blue: number;
}

export interface HexWithAlpha {
  hex: string;
  alpha: number;
}

const ALPHA_VISIBLE_THRESHOLD = 0.001;
const ALPHA_OPAQUE_THRESHOLD = 0.995;

function clampChannel(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function clampAlpha(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function parseAlphaToken(raw: string | undefined): number {
  if (!raw) return 1;
  const trimmed = raw.trim();
  if (trimmed.endsWith("%")) {
    const pct = Number.parseFloat(trimmed.slice(0, -1));
    return Number.isFinite(pct) ? clampAlpha(pct / 100) : 1;
  }
  const num = Number.parseFloat(trimmed);
  return Number.isFinite(num) ? clampAlpha(num) : 1;
}

function expandShortHex(hex: string): string {
  return hex
    .split("")
    .map((ch) => ch + ch)
    .join("");
}

export function parseCssColor(input: string): RgbaColor | null {
  const value = input.trim().toLowerCase();
  if (!value || value === "transparent" || value === "none") {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  if (value.startsWith("#")) {
    const raw = value.slice(1);
    if (!/^[0-9a-f]+$/i.test(raw)) return null;

    if (raw.length === 3 || raw.length === 4) {
      const expanded = expandShortHex(raw);
      const r = Number.parseInt(expanded.slice(0, 2), 16);
      const g = Number.parseInt(expanded.slice(2, 4), 16);
      const b = Number.parseInt(expanded.slice(4, 6), 16);
      const a = expanded.length === 8 ? Number.parseInt(expanded.slice(6, 8), 16) / 255 : 1;
      return { r, g, b, a };
    }

    if (raw.length === 6 || raw.length === 8) {
      const r = Number.parseInt(raw.slice(0, 2), 16);
      const g = Number.parseInt(raw.slice(2, 4), 16);
      const b = Number.parseInt(raw.slice(4, 6), 16);
      const a = raw.length === 8 ? Number.parseInt(raw.slice(6, 8), 16) / 255 : 1;
      return { r, g, b, a };
    }

    return null;
  }

  // Legacy comma syntax: rgb(r, g, b) or rgba(r, g, b, a)
  const commaMatch = value.match(
    /^rgba?\(\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)(?:\s*,\s*([+-]?\d*\.?\d+%?))?\s*\)$/
  );
  if (commaMatch) {
    return {
      r: clampChannel(Number.parseFloat(commaMatch[1])),
      g: clampChannel(Number.parseFloat(commaMatch[2])),
      b: clampChannel(Number.parseFloat(commaMatch[3])),
      a: parseAlphaToken(commaMatch[4]),
    };
  }

  // CSS Color 4 space syntax: rgb(r g b / a)
  const spaceMatch = value.match(
    /^rgba?\(\s*([+-]?\d*\.?\d+)\s+([+-]?\d*\.?\d+)\s+([+-]?\d*\.?\d+)(?:\s*\/\s*([+-]?\d*\.?\d+%?))?\s*\)$/
  );
  if (spaceMatch) {
    return {
      r: clampChannel(Number.parseFloat(spaceMatch[1])),
      g: clampChannel(Number.parseFloat(spaceMatch[2])),
      b: clampChannel(Number.parseFloat(spaceMatch[3])),
      a: parseAlphaToken(spaceMatch[4]),
    };
  }

  return null;
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clampChannel(n).toString(16).padStart(2, "0").toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function cssColorToHexWithAlpha(
  input: string,
  opacityMultiplier: number = 1
): HexWithAlpha | null {
  const parsed = parseCssColor(input);
  if (!parsed) return null;
  const effectiveAlpha = clampAlpha(parsed.a * clampAlpha(opacityMultiplier));
  if (effectiveAlpha <= ALPHA_VISIBLE_THRESHOLD) {
    return null;
  }
  const roundedAlpha =
    effectiveAlpha >= ALPHA_OPAQUE_THRESHOLD ? 1 : Math.round(effectiveAlpha * 1000) / 1000;
  return {
    hex: rgbToHex(parsed.r, parsed.g, parsed.b),
    alpha: roundedAlpha,
  };
}

export function normalizeOptionalAlpha(alpha: number | undefined): number | undefined {
  if (alpha === undefined || !Number.isFinite(alpha)) return undefined;
  const clamped = clampAlpha(alpha);
  if (clamped <= ALPHA_VISIBLE_THRESHOLD || clamped >= ALPHA_OPAQUE_THRESHOLD) {
    return undefined;
  }
  return Math.round(clamped * 1000) / 1000;
}

export function cssColorToHex(input: string): string | null {
  const parsed = parseCssColor(input);
  if (!parsed || parsed.a <= ALPHA_VISIBLE_THRESHOLD) {
    return null;
  }
  return rgbToHex(parsed.r, parsed.g, parsed.b);
}

export function cleanHex(hex: string): string {
  const normalized = hex.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(normalized)) {
    return expandShortHex(normalized).toUpperCase();
  }
  if (/^[0-9a-f]{6}$/i.test(normalized)) {
    return normalized.toUpperCase();
  }
  const fallback = cssColorToHex(hex);
  if (fallback) {
    return fallback.slice(1);
  }
  throw new Error(`Invalid hex color: "${hex}"`);
}

export function hexToRgbFloat(hex: string): RgbFloat {
  const sixChar = cleanHex(hex);
  const r = Number.parseInt(sixChar.slice(0, 2), 16) / 255;
  const g = Number.parseInt(sixChar.slice(2, 4), 16) / 255;
  const b = Number.parseInt(sixChar.slice(4, 6), 16) / 255;
  return {
    red: Number(r.toFixed(4)),
    green: Number(g.toFixed(4)),
    blue: Number(b.toFixed(4)),
  };
}

/** Linearly blend two CSS/hex colors in sRGB space (`weightA` in [0, 1] for `hexA`). */
export function mixHex(hexA: string, hexB: string, weightA: number): string {
  if (!Number.isFinite(weightA)) {
    throw new RangeError(`mixHex weight must be a finite number, got: ${String(weightA)}`);
  }
  const a = cleanHex(hexA);
  const b = cleanHex(hexB);
  const w = Math.max(0, Math.min(1, weightA));
  const inv = 1 - w;
  const r = Number.parseInt(a.slice(0, 2), 16) * w + Number.parseInt(b.slice(0, 2), 16) * inv;
  const g = Number.parseInt(a.slice(2, 4), 16) * w + Number.parseInt(b.slice(2, 4), 16) * inv;
  const bl = Number.parseInt(a.slice(4, 6), 16) * w + Number.parseInt(b.slice(4, 6), 16) * inv;
  return rgbToHex(r, g, bl);
}

function linearizeSrgbChannel(channel255: number): number {
  const s = channel255 / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** Compute WCAG 2.1 relative luminance in [0, 1] for an opaque CSS/hex color. */
export function relativeLuminance(hex: string): number {
  const six = cleanHex(hex);
  const r = linearizeSrgbChannel(Number.parseInt(six.slice(0, 2), 16));
  const g = linearizeSrgbChannel(Number.parseInt(six.slice(2, 4), 16));
  const b = linearizeSrgbChannel(Number.parseInt(six.slice(4, 6), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Compute WCAG 2.1 contrast ratio in [1, 21] between two opaque CSS/hex colors. */
export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Return whichever of `darkHex` or `lightHex` yields higher WCAG contrast on `bgHex`. */
export function pickContrastColor(bgHex: string, darkHex: string, lightHex: string): string {
  return contrastRatio(bgHex, darkHex) >= contrastRatio(bgHex, lightHex) ? darkHex : lightHex;
}
