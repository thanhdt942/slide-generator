import type { CSSProperties } from "react";
import {
  DEFAULT_PALETTE_FOR_STYLE,
  type PalettePresetId,
  type SlideModel,
  type VisualStyleId,
} from "@/lib/generation/types";

interface PaletteTokens {
  readonly ground: string;
  readonly surface: string;
  readonly surfaceTint: string;
  readonly darkGround: string;
  readonly darkSurface: string;
  readonly primary: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly accentOnLight: string;
  readonly accentOnDark: string;
  readonly ink: string;
  readonly muted: string;
  readonly darkInk: string;
  readonly darkMuted: string;
  readonly border: string;
}

export const PALETTE_TOKENS: Readonly<Record<PalettePresetId, PaletteTokens>> = {
  "strategic-indigo": {
    ground: "#F8FAFC",
    surface: "#FFFFFF",
    surfaceTint: "#EEF2FF",
    darkGround: "#0F172A",
    darkSurface: "#1E293B",
    primary: "#4F46E5",
    accent: "#10B981",
    onAccent: "#FFFFFF",
    accentOnLight: "#4F46E5",
    accentOnDark: "#A5B4FC",
    ink: "#0F172A",
    muted: "#475569",
    darkInk: "#F8FAFC",
    darkMuted: "#94A3B8",
    border: "rgba(15, 23, 42, 0.11)",
  },
  "modern-tech-blue": {
    ground: "#F8FAFC",
    surface: "#FFFFFF",
    surfaceTint: "#EFF6FF",
    darkGround: "#0F172A",
    darkSurface: "#1E293B",
    primary: "#2563EB",
    accent: "#0EA5E9",
    onAccent: "#FFFFFF",
    accentOnLight: "#2563EB",
    accentOnDark: "#7DD3FC",
    ink: "#0F172A",
    muted: "#475569",
    darkInk: "#F8FAFC",
    darkMuted: "#94A3B8",
    border: "rgba(15, 23, 42, 0.11)",
  },
  "indigo-orange": {
    ground: "#FAF9FC",
    surface: "#FFFFFF",
    surfaceTint: "#FFF3EA",
    darkGround: "#1B144B",
    darkSurface: "#28205F",
    primary: "#383070",
    accent: "#EE7621",
    onAccent: "#FFFFFF",
    accentOnLight: "#D95D08",
    accentOnDark: "#FDBA74",
    ink: "#1B144B",
    muted: "#554F73",
    darkInk: "#FAF9FC",
    darkMuted: "#C7C2E4",
    border: "#1B144B",
  },
  "midnight-signal": {
    ground: "#F4F6FA",
    surface: "#FFFFFF",
    surfaceTint: "#DFE8F6",
    darkGround: "#0E1626",
    darkSurface: "#18243A",
    primary: "#1E3A63",
    accent: "#E84B1C",
    onAccent: "#FFFFFF",
    accentOnLight: "#C83D12",
    accentOnDark: "#FF784E",
    ink: "#0E1626",
    muted: "#4A586E",
    darkInk: "#F4F6FA",
    darkMuted: "#B7C5DA",
    border: "rgba(14, 22, 38, 0.12)",
  },
  "acid-lime": {
    ground: "#F5F4EE",
    surface: "#FFFFFF",
    surfaceTint: "#ECEBE2",
    darkGround: "#1A1E19",
    darkSurface: "#262C25",
    primary: "#2D332B",
    accent: "#D8FF3E",
    onAccent: "#141714",
    accentOnLight: "#2D332B",
    accentOnDark: "#D8FF3E",
    ink: "#141714",
    muted: "#52564F",
    darkInk: "#F5F4EE",
    darkMuted: "#B7BCB4",
    border: "rgba(20, 23, 20, 0.18)",
  },
  broadside: {
    ground: "#F0ECE5",
    surface: "#FFFFFF",
    surfaceTint: "#FBE9E1",
    darkGround: "#111111",
    darkSurface: "#1E1E1C",
    primary: "#E85D26",
    accent: "#E85D26",
    onAccent: "#FFFFFF",
    accentOnLight: "#C94816",
    accentOnDark: "#FF8552",
    ink: "#111111",
    muted: "#505048",
    darkInk: "#F8F6F1",
    darkMuted: "#B8B5AC",
    border: "rgba(17, 17, 17, 0.14)",
  },
  cartesian: {
    ground: "#EDE8E0",
    surface: "#F7F4EF",
    surfaceTint: "#E4DDD3",
    darkGround: "#1A1A1A",
    darkSurface: "#262523",
    primary: "#2D2A26",
    accent: "#8A8178",
    onAccent: "#FFFFFF",
    accentOnLight: "#5A534C",
    accentOnDark: "#D6CEC4",
    ink: "#1A1A1A",
    muted: "#5A5A5A",
    darkInk: "#F7F4EF",
    darkMuted: "#B5AFA8",
    border: "rgba(26, 26, 26, 0.14)",
  },
  "swiss-modern": {
    ground: "#FFFFFF",
    surface: "#F4F4F5",
    surfaceTint: "#FEECE8",
    darkGround: "#0A0A0A",
    darkSurface: "#18181B",
    primary: "#FF3300",
    accent: "#111111",
    onAccent: "#FFFFFF",
    accentOnLight: "#D92B00",
    accentOnDark: "#FF5C33",
    ink: "#0A0A0A",
    muted: "#52525B",
    darkInk: "#FAFAFA",
    darkMuted: "#A1A1AA",
    border: "rgba(10, 10, 10, 0.14)",
  },
  "pastel-confetti": {
    ground: "#FFFAF1",
    surface: "#FFFFFF",
    surfaceTint: "#EBF5FF",
    darkGround: "#3C201F",
    darkSurface: "#4F2D2B",
    primary: "#266DA8",
    accent: "#F5C7E2",
    onAccent: "#3C201F",
    accentOnLight: "#266DA8",
    accentOnDark: "#F5C7E2",
    ink: "#3C201F",
    muted: "#6B4E4B",
    darkInk: "#FFFAF1",
    darkMuted: "#DFC8C4",
    border: "rgba(60, 32, 31, 0.16)",
  },
};

export interface SlideFrame16x9Props {
  readonly slide: SlideModel;
  readonly visualStyle: VisualStyleId;
  readonly palettePreset?: PalettePresetId;
  readonly fontFamily?: "sans" | "editorial";
  readonly size?: "thumb" | "card" | "stage";
  readonly totalSlides?: number;
  readonly decorative?: boolean;
  readonly className?: string;
}

export function SlideFrame16x9({
  slide,
  visualStyle,
  palettePreset,
  fontFamily = "sans",
  size = "stage",
  totalSlides,
  decorative = false,
  className = "",
}: SlideFrame16x9Props) {
  const tokens = PALETTE_TOKENS[palettePreset ?? DEFAULT_PALETTE_FOR_STYLE[visualStyle]];
  const isDark = Boolean(slide.dark);
  const isThumb = size === "thumb";
  const isCard = size === "card";

  const isNeoTactile = visualStyle === "neo-tactile";
  const isFieldNotes = visualStyle === "field-notes";
  const isMissionBrief = visualStyle === "mission-brief";
  const isPastelPop = visualStyle === "pastel-pop";

  const bgColor = isDark ? tokens.darkGround : tokens.ground;
  const fgColor = isDark ? tokens.darkInk : tokens.ink;
  const mutedColor = isDark ? tokens.darkMuted : tokens.muted;
  const accentColor = isDark ? tokens.accentOnDark : tokens.accentOnLight;

  const canvasStyle: CSSProperties = {
    backgroundColor: bgColor,
    color: fgColor,
    backgroundImage:
      isNeoTactile && !isDark
        ? `radial-gradient(${tokens.ink}18 1px, transparent 1px)`
        : undefined,
    backgroundSize: isNeoTactile && !isDark ? "14px 14px" : undefined,
  };

  const cardSurfaceStyle = (highlighted = false): CSSProperties => {
    if (isNeoTactile) {
      return {
        backgroundColor: isDark
          ? tokens.darkSurface
          : highlighted
            ? tokens.surfaceTint
            : tokens.surface,
        border: `1.5px solid ${isDark ? "rgba(255,255,255,0.22)" : tokens.ink}`,
        borderRadius: isThumb ? "4px" : "8px",
        boxShadow: isThumb
          ? "none"
          : `3px 3px 0 ${highlighted ? tokens.accent : tokens.ink}`,
      };
    }
    if (isFieldNotes) {
      return {
        backgroundColor: "transparent",
        borderTop: `1.5px solid ${isDark ? "rgba(255,255,255,0.2)" : tokens.ink}`,
        borderRadius: "0px",
      };
    }
    if (isMissionBrief) {
      return {
        backgroundColor: isDark
          ? tokens.darkSurface
          : highlighted
            ? tokens.darkGround
            : tokens.surfaceTint,
        color: highlighted && !isDark ? tokens.darkInk : undefined,
        borderRadius: "0px",
      };
    }
    if (isPastelPop) {
      return {
        backgroundColor: isDark
          ? tokens.darkSurface
          : highlighted
            ? `${tokens.accent}33`
            : tokens.surfaceTint,
        border: highlighted
          ? `1px solid ${tokens.ink}33`
          : "1px solid transparent",
        borderRadius: isThumb ? "6px" : "12px",
      };
    }
    return {
      backgroundColor: isDark
        ? tokens.darkSurface
        : highlighted
          ? tokens.surfaceTint
          : tokens.surface,
      border: `1px solid ${isDark ? "rgba(255,255,255,0.12)" : tokens.border}`,
      borderRadius: isThumb ? "4px" : "10px",
    };
  };

  const headingFontClass =
    fontFamily === "editorial" ? "font-serif" : "font-display";

  const padClass = isThumb
    ? "p-2"
    : isCard
      ? "p-3.5 sm:p-4"
      : "p-3 sm:p-6 md:p-7";

  const frameDimensionClass =
    size === "stage"
      ? "min-h-[244px] sm:min-h-0 sm:aspect-[16/9]"
      : "aspect-[16/9]";

  const maxBarValue = slide.bars
    ? Math.max(100, ...slide.bars.map((bar) => bar.value))
    : 100;

  const titleClass = isThumb
    ? "text-[7px] leading-[1.22] font-bold tracking-normal"
    : isCard
      ? "text-[12px] sm:text-[13px] leading-[1.2] font-bold tracking-[-0.02em]"
      : "text-[15px] sm:text-[20px] md:text-[22px] leading-[1.14] font-bold tracking-[-0.025em]";

  const coverTitleClass = isThumb
    ? "text-[7.5px] leading-[1.18] font-bold tracking-normal"
    : isCard
      ? "text-[14px] sm:text-[16px] leading-[1.14] font-extrabold tracking-[-0.025em]"
      : "text-[18px] sm:text-[25px] md:text-[28px] leading-[1.08] font-extrabold tracking-[-0.03em]";

  const eyebrowClass = isThumb
    ? "text-[5px] font-semibold uppercase tracking-[0.08em]"
    : isCard
      ? "text-[8px] font-semibold uppercase tracking-[0.1em]"
      : "text-[10px] font-semibold uppercase tracking-[0.11em]";

  const fontClass = fontFamily === "editorial" ? "font-serif" : "font-sans";

  return (
    <div
      style={canvasStyle}
      aria-hidden={decorative || isThumb || undefined}
      className={`relative flex w-full flex-col overflow-hidden select-none ${frameDimensionClass} ${fontClass} ${className}`}
    >
      {/* Mission Brief signature top rail */}
      {isMissionBrief && !isDark ? (
        <div
          className="h-1.5 w-full shrink-0"
          style={{ backgroundColor: tokens.darkGround }}
        />
      ) : null}

      <div className={`flex min-h-0 flex-1 flex-col justify-between ${padClass}`}>
        {slide.layoutType === "cover" ? (
          <div className="flex min-h-0 flex-1 flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center ${eyebrowClass} ${
                  isNeoTactile
                    ? "rounded-full px-2 py-0.5"
                    : isFieldNotes
                      ? "px-1.5 py-0.5"
                      : isPastelPop
                        ? "border-b pb-0.5"
                        : ""
                }`}
                style={
                  isNeoTactile
                    ? {
                        backgroundColor: tokens.accent,
                        color: tokens.onAccent,
                      }
                    : isFieldNotes
                      ? {
                          backgroundColor: tokens.accent,
                          color: tokens.onAccent,
                        }
                      : isPastelPop
                        ? {
                            borderColor: tokens.primary,
                            color: tokens.primary,
                          }
                        : { color: accentColor }
                }
              >
                {slide.eyebrow}
              </span>
              {!isThumb ? (
                <span
                  className="font-mono text-[9px] opacity-65"
                  style={{ color: mutedColor }}
                >
                  16:9
                </span>
              ) : null}
            </div>

            <div className="my-auto max-w-[88%] space-y-1.5 sm:space-y-2.5">
              <p className={`${headingFontClass} ${coverTitleClass}`}>{slide.title}</p>
              {slide.subtitle && !isThumb ? (
                <p
                  className={
                    isCard
                      ? "line-clamp-2 text-[9.5px] leading-[1.45]"
                      : "max-w-[90%] text-[11px] leading-[1.5] sm:text-[12.5px]"
                  }
                  style={{ color: mutedColor }}
                >
                  {slide.subtitle}
                </p>
              ) : null}
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <span
                  className="inline-block h-1.5 w-7 rounded-full"
                  style={{ backgroundColor: tokens.accent }}
                />
                <span
                  className="inline-block h-1.5 w-2 rounded-full opacity-40"
                  style={{ backgroundColor: tokens.primary }}
                />
              </div>
              {!isThumb ? (
                <span
                  className="font-mono text-[8.5px]"
                  style={{ color: mutedColor }}
                >
                  {String(slide.index).padStart(2, "0")}
                  {totalSlides ? ` / ${String(totalSlides).padStart(2, "0")}` : ""}
                </span>
              ) : null}
            </div>
          </div>
        ) : (
          <>
            {/* Content Slide Header */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center ${eyebrowClass} ${
                    isNeoTactile
                      ? "rounded-full px-2 py-0.5"
                      : isFieldNotes
                        ? "px-1.5 py-0.5"
                        : isPastelPop
                          ? "border-b pb-0.5"
                          : ""
                  }`}
                  style={
                    isNeoTactile || isFieldNotes
                      ? { backgroundColor: tokens.accent, color: tokens.onAccent }
                      : isPastelPop
                        ? { borderColor: tokens.primary, color: tokens.primary }
                        : { color: accentColor }
                  }
                >
                  {slide.eyebrow}
                </span>
                {!isThumb ? (
                  <span
                    className="font-mono text-[8.5px]"
                    style={{ color: mutedColor }}
                  >
                    {String(slide.index).padStart(2, "0")}
                    {totalSlides ? ` / ${String(totalSlides).padStart(2, "0")}` : ""}
                  </span>
                ) : null}
              </div>
              <p className={`${headingFontClass} line-clamp-2 ${titleClass}`}>
                {slide.title}
              </p>
            </div>

            {/* Slide Body by Layout Archetype */}
            <div className="my-auto py-1.5 sm:py-2">
              {(slide.layoutType === "problem-split" ||
                slide.layoutType === "takeaways") &&
              slide.columns ? (
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  {slide.columns.slice(0, 2).map((col, idx) => (
                    <div
                      key={col.heading}
                      style={cardSurfaceStyle(idx === 1)}
                      className={
                        isThumb
                          ? "p-1"
                          : isCard
                            ? "p-2 sm:p-2.5"
                            : "p-2.5 sm:p-3.5"
                      }
                    >
                      <div className="mb-1 flex items-center justify-between gap-1">
                        <span
                          className={
                            isThumb
                              ? "truncate text-[5.5px] font-bold"
                              : isCard
                                ? "truncate text-[9px] font-bold"
                                : "text-[11px] font-bold sm:text-[12px]"
                          }
                        >
                          {col.heading}
                        </span>
                        {col.tag && !isThumb ? (
                          <span
                            className="shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[7.5px] font-medium"
                            style={{
                              backgroundColor:
                                idx === 1
                                  ? tokens.accent
                                  : isDark
                                    ? "rgba(255,255,255,0.12)"
                                    : `${tokens.primary}18`,
                              color:
                                idx === 1
                                  ? tokens.onAccent
                                  : isDark
                                    ? tokens.darkInk
                                    : tokens.primary,
                            }}
                          >
                            {col.tag}
                          </span>
                        ) : null}
                      </div>
                      {!isThumb ? (
                        <ul className="space-y-1">
                          {col.points.slice(0, isCard ? 2 : 3).map((pt) => (
                            <li
                              key={pt}
                              className={
                                isCard
                                  ? "flex items-start gap-1.5 text-[8px] leading-[1.35]"
                                  : "flex items-start gap-1.5 text-[10px] leading-[1.4] sm:text-[11px]"
                              }
                              style={{
                                color:
                                  isMissionBrief && idx === 1 && !isDark
                                    ? tokens.darkMuted
                                    : mutedColor,
                              }}
                            >
                              <span
                                className="mt-1.5 inline-block h-1 w-1 shrink-0 rounded-full"
                                style={{ backgroundColor: accentColor }}
                              />
                              <span className="line-clamp-2">{pt}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}

              {slide.layoutType === "metrics-chart" ? (
                <div className="grid grid-cols-12 items-end gap-2 sm:gap-3">
                  {slide.kpis ? (
                    <div className="col-span-5 flex flex-col gap-1.5">
                      {slide.kpis.slice(0, isCard ? 2 : 3).map((kpi, idx) => (
                        <div
                          key={kpi.label}
                          style={cardSurfaceStyle(idx === 0)}
                          className={
                            isThumb
                              ? "px-1 py-0.5"
                              : isCard
                                ? "px-2 py-1.5"
                                : "px-2.5 py-1.5 sm:px-3 sm:py-2"
                          }
                        >
                          <div className="flex items-baseline justify-between gap-1">
                            <span
                              className={
                                isThumb
                                  ? "font-mono text-[6px] font-bold"
                                  : isCard
                                    ? "font-mono text-[11px] font-bold"
                                    : "font-mono text-[13px] font-bold sm:text-[16px]"
                              }
                              style={{
                                color:
                                  isMissionBrief && idx === 0 && !isDark
                                    ? tokens.accentOnDark
                                    : idx === 0
                                      ? accentColor
                                      : fgColor,
                              }}
                            >
                              {kpi.value}
                            </span>
                            {kpi.delta && !isThumb ? (
                              <span
                                className="font-mono text-[7.5px] opacity-80"
                                style={{
                                  color:
                                    isMissionBrief && idx === 0 && !isDark
                                      ? tokens.darkMuted
                                      : mutedColor,
                                }}
                              >
                                {kpi.delta}
                              </span>
                            ) : null}
                          </div>
                          {!isThumb ? (
                            <p
                              className="truncate text-[8px] font-medium sm:text-[9px]"
                              style={{
                                color:
                                  isMissionBrief && idx === 0 && !isDark
                                    ? tokens.darkInk
                                    : mutedColor,
                              }}
                            >
                              {kpi.label}
                            </p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {slide.bars ? (
                    <div
                      style={cardSurfaceStyle(false)}
                      className={`${
                        slide.kpis ? "col-span-7" : "col-span-12"
                      } flex flex-col justify-end ${
                        isThumb ? "h-10 p-1" : isCard ? "h-24 p-2.5" : "h-24 p-2.5 sm:h-40 sm:p-4"
                      }`}
                    >
                      <div className="flex h-full items-end gap-2 sm:gap-3">
                        {slide.bars.map((bar) => {
                          const clamped = Math.max(
                            12,
                            Math.min(100, Math.round((bar.value / maxBarValue) * 100))
                          );
                          return (
                            <div
                              key={bar.label}
                              className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                            >
                              {!isThumb ? (
                                <span
                                  className="font-mono text-[8px] font-semibold"
                                  style={{
                                    color: bar.highlight ? accentColor : mutedColor,
                                  }}
                                >
                                  {bar.value}
                                  {bar.unit === "%" ? "%" : ""}
                                </span>
                              ) : null}
                              <div className="flex w-full flex-1 items-end">
                                <div
                                  className="w-full transition-all duration-300"
                                  style={{
                                    height: `${clamped}%`,
                                    backgroundColor: bar.highlight
                                      ? tokens.accent
                                      : tokens.primary,
                                    opacity: bar.highlight ? 1 : 0.72,
                                    borderRadius:
                                      isMissionBrief || isFieldNotes
                                        ? "0px"
                                        : "4px 4px 0 0",
                                  }}
                                />
                              </div>
                              {!isThumb ? (
                                <span
                                  className="truncate text-[8px] font-medium"
                                  style={{ color: mutedColor }}
                                >
                                  {bar.label}
                                </span>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {(slide.layoutType === "architecture-flow" ||
                slide.layoutType === "timeline") &&
              slide.steps ? (
                <div
                  className={`grid gap-1.5 sm:gap-2.5 ${
                    slide.steps.length === 3 ? "grid-cols-3" : "grid-cols-4"
                  }`}
                >
                  {slide.steps.map((step, idx) => (
                    <div
                      key={`${step.code}-${step.title}`}
                      style={cardSurfaceStyle(idx === slide.steps!.length - 1)}
                      className={
                        isThumb
                          ? "p-1"
                          : isCard
                            ? "p-2"
                            : "p-2.5 sm:p-3"
                      }
                    >
                      <span
                        className={`inline-block font-mono font-bold ${
                          isThumb ? "text-[5px]" : "text-[8.5px] sm:text-[9.5px]"
                        }`}
                        style={{
                          color:
                            isMissionBrief &&
                            idx === slide.steps!.length - 1 &&
                            !isDark
                              ? tokens.accentOnDark
                              : accentColor,
                        }}
                      >
                        {step.code}
                      </span>
                      <p
                        className={
                          isThumb
                            ? "truncate text-[5.5px] font-bold"
                            : isCard
                              ? "mt-0.5 truncate text-[8.5px] font-bold"
                              : "mt-1 text-[10.5px] font-bold sm:text-[11.5px]"
                        }
                      >
                        {step.title}
                      </p>
                      {!isThumb ? (
                        <p
                          className={
                            isCard
                              ? "mt-0.5 line-clamp-2 text-[7.5px] leading-[1.35]"
                              : "mt-1 line-clamp-3 text-[9px] leading-[1.4] sm:text-[10px]"
                          }
                          style={{
                            color:
                              isMissionBrief &&
                              idx === slide.steps!.length - 1 &&
                              !isDark
                                ? tokens.darkMuted
                                : mutedColor,
                          }}
                        >
                          {step.detail}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}

              {slide.layoutType === "comparison-table" && slide.table ? (
                <div
                  style={cardSurfaceStyle(false)}
                  className="overflow-hidden"
                >
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr
                        style={{
                          backgroundColor: isDark
                            ? "rgba(255,255,255,0.08)"
                            : `${tokens.primary}14`,
                        }}
                      >
                        {slide.table.headers.map((header) => (
                          <th
                            key={header}
                            className={
                              isThumb
                                ? "px-1 py-0.5 text-[4.5px] font-bold"
                                : isCard
                                  ? "px-2 py-1 text-[7.5px] font-semibold"
                                  : "px-2.5 py-1.5 text-[9.5px] font-semibold sm:px-3 sm:text-[10.5px]"
                            }
                            style={{ color: fgColor }}
                          >
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {slide.table.rows.slice(0, isCard ? 3 : 4).map((row, rIdx) => (
                        <tr
                          key={row.join("-")}
                          style={{
                            borderTop: `1px solid ${
                              isDark ? "rgba(255,255,255,0.08)" : tokens.border
                            }`,
                            backgroundColor:
                              rIdx % 2 === 1 && !isDark
                                ? `${tokens.primary}06`
                                : "transparent",
                          }}
                        >
                          {row.map((cell, cIdx) => (
                            <td
                              key={`${rIdx}-${cIdx}-${cell}`}
                              className={
                                isThumb
                                  ? "px-1 py-0.5 text-[4.5px]"
                                  : isCard
                                    ? "px-2 py-1 text-[7.5px]"
                                    : "px-2.5 py-1.5 text-[9.5px] sm:px-3 sm:text-[10.5px]"
                              }
                              style={{
                                color: cIdx === 0 ? fgColor : mutedColor,
                                fontWeight: cIdx === 0 ? 600 : 400,
                              }}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </div>

            {/* Bottom Takeaway Strip / Footer */}
            {slide.takeaway && !isThumb ? (
              <div
                className={`flex items-center gap-2 ${
                  isCard ? "px-2 py-1 text-[7.5px]" : "px-3 py-1.5 text-[9.5px] sm:text-[10.5px]"
                }`}
                style={
                  isNeoTactile
                    ? {
                        backgroundColor: tokens.surfaceTint,
                        border: `1px solid ${tokens.ink}`,
                        borderRadius: "6px",
                        color: tokens.ink,
                      }
                    : {
                        borderTop: `1px solid ${
                          isDark ? "rgba(255,255,255,0.12)" : tokens.border
                        }`,
                        paddingLeft: 0,
                        paddingRight: 0,
                        paddingBottom: 0,
                        color: mutedColor,
                      }
                }
              >
                <span
                  className="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
                <span className="truncate font-medium">{slide.takeaway}</span>
              </div>
            ) : (
              <div className="h-1" />
            )}
          </>
        )}
      </div>
    </div>
  );
}
