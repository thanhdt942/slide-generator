import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cleanHex, contrastRatio, mixHex, pickContrastColor } from "./colors.js";
import {
  DeckPlanSchema,
  PaletteSchema,
  TemplateManifestSchema,
  type CanvasPattern,
  type DeckChromeOverride,
  type DeckPlan,
  type Palette,
  type PaletteOverride,
  type TemplateManifest,
} from "./schemas.js";

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_TEMPLATES_DIR = path.resolve(MODULE_DIR, "..", "..", "templates");

export interface ResolvedPalette {
  ground: string;
  surface: string;
  dark_ground: string;
  primary: string;
  accent: string;
  on_accent: string;
  accent_on_dark: string;
  accent_on_light: string;
  text_primary: string;
  text_muted: string;
  ink: string;
  dark_surface: string;
  dark_text: string;
  dark_muted: string;
  tint_primary: string;
  tint_accent: string;
  tint_accent_strong: string;
  grid_dot: string;
  border_subtle: string;
  semantic_ok: string;
  semantic_ok_bg: string;
  semantic_warn: string;
  semantic_warn_bg: string;
  semantic_danger: string;
  semantic_danger_bg: string;
}

export interface LoadedTemplate {
  manifest: TemplateManifest;
  dir: string;
  cssPath: string;
  guidePath: string;
  css: string;
}

export interface TemplateSummary {
  id: string;
  name: string;
  description: string;
  default_palette_id: string;
  palettes: Array<{ id: string; name: string }>;
  default_fonts: TemplateManifest["default_fonts"];
  card_style: TemplateManifest["grammar"]["card_style"];
  canvas_pattern: CanvasPattern;
  header_style: TemplateManifest["chrome"]["header_style"];
  footer_style: TemplateManifest["chrome"]["footer_style"];
  title_style: TemplateManifest["chrome"]["title_style"];
  dark_roles: TemplateManifest["chrome"]["dark_roles"];
  layout_count: number;
  component_count: number;
}

export interface PlanValidationIssue {
  severity: "error" | "warning";
  slide_index?: number;
  code: string;
  message: string;
}

export interface PlanValidationResult {
  valid: boolean;
  template_id: string;
  errors: PlanValidationIssue[];
  warnings: PlanValidationIssue[];
}

function normalizeHex(value: string): string {
  return `#${cleanHex(value)}`;
}

/**
 * Fill all 25 semantic palette tokens from any 7-role (or partial extended) palette.
 * Omitted extended roles are derived deterministically via sRGB mixing so any 7-role
 * palette can drive any template cleanly.
 */
export function resolvePalette(input: Palette): ResolvedPalette {
  const ground = normalizeHex(input.ground);
  const surface = normalizeHex(input.surface);
  const dark_ground = normalizeHex(input.dark_ground);
  const primary = normalizeHex(input.primary);
  const accent = normalizeHex(input.accent);
  const text_primary = normalizeHex(input.text_primary);
  const text_muted = normalizeHex(input.text_muted);

  const ink = input.ink ? normalizeHex(input.ink) : dark_ground;
  const dark_surface = input.dark_surface
    ? normalizeHex(input.dark_surface)
    : mixHex(dark_ground, "#FFFFFF", 0.84);
  const dark_text = input.dark_text ? normalizeHex(input.dark_text) : "#F8FAFC";
  const on_accent = pickContrastColor(accent, ink, dark_text);
  const accent_on_dark =
    contrastRatio(accent, dark_ground) >= 4.5
      ? accent
      : contrastRatio(primary, dark_ground) >= 4.5
        ? primary
        : dark_text;
  const visibleOnGround = (hex: string) => contrastRatio(hex, ground) >= 2.0;
  const distinctFromInk = (hex: string) => contrastRatio(hex, ink) >= 1.5;
  const accent_on_light =
    visibleOnGround(accent) && distinctFromInk(accent)
      ? accent
      : visibleOnGround(primary) && distinctFromInk(primary)
        ? primary
        : visibleOnGround(accent)
          ? accent
          : visibleOnGround(primary)
            ? primary
            : ink;
  const dark_muted = input.dark_muted
    ? normalizeHex(input.dark_muted)
    : mixHex(dark_ground, "#FFFFFF", 0.28);
  const tint_primary = input.tint_primary
    ? normalizeHex(input.tint_primary)
    : mixHex(primary, surface, 0.1);
  const tint_accent = input.tint_accent
    ? normalizeHex(input.tint_accent)
    : mixHex(accent, surface, 0.14);
  const tint_accent_strong = input.tint_accent_strong
    ? normalizeHex(input.tint_accent_strong)
    : mixHex(accent, surface, 0.34);
  const grid_dot = input.grid_dot
    ? normalizeHex(input.grid_dot)
    : mixHex(ink, ground, 0.16);
  const border_subtle = input.border_subtle
    ? normalizeHex(input.border_subtle)
    : mixHex(ink, ground, 0.12);
  const semantic_ok = input.semantic_ok ? normalizeHex(input.semantic_ok) : "#2E9E44";
  const semantic_ok_bg = input.semantic_ok_bg ? normalizeHex(input.semantic_ok_bg) : "#DCF2DF";
  const semantic_warn = input.semantic_warn ? normalizeHex(input.semantic_warn) : accent;
  const semantic_warn_bg = input.semantic_warn_bg ? normalizeHex(input.semantic_warn_bg) : tint_accent;
  const semantic_danger = input.semantic_danger ? normalizeHex(input.semantic_danger) : "#D63324";
  const semantic_danger_bg = input.semantic_danger_bg
    ? normalizeHex(input.semantic_danger_bg)
    : "#FDE2DF";

  return {
    ground,
    surface,
    dark_ground,
    primary,
    accent,
    on_accent,
    accent_on_dark,
    accent_on_light,
    text_primary,
    text_muted,
    ink,
    dark_surface,
    dark_text,
    dark_muted,
    tint_primary,
    tint_accent,
    tint_accent_strong,
    grid_dot,
    border_subtle,
    semantic_ok,
    semantic_ok_bg,
    semantic_warn,
    semantic_warn_bg,
    semantic_danger,
    semantic_danger_bg,
  };
}

const CORE_PALETTE_KEYS = [
  "ground",
  "surface",
  "dark_ground",
  "primary",
  "accent",
  "text_primary",
  "text_muted",
] as const;

const DEPENDENT_EXTENDED_KEYS: Readonly<Record<string, ReadonlyArray<keyof Palette>>> = {
  dark_ground: ["ink", "dark_surface", "dark_muted", "grid_dot", "border_subtle"],
  ink: ["grid_dot", "border_subtle"],
  ground: ["grid_dot", "border_subtle"],
  primary: ["tint_primary"],
  accent: ["tint_accent", "tint_accent_strong", "semantic_warn", "semantic_warn_bg"],
  surface: ["tint_primary", "tint_accent", "tint_accent_strong", "semantic_warn_bg"],
};

function mergePaletteWithPreset(preset: Palette, override: PaletteOverride): Palette {
  const base: Partial<Palette> = { ...preset };
  for (const [key, deps] of Object.entries(DEPENDENT_EXTENDED_KEYS)) {
    const typedKey = key as keyof Palette;
    const nextVal = override[typedKey];
    if (nextVal === undefined) continue;
    const prevVal = preset[typedKey];
    const changed =
      prevVal === undefined || normalizeHex(nextVal) !== normalizeHex(prevVal);
    if (!changed) continue;
    for (const dep of deps) {
      if (override[dep] === undefined) {
        delete base[dep];
      }
    }
  }
  return PaletteSchema.parse(mergeDefined(base, override));
}

function validatePaletteColors(palette: Partial<Palette>, label: string): void {
  for (const [key, value] of Object.entries(palette)) {
    if (value === undefined) continue;
    try {
      cleanHex(value);
    } catch {
      throw new Error(`Invalid color for ${label}.${key}: "${value}"`);
    }
  }
}

function sanitizeCssComment(value: string): string {
  return value.replace(/\*\//g, "* /");
}
function mergeDefined<T extends Record<string, unknown>>(base: T, override: Partial<T>): T {
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (value !== undefined) {
      out[key] = value;
    }
  }
  return out as T;
}

function assertSafeTemplateId(templateId: string): void {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(templateId)) {
    throw new Error(`Invalid template id "${templateId}". Expected lowercase kebab-case.`);
  }
}

export function loadTemplate(
  templateId: string,
  templatesDir: string = DEFAULT_TEMPLATES_DIR
): LoadedTemplate {
  assertSafeTemplateId(templateId);
  const absRoot = path.resolve(templatesDir);
  const dir = path.join(absRoot, templateId);
  const manifestPath = path.join(dir, "template.json");
  const cssPath = path.join(dir, "style.css");
  const guidePath = path.join(dir, "GUIDE.md");

  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Template "${templateId}" not found at ${manifestPath}`);
  }
  if (!fs.existsSync(cssPath)) {
    throw new Error(`Template "${templateId}" is missing required stylesheet ${cssPath}`);
  }
  if (!fs.existsSync(guidePath)) {
    throw new Error(`Template "${templateId}" is missing required guide ${guidePath}`);
  }

  const rawManifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
  const manifest = TemplateManifestSchema.parse(rawManifest);

  if (manifest.id !== templateId) {
    throw new Error(
      `Template directory "${templateId}" does not match manifest id "${manifest.id}"`
    );
  }
  const paletteIds = new Set<string>();
  for (const preset of manifest.palettes) {
    if (paletteIds.has(preset.id)) {
      throw new Error(`Template "${templateId}" has duplicate palette id "${preset.id}"`);
    }
    paletteIds.add(preset.id);
    validatePaletteColors(preset.palette, `template "${templateId}" palette "${preset.id}"`);
  }
  if (!paletteIds.has(manifest.default_palette_id)) {
    throw new Error(
      `Template "${templateId}" default_palette_id "${manifest.default_palette_id}" not found in palettes`
    );
  }

  const componentIds = new Set<string>();
  for (const comp of manifest.components) {
    if (componentIds.has(comp.id)) {
      throw new Error(`Template "${templateId}" has duplicate component id "${comp.id}"`);
    }
    componentIds.add(comp.id);
  }
  const layoutIds = new Set<string>();
  for (const layout of manifest.layouts) {
    if (layoutIds.has(layout.id)) {
      throw new Error(`Template "${templateId}" has duplicate layout id "${layout.id}"`);
    }
    layoutIds.add(layout.id);
    for (const compId of layout.components) {
      if (!componentIds.has(compId)) {
        throw new Error(
          `Template "${templateId}" layout "${layout.id}" references unknown component "${compId}"`
        );
      }
    }
  }

  return {
    manifest,
    dir,
    cssPath,
    guidePath,
    css: fs.readFileSync(cssPath, "utf-8").replace(/\r\n/g, "\n"),
  };
}

function listTemplateIds(templatesDir: string): string[] {
  const absRoot = path.resolve(templatesDir);
  if (!fs.existsSync(absRoot)) {
    return [];
  }
  return fs
    .readdirSync(absRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .filter((name) => fs.existsSync(path.join(absRoot, name, "template.json")));
}

export function listTemplates(templatesDir: string = DEFAULT_TEMPLATES_DIR): TemplateSummary[] {
  const absRoot = path.resolve(templatesDir);
  return listTemplateIds(absRoot).map((name) => {
    const { manifest } = loadTemplate(name, absRoot);
    return {
      id: manifest.id,
      name: manifest.name,
      description: manifest.description,
      default_palette_id: manifest.default_palette_id,
      palettes: manifest.palettes.map((p) => ({ id: p.id, name: p.name })),
      default_fonts: manifest.default_fonts,
      card_style: manifest.grammar.card_style,
      canvas_pattern: manifest.grammar.canvas_pattern,
      header_style: manifest.chrome.header_style,
      footer_style: manifest.chrome.footer_style,
      title_style: manifest.chrome.title_style,
      dark_roles: manifest.chrome.dark_roles,
      layout_count: manifest.layouts.length,
      component_count: manifest.components.length,
    };
  });
}

function findPalettePreset(
  template: TemplateManifest,
  presetId: string,
  templatesDir: string
): Palette {
  const local = template.palettes.find((p) => p.id === presetId);
  if (local) return local.palette;

  // Read each sibling manifest once and skip broken unrelated templates during cross-template lookup
  const absRoot = path.resolve(templatesDir);
  for (const name of listTemplateIds(absRoot)) {
    if (name === template.id) continue;
    let parsed: TemplateManifest;
    try {
      const raw = JSON.parse(fs.readFileSync(path.join(absRoot, name, "template.json"), "utf-8"));
      parsed = TemplateManifestSchema.parse(raw);
    } catch {
      continue;
    }
    const match = parsed.palettes.find((p) => p.id === presetId);
    if (match) {
      validatePaletteColors(match.palette, `template "${name}" palette "${presetId}"`);
      return match.palette;
    }
  }

  const available = template.palettes.map((p) => p.id).join(", ");
  throw new Error(
    `Palette preset "${presetId}" not found in template "${template.id}" (available: ${available}) or sibling templates`
  );
}

function quoteCssFont(font: string): string {
  const cleaned = font.replace(/["'\\;\n\r{}]/g, "").trim();
  return `"${cleaned || "Inter"}"`;
}

function buildPatternCss(pattern: CanvasPattern): { image: string; size: string } {
  switch (pattern) {
    case "dot_grid":
      return {
        image: "radial-gradient(circle, var(--sg-grid-dot) 1.5px, transparent 1.5px)",
        size: "24px 24px",
      };
    case "ruled_grid":
      return {
        image:
          "linear-gradient(to right, var(--sg-grid-dot) 1px, transparent 1px), linear-gradient(to bottom, var(--sg-grid-dot) 1px, transparent 1px)",
        size: "32px 32px",
      };
    case "solid":
      return {
        image: "none",
        size: "auto",
      };
  }
}

export interface RenderTemplateCssOptions {
  templateId: string;
  palettePresetId?: string;
  paletteOverride?: PaletteOverride;
  fonts?: { heading: string; body: string; mono?: string };
  chromeOverride?: DeckChromeOverride;
  templatesDir?: string;
}

export function renderTemplateCss(options: RenderTemplateCssOptions): string {
  const templatesDir = options.templatesDir ?? DEFAULT_TEMPLATES_DIR;
  const loaded = loadTemplate(options.templateId, templatesDir);
  const { manifest } = loaded;

  const hasDefinedOverride =
    options.paletteOverride !== undefined &&
    Object.values(options.paletteOverride).some((v) => v !== undefined);

  let effectivePaletteInput: Palette;
  if (hasDefinedOverride && options.paletteOverride) {
    if (options.palettePresetId) {
      const preset = findPalettePreset(manifest, options.palettePresetId, templatesDir);
      effectivePaletteInput = mergePaletteWithPreset(preset, options.paletteOverride);
    } else {
      effectivePaletteInput = PaletteSchema.parse(options.paletteOverride);
    }
  } else {
    const presetId = options.palettePresetId ?? manifest.default_palette_id;
    effectivePaletteInput = findPalettePreset(manifest, presetId, templatesDir);
  }

  const palette = resolvePalette(effectivePaletteInput);
  const headingFont = quoteCssFont(options.fonts?.heading ?? manifest.default_fonts.heading);
  const bodyFont = quoteCssFont(options.fonts?.body ?? manifest.default_fonts.body);
  const monoFont = quoteCssFont(options.fonts?.mono ?? manifest.default_fonts.mono);
  const pattern = options.chromeOverride?.canvas_pattern ?? manifest.grammar.canvas_pattern;
  const patternCss = buildPatternCss(pattern);

  const tokenLines = [
    `/* Template: ${sanitizeCssComment(manifest.id)} (${sanitizeCssComment(manifest.name)}) */`,
    `:root {`,
    `  --sg-ground: ${palette.ground};`,
    `  --sg-surface: ${palette.surface};`,
    `  --sg-dark-ground: ${palette.dark_ground};`,
    `  --sg-dark-surface: ${palette.dark_surface};`,
    `  --sg-dark-text: ${palette.dark_text};`,
    `  --sg-dark-muted: ${palette.dark_muted};`,
    `  --sg-primary: ${palette.primary};`,
    `  --sg-accent: ${palette.accent};`,
    `  --sg-on-accent: ${palette.on_accent};`,
    `  --sg-accent-on-dark: ${palette.accent_on_dark};`,
    `  --sg-accent-on-light: ${palette.accent_on_light};`,
    `  --sg-text-primary: ${palette.text_primary};`,
    `  --sg-text-muted: ${palette.text_muted};`,
    `  --sg-ink: ${palette.ink};`,
    `  --sg-tint-primary: ${palette.tint_primary};`,
    `  --sg-tint-accent: ${palette.tint_accent};`,
    `  --sg-tint-accent-strong: ${palette.tint_accent_strong};`,
    `  --sg-grid-dot: ${palette.grid_dot};`,
    `  --sg-border-subtle: ${palette.border_subtle};`,
    `  --sg-ok: ${palette.semantic_ok};`,
    `  --sg-ok-bg: ${palette.semantic_ok_bg};`,
    `  --sg-warn: ${palette.semantic_warn};`,
    `  --sg-warn-bg: ${palette.semantic_warn_bg};`,
    `  --sg-danger: ${palette.semantic_danger};`,
    `  --sg-danger-bg: ${palette.semantic_danger_bg};`,
    `  --sg-font-heading: ${headingFont}, "Be Vietnam Pro", "Inter", Arial, sans-serif;`,
    `  --sg-font-body: ${bodyFont}, "Be Vietnam Pro", "Inter", Arial, sans-serif;`,
    `  --sg-font-mono: ${monoFont}, ui-monospace, SFMono-Regular, monospace;`,
    `  --sg-border-w: ${manifest.grammar.border_width_px}px;`,
    `  --sg-shadow-x: ${manifest.grammar.shadow_offset_px.x}px;`,
    `  --sg-shadow-y: ${manifest.grammar.shadow_offset_px.y}px;`,
    `  --sg-radius-card: ${manifest.grammar.radius.card_px}px;`,
    `  --sg-radius-badge: ${manifest.grammar.radius.badge_px}px;`,
    `  --sg-radius-pill: ${manifest.grammar.radius.pill_px}px;`,
    `  --sg-pattern-image: ${patternCss.image};`,
    `  --sg-pattern-size: ${patternCss.size};`,
    `}`,
  ];

  return `${tokenLines.join("\n")}\n\n${loaded.css.trim()}\n`;
}

export function renderCssForPlan(
  planInput: DeckPlan,
  templatesDir: string = DEFAULT_TEMPLATES_DIR
): string {
  const plan = DeckPlanSchema.parse(planInput);
  return renderTemplateCss({
    templateId: plan.design_system.template,
    palettePresetId: plan.design_system.palette_preset,
    paletteOverride: plan.design_system.palette,
    fonts: plan.design_system.fonts,
    chromeOverride: plan.design_system.chrome,
    templatesDir,
  });
}

export function validatePlanAgainstTemplate(
  planInput: DeckPlan,
  templatesDir: string = DEFAULT_TEMPLATES_DIR
): PlanValidationResult {
  const plan = DeckPlanSchema.parse(planInput);
  const templateId = plan.design_system.template;
  const errors: PlanValidationIssue[] = [];
  const warnings: PlanValidationIssue[] = [];

  let manifest: TemplateManifest;
  try {
    manifest = loadTemplate(templateId, templatesDir).manifest;
  } catch (err) {
    errors.push({
      severity: "error",
      code: "UNKNOWN_TEMPLATE",
      message: err instanceof Error ? err.message : String(err),
    });
    return { valid: false, template_id: templateId, errors, warnings };
  }

  if (plan.meta.total_slides !== plan.slides.length) {
    errors.push({
      severity: "error",
      code: "SLIDE_COUNT_MISMATCH",
      message: `meta.total_slides (${plan.meta.total_slides}) does not match slides.length (${plan.slides.length})`,
    });
  }

  let resolvedPreset: Palette | undefined;
  if (plan.design_system.palette_preset) {
    try {
      resolvedPreset = findPalettePreset(manifest, plan.design_system.palette_preset, templatesDir);
    } catch (err) {
      errors.push({
        severity: "error",
        code: "UNKNOWN_PALETTE_PRESET",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  let paletteColorsValid = true;
  if (plan.design_system.palette) {
    for (const [key, value] of Object.entries(plan.design_system.palette)) {
      if (value === undefined) continue;
      try {
        cleanHex(value);
      } catch {
        paletteColorsValid = false;
        errors.push({
          severity: "error",
          code: "INVALID_COLOR",
          message: `design_system.palette.${key} has invalid color "${value}"`,
        });
      }
    }

    if (resolvedPreset && paletteColorsValid) {
      const allCoreSet = CORE_PALETTE_KEYS.every(
        (k) => plan.design_system.palette?.[k] !== undefined
      );
      if (allCoreSet) {
        const anyDiff = CORE_PALETTE_KEYS.some(
          (k) =>
            normalizeHex(plan.design_system.palette![k]!) !== normalizeHex(resolvedPreset![k])
        );
        if (anyDiff) {
          warnings.push({
            severity: "warning",
            code: "PALETTE_OVERRIDES_ALL_CORE_ROLES",
            message: `design_system.palette overrides all 7 core roles while palette_preset "${plan.design_system.palette_preset}" is set; omit palette_preset or drop unchanged core roles to swap presets cleanly`,
          });
        }
      }
    }
  }

  const layoutMap = new Map(manifest.layouts.map((l) => [l.id, l]));
  const sections = plan.design_system.chrome?.sections
    ? new Set(plan.design_system.chrome.sections)
    : null;

  for (let i = 0; i < plan.slides.length; i++) {
    const slide = plan.slides[i];
    const layout = layoutMap.get(slide.layout_type);
    if (!layout) {
      errors.push({
        severity: "error",
        slide_index: slide.index,
        code: "UNKNOWN_LAYOUT",
        message: `Slide ${slide.index} uses layout_type "${slide.layout_type}" not defined in template "${templateId}"`,
      });
    } else if (!layout.roles.includes(slide.role)) {
      warnings.push({
        severity: "warning",
        slide_index: slide.index,
        code: "ROLE_LAYOUT_MISMATCH",
        message: `Slide ${slide.index} has role "${slide.role}", while layout "${slide.layout_type}" declares roles [${layout.roles.join(", ")}]`,
      });
    }

    if (sections && slide.section && !sections.has(slide.section)) {
      warnings.push({
        severity: "warning",
        slide_index: slide.index,
        code: "UNKNOWN_SECTION",
        message: `Slide ${slide.index} section "${slide.section}" is not listed in design_system.chrome.sections`,
      });
    }

    if (i > 0) {
      const prev = plan.slides[i - 1];
      if (prev.layout_type === slide.layout_type) {
        const hasMatchingRevealGroup =
          manifest.density.allow_consecutive_layout_for_reveal &&
          Boolean(slide.reveal_group) &&
          slide.reveal_group === prev.reveal_group;
        if (!hasMatchingRevealGroup) {
          errors.push({
            severity: "error",
            slide_index: slide.index,
            code: "CONSECUTIVE_DUPLICATE_LAYOUT",
            message: `Slide ${slide.index} repeats layout_type "${slide.layout_type}" immediately after slide ${prev.index}`,
          });
        } else if (layout && !layout.progressive_reveal) {
          errors.push({
            severity: "error",
            slide_index: slide.index,
            code: "LAYOUT_NOT_PROGRESSIVE_REVEAL",
            message: `Slide ${slide.index} repeats layout_type "${slide.layout_type}" with reveal_group "${slide.reveal_group}", but that layout does not enable progressive_reveal`,
          });
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    template_id: templateId,
    errors,
    warnings,
  };
}
