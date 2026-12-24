import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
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
export const LOCAL_TEMPLATES_REL_DIR = path.join(".slide-generator", "templates");
export const ENV_TEMPLATES_DIR = "SLIDE_GENERATOR_TEMPLATES_DIR";

export type TemplateSource = "cli" | "env" | "workspace" | "user" | "builtin";

export interface TemplateSearchRoot {
  source: TemplateSource;
  dir: string;
}

export interface TemplateResolveOptions {
  /** Explicit ordered search roots (highest precedence first). Replaces default discovery when provided. */
  roots?: readonly TemplateSearchRoot[];
  /** Legacy single-directory override (searches only this directory as source "cli"). */
  templatesDir?: string;
  /** Additional highest-precedence CLI directories prepended before env/workspace/user/builtin. */
  cliTemplatesDirs?: readonly string[];
  /** Optional working directory for workspace-local lookup (defaults to process.cwd()). */
  cwd?: string;
  /** Optional user-local templates directory override (defaults to ~/.slide-generator/templates). */
  userTemplatesDir?: string;
  /** Optional environment map override (defaults to process.env). */
  env?: NodeJS.ProcessEnv;
  /** Restrict discovery or lookup to a single source tier (or "all"). */
  source?: TemplateSource | "all";
}

export interface TemplateAssetRef {
  rel_path: string;
  abs_path: string;
  file_uri: string;
}

export interface TemplateLoadWarning {
  id: string;
  source: TemplateSource;
  dir: string;
  error: string;
}

export interface TemplateDiscoveryResult {
  templates: TemplateSummary[];
  warnings: TemplateLoadWarning[];
  search_paths: Array<TemplateSearchRoot & { exists: boolean }>;
}

export function getDefaultUserTemplatesDir(homeDir: string = os.homedir()): string {
  return path.join(path.resolve(homeDir), LOCAL_TEMPLATES_REL_DIR);
}

export function getDefaultWorkspaceTemplatesDir(cwd: string = process.cwd()): string {
  return path.join(path.resolve(cwd), LOCAL_TEMPLATES_REL_DIR);
}

function canonicalPathKey(dirPath: string): string {
  let resolved: string;
  try {
    resolved = fs.realpathSync(dirPath);
  } catch {
    resolved = path.resolve(dirPath);
  }
  return process.platform === "win32" ? resolved.toLowerCase() : resolved;
}

function normalizeResolveOptions(
  options?: string | TemplateResolveOptions
): TemplateResolveOptions {
  if (typeof options === "string") {
    return { templatesDir: options };
  }
  return options ?? {};
}

export function resolveTemplateRoots(
  options?: string | TemplateResolveOptions
): TemplateSearchRoot[] {
  const opts = normalizeResolveOptions(options);
  let rawRoots: TemplateSearchRoot[];

  if (opts.templatesDir) {
    rawRoots = [{ source: "cli", dir: path.resolve(opts.templatesDir) }];
  } else if (opts.roots) {
    rawRoots = opts.roots.map((r) => ({ source: r.source, dir: path.resolve(r.dir) }));
  } else {
    rawRoots = [];
    if (opts.cliTemplatesDirs) {
      for (const dir of opts.cliTemplatesDirs) {
        const trimmed = dir.trim();
        if (trimmed) rawRoots.push({ source: "cli", dir: path.resolve(trimmed) });
      }
    }
    const envMap = opts.env ?? process.env;
    const envRaw = envMap[ENV_TEMPLATES_DIR];
    if (envRaw) {
      for (const entry of envRaw.split(path.delimiter)) {
        const trimmed = entry.trim();
        if (trimmed) rawRoots.push({ source: "env", dir: path.resolve(trimmed) });
      }
    }
    rawRoots.push({
      source: "workspace",
      dir: getDefaultWorkspaceTemplatesDir(opts.cwd),
    });
    rawRoots.push({
      source: "user",
      dir: opts.userTemplatesDir ? path.resolve(opts.userTemplatesDir) : getDefaultUserTemplatesDir(),
    });
    rawRoots.push({
      source: "builtin",
      dir: DEFAULT_TEMPLATES_DIR,
    });
  }

  const seen = new Set<string>();
  const deduped: TemplateSearchRoot[] = [];
  for (const root of rawRoots) {
    const key = canonicalPathKey(root.dir);
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(root);
  }

  if (opts.source && opts.source !== "all") {
    return deduped.filter((r) => r.source === opts.source);
  }
  return deduped;
}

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
  source: TemplateSource;
  dir: string;
  cssPath: string;
  guidePath: string;
  css: string;
  assets: TemplateAssetRef[];
  overrides?: TemplateSource[];
}

export interface TemplateSummary {
  id: string;
  name: string;
  description: string;
  source: TemplateSource;
  dir: string;
  guide_path: string;
  overrides?: TemplateSource[];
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

function resolveExistingCanonical(targetPath: string): string {
  const abs = path.resolve(targetPath);
  const tail: string[] = [];
  let cursor = abs;
  while (true) {
    if (fs.existsSync(cursor)) {
      const real = fs.realpathSync(cursor);
      return tail.length > 0 ? path.join(real, ...tail.reverse()) : real;
    }
    const parent = path.dirname(cursor);
    if (parent === cursor) {
      return abs;
    }
    tail.push(path.basename(cursor));
    cursor = parent;
  }
}

function isStrictlyInsideDir(parentDir: string, candidatePath: string): boolean {
  const canonParent = resolveExistingCanonical(parentDir);
  const canonCandidate = resolveExistingCanonical(candidatePath);
  const rel = path.relative(
    process.platform === "win32" ? canonParent.toLowerCase() : canonParent,
    process.platform === "win32" ? canonCandidate.toLowerCase() : canonCandidate
  );
  return Boolean(rel) && !rel.startsWith("..") && !path.isAbsolute(rel);
}

export function listTemplateAssets(templateDir: string): TemplateAssetRef[] {
  const absAssetsDir = path.join(path.resolve(templateDir), "assets");
  if (!fs.existsSync(absAssetsDir) || !fs.statSync(absAssetsDir).isDirectory()) {
    return [];
  }
  const results: TemplateAssetRef[] = [];
  const walk = (currentDir: string): void => {
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue;
      const fullPath = path.join(currentDir, entry.name);
      if (!isStrictlyInsideDir(absAssetsDir, fullPath)) {
        continue;
      }
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        walk(fullPath);
      } else if (stat.isFile()) {
        const realFile = fs.realpathSync(fullPath);
        const relPosix = path
          .relative(path.resolve(templateDir), fullPath)
          .split(path.sep)
          .join("/");
        results.push({
          rel_path: relPosix,
          abs_path: realFile,
          file_uri: pathToFileURL(realFile).href,
        });
      }
    }
  };
  walk(absAssetsDir);
  return results.sort((a, b) => a.rel_path.localeCompare(b.rel_path));
}

export function rewriteTemplateAssetUrls(css: string, templateDir: string): string {
  const absTemplateDir = path.resolve(templateDir);
  const absAssetsDir = path.join(absTemplateDir, "assets");
  const pattern = /url\(\s*(["']?)((?:\.\/)?assets\/[^)"'\r\n]+)\1\s*\)/g;
  return css.replace(pattern, (_match, _quote: string, rawTarget: string) => {
    const trimmed = rawTarget.trim();
    const suffixIdx = trimmed.search(/[?#]/);
    const rawPathPart = suffixIdx === -1 ? trimmed : trimmed.slice(0, suffixIdx);
    const suffix = suffixIdx === -1 ? "" : trimmed.slice(suffixIdx);
    let decodedPathPart: string;
    try {
      decodedPathPart = decodeURIComponent(rawPathPart);
    } catch {
      throw new Error(`Invalid percent-encoding in asset URL "${rawTarget}"`);
    }
    const candidateAbs = path.resolve(absTemplateDir, decodedPathPart);
    if (!isStrictlyInsideDir(absAssetsDir, candidateAbs)) {
      throw new Error(
        `Asset URL "${rawTarget}" escapes template assets directory (${absAssetsDir})`
      );
    }
    return `url("${pathToFileURL(candidateAbs).href}${suffix}")`;
  });
}

function loadTemplateFromDir(templateId: string, root: TemplateSearchRoot): LoadedTemplate {
  assertSafeTemplateId(templateId);
  const absRoot = path.resolve(root.dir);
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
    source: root.source,
    dir,
    cssPath,
    guidePath,
    css: fs.readFileSync(cssPath, "utf-8").replace(/\r\n/g, "\n"),
    assets: listTemplateAssets(dir),
  };
}

export function loadTemplate(
  templateId: string,
  options?: string | TemplateResolveOptions
): LoadedTemplate {
  assertSafeTemplateId(templateId);
  const roots = resolveTemplateRoots(options);

  let foundIndex = -1;
  for (let i = 0; i < roots.length; i++) {
    const candidateDir = path.join(roots[i].dir, templateId);
    if (fs.existsSync(candidateDir) && fs.statSync(candidateDir).isDirectory()) {
      foundIndex = i;
      break;
    }
  }

  if (foundIndex === -1) {
    const searched = roots.map((r) => `${r.source}:${r.dir}`).join(", ");
    throw new Error(`Template "${templateId}" not found. Searched: ${searched}`);
  }

  const loaded = loadTemplateFromDir(templateId, roots[foundIndex]);
  const shadowed: TemplateSource[] = [];
  for (let i = foundIndex + 1; i < roots.length; i++) {
    const lowerManifest = path.join(roots[i].dir, templateId, "template.json");
    if (fs.existsSync(lowerManifest) && !shadowed.includes(roots[i].source)) {
      shadowed.push(roots[i].source);
    }
  }
  if (shadowed.length > 0) {
    loaded.overrides = shadowed;
  }
  return loaded;
}

function listTemplateIds(templatesDir: string): string[] {
  const absRoot = path.resolve(templatesDir);
  if (!fs.existsSync(absRoot)) {
    return [];
  }
  return fs
    .readdirSync(absRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort()
    .filter((name) => fs.existsSync(path.join(absRoot, name, "template.json")));
}

function toTemplateSummary(loaded: LoadedTemplate): TemplateSummary {
  const { manifest } = loaded;
  return {
    id: manifest.id,
    name: manifest.name,
    description: manifest.description,
    source: loaded.source,
    dir: loaded.dir,
    guide_path: loaded.guidePath,
    ...(loaded.overrides && loaded.overrides.length > 0 ? { overrides: loaded.overrides } : {}),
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
}

export function discoverTemplates(
  options?: string | TemplateResolveOptions
): TemplateDiscoveryResult {
  const roots = resolveTemplateRoots(options);
  const winnerById = new Map<string, TemplateSummary>();
  const overridesById = new Map<string, TemplateSource[]>();
  const warnings: TemplateLoadWarning[] = [];

  for (const root of roots) {
    for (const id of listTemplateIds(root.dir)) {
      if (winnerById.has(id)) {
        const list = overridesById.get(id) ?? [];
        if (!list.includes(root.source)) {
          list.push(root.source);
          overridesById.set(id, list);
        }
        continue;
      }

      try {
        const loaded = loadTemplateFromDir(id, root);
        winnerById.set(id, toTemplateSummary(loaded));
      } catch (err) {
        if (root.source === "builtin") {
          throw err;
        }
        warnings.push({
          id,
          source: root.source,
          dir: path.join(root.dir, id),
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }

  const templates = Array.from(winnerById.values())
    .map((summary) => {
      const overrides = overridesById.get(summary.id);
      return overrides && overrides.length > 0 ? { ...summary, overrides } : summary;
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  return {
    templates,
    warnings,
    search_paths: roots.map((r) => ({ ...r, exists: fs.existsSync(r.dir) })),
  };
}

export function listTemplates(
  options?: string | TemplateResolveOptions
): TemplateSummary[] {
  return discoverTemplates(options).templates;
}

function findPalettePreset(
  template: TemplateManifest,
  presetId: string,
  roots: readonly TemplateSearchRoot[]
): Palette {
  const local = template.palettes.find((p) => p.id === presetId);
  if (local) return local.palette;

  // Scan all template roots in precedence order, skipping broken unrelated manifests
  const seenTemplateIds = new Set<string>([template.id]);
  for (const root of roots) {
    const absRoot = path.resolve(root.dir);
    for (const name of listTemplateIds(absRoot)) {
      if (seenTemplateIds.has(name)) continue;
      let parsed: TemplateManifest;
      try {
        const raw = JSON.parse(fs.readFileSync(path.join(absRoot, name, "template.json"), "utf-8"));
        parsed = TemplateManifestSchema.parse(raw);
      } catch {
        continue;
      }
      seenTemplateIds.add(name);
      const match = parsed.palettes.find((p) => p.id === presetId);
      if (match) {
        validatePaletteColors(match.palette, `template "${name}" palette "${presetId}"`);
        return match.palette;
      }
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
  resolveOptions?: TemplateResolveOptions;
}

export function renderTemplateCss(options: RenderTemplateCssOptions): string {
  const resolveOpts: TemplateResolveOptions = options.templatesDir
    ? { templatesDir: options.templatesDir }
    : (options.resolveOptions ?? {});
  const roots = resolveTemplateRoots(resolveOpts);
  const loaded = loadTemplate(options.templateId, resolveOpts);
  const { manifest } = loaded;

  const hasDefinedOverride =
    options.paletteOverride !== undefined &&
    Object.values(options.paletteOverride).some((v) => v !== undefined);

  let effectivePaletteInput: Palette;
  if (hasDefinedOverride && options.paletteOverride) {
    if (options.palettePresetId) {
      const preset = findPalettePreset(manifest, options.palettePresetId, roots);
      effectivePaletteInput = mergePaletteWithPreset(preset, options.paletteOverride);
    } else {
      effectivePaletteInput = PaletteSchema.parse(options.paletteOverride);
    }
  } else {
    const presetId = options.palettePresetId ?? manifest.default_palette_id;
    effectivePaletteInput = findPalettePreset(manifest, presetId, roots);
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

  const rewrittenCss = rewriteTemplateAssetUrls(loaded.css.trim(), loaded.dir);
  return `${tokenLines.join("\n")}\n\n${rewrittenCss}\n`;
}

export function renderCssForPlan(
  planInput: DeckPlan,
  options?: string | TemplateResolveOptions
): string {
  const plan = DeckPlanSchema.parse(planInput);
  const resolveOptions = normalizeResolveOptions(options);
  return renderTemplateCss({
    templateId: plan.design_system.template,
    palettePresetId: plan.design_system.palette_preset,
    paletteOverride: plan.design_system.palette,
    fonts: plan.design_system.fonts,
    chromeOverride: plan.design_system.chrome,
    resolveOptions,
  });
}

export function validatePlanAgainstTemplate(
  planInput: DeckPlan,
  options?: string | TemplateResolveOptions
): PlanValidationResult {
  const plan = DeckPlanSchema.parse(planInput);
  const templateId = plan.design_system.template;
  const resolveOpts = normalizeResolveOptions(options);
  const roots = resolveTemplateRoots(resolveOpts);
  const errors: PlanValidationIssue[] = [];
  const warnings: PlanValidationIssue[] = [];

  let manifest: TemplateManifest;
  try {
    manifest = loadTemplate(templateId, resolveOpts).manifest;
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
      resolvedPreset = findPalettePreset(manifest, plan.design_system.palette_preset, roots);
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
