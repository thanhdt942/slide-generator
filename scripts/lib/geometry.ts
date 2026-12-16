export type HorizontalAlign = "LEFT" | "CENTER" | "RIGHT" | "JUSTIFY";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const ROTATION_EPSILON_DEG = 0.05;
const TEXT_WIDTH_BUFFER_RATIO = 1.04;

/** Normalize any finite clockwise angle in degrees into (-180, 180]. */
export function normalizeRotationDeg(deg: number): number {
  if (!Number.isFinite(deg)) {
    throw new RangeError(`Rotation angle must be finite, got: ${String(deg)}`);
  }
  const shifted = ((((deg + 180) % 360) + 360) % 360) - 180;
  if (shifted === -180) return 180;
  return shifted === 0 ? 0 : shifted;
}

/**
 * Expand a text box width by +4% to prevent premature wrapping in PowerPoint and Google Slides.
 * Keeps horizontal alignment anchored when flat, and pins the rotated anchor corner/center when rotated.
 */
export function computeBufferedTextRect(
  x: number,
  y: number,
  w: number,
  h: number,
  align: HorizontalAlign,
  rotationDeg: number = 0
): Rect {
  const bufferedW = w * TEXT_WIDTH_BUFFER_RATIO;
  const halfExtra = w * ((TEXT_WIDTH_BUFFER_RATIO - 1) / 2);
  const rot = normalizeRotationDeg(rotationDeg);

  if (Math.abs(rot) <= ROTATION_EPSILON_DEG) {
    const adjustedX =
      align === "CENTER"
        ? Math.max(0, x - halfExtra)
        : align === "RIGHT"
          ? Math.max(0, x - halfExtra * 2)
          : x;
    return { x: adjustedX, y, w: bufferedW, h };
  }

  const centerShiftLocal = align === "CENTER" ? 0 : align === "RIGHT" ? -halfExtra : halfExtra;
  const rad = (rot * Math.PI) / 180;
  const cx = x + w / 2 + centerShiftLocal * Math.cos(rad);
  const cy = y + h / 2 + centerShiftLocal * Math.sin(rad);
  return {
    x: cx - bufferedW / 2,
    y: cy - h / 2,
    w: bufferedW,
    h,
  };
}
