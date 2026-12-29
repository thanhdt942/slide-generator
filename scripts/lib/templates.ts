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

export function isExistingDirectory(targetPath: string): boolean {
  try {
    return fs.statSync(targetPath).isDirectory();
  } catch {
    return false;
  }
}

function canonicalPathKey(dirPath: string): string {
  const resolved = resolveExistingCanonical(dirPath);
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

  // Filter by requested source BEFORE deduplicating so `--source user` still works when cwd === homedir()
  const filteredRoots =
    opts.source && opts.source !== "all"
      ? rawRoots.filter((r) => r.source === opts.source)
      : rawRoots;

  const seen = new Set<string>();
  const deduped: TemplateSearchRoot[] = [];
  for (const root of filteredRoots) {
    const key = canonicalPathKey(root.dir);
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(root);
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

function isStrictlyInsideDir(parentDir: string, candidatePath: string): boolean {
  const canonParent = resolveExistingCanonical(parentDir);
  const canonCandidate = resolveExistingCanonical(candidatePath);
  const rel = path.relative(
    process.platform === "win32" ? canonParent.toLowerCase() : canonParent,
    process.platform === "win32" ? canonCandidate.toLowerCase() : canonCandidate
  );
  return Boolean(rel) && !rel.startsWith("..") && !path.isAbsolute(rel);
}

const CSS_URL_PATTERN =
  /url\(\s*(?:"((?:\\.|[^"\r\n])+)"|'((?:\\.|[^'\r\n])+)'|([^)"'\s\r\n]+))\s*\)/gi;

function mapCssOutsideComments(css: string, transform: (segment: string) => string): string {
  const commentPattern = /\/\*[\s\S]*?\*\//g;
  let result = "";
  let lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = commentPattern.exec(css)) !== null) {
    result += transform(css.slice(lastIndex, m.index));
    result += m[0];
    lastIndex = m.index + m[0].length;
  }
  result += transform(css.slice(lastIndex));
  return result;
}

function isLocalAssetTarget(rawTarget: string): boolean {
  return rawTarget.startsWith("./assets/") || rawTarget.startsWith("assets/");
}

function resolveLocalAssetUrl(
  rawTarget: string,
  absTemplateDir: string,
  absAssetsDir: string
): { absPath: string; fileUri: string } {
  if (!isStrictlyInsideDir(absTemplateDir, absAssetsDir)) {
    throw new Error(`Template assets directory escapes template root (${absTemplateDir})`);
  }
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
  return {
    absPath: candidateAbs,
    fileUri: `${pathToFileURL(candidateAbs).href}${suffix}`,
  };
}

export function listTemplateAssets(templateDir: string): TemplateAssetRef[] {
  const absTemplateDir = path.resolve(templateDir);
  const absAssetsDir = path.join(absTemplateDir, "assets");
  if (!isExistingDirectory(absAssetsDir) || !isStrictlyInsideDir(absTemplateDir, absAssetsDir)) {
    return [];
  }
  const results: TemplateAssetRef[] = [];
  const walk = (currentDir: string): void => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue;
      const fullPath = path.join(currentDir, entry.name);
      let stat: fs.Stats;
      let realPath: string;
      try {
        stat = fs.statSync(fullPath);
        realPath = fs.realpathSync(fullPath);
      } catch {
        // Ignore dangling symlinks or unreadable entries
        continue;
      }
      if (!isStrictlyInsideDir(absAssetsDir, realPath)) {
        continue;
      }
      if (stat.isDirectory()) {
        walk(fullPath);
      } else if (stat.isFile()) {
        const relPosix = path
          .relative(absTemplateDir, fullPath)
          .split(path.sep)
          .join("/");
        results.push({
          rel_path: relPosix,
          abs_path: realPath,
          file_uri: pathToFileURL(realPath).href,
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
  return mapCssOutsideComments(css, (segment) =>
    segment.replace(
      CSS_URL_PATTERN,
      (fullMatch, dq?: string, sq?: string, uq?: string) => {
        const rawTarget = (dq ?? sq ?? uq ?? "").trim();
        if (!isLocalAssetTarget(rawTarget)) {
          return fullMatch;
        }
        const resolved = resolveLocalAssetUrl(rawTarget, absTemplateDir, absAssetsDir);
        return `url("${resolved.fileUri}")`;
      }
    )
  );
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
    if (isExistingDirectory(candidateDir)) {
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

export function listTemplateIdsInRoot(templatesDir: string): string[] {
  const absRoot = path.resolve(templatesDir);
  if (!isExistingDirectory(absRoot)) {
    return [];
  }
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(absRoot, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries
    .filter(
      (entry) =>
        !entry.name.startsWith(".") &&
        (entry.isDirectory() ||
          (entry.isSymbolicLink() && isExistingDirectory(path.join(absRoot, entry.name))))
    )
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
    for (const id of listTemplateIdsInRoot(root.dir)) {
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
    search_paths: roots.map((r) => ({ ...r, exists: isExistingDirectory(r.dir) })),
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
    for (const name of listTemplateIdsInRoot(absRoot)) {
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

const NON_VIETNAMESE_CURATED_FONTS = new Set(["poppins"]);

function countWords(text: string | undefined): number {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(Boolean).length;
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

  if (/^vi(?:-|$)/i.test(plan.meta.language.trim())) {
    const fontSlots: Array<{ slot: "heading" | "body"; family: string }> = [
      { slot: "heading", family: plan.design_system.fonts.heading },
      { slot: "body", family: plan.design_system.fonts.body },
    ];
    for (const { slot, family } of fontSlots) {
      if (NON_VIETNAMESE_CURATED_FONTS.has(family.trim().toLowerCase())) {
        warnings.push({
          severity: "warning",
          code: "UNSUPPORTED_VIETNAMESE_FONT",
          message: `design_system.fonts.${slot} ("${family}") lacks full Vietnamese diacritic support for meta.language "${plan.meta.language}"; prefer Be Vietnam Pro, Inter, Montserrat, Manrope, or Plus Jakarta Sans.`,
        });
      }
    }
  }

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

    const titleWords = countWords(slide.title);
    if (slide.role !== "interstitial" && titleWords > manifest.density.title_max_words) {
      warnings.push({
        severity: "warning",
        slide_index: slide.index,
        code: "TITLE_TOO_LONG",
        message: `Slide ${slide.index} title has ${titleWords} words (template "${templateId}" target <= ${manifest.density.title_max_words}).`,
      });
    }

    if (slide.role === "content") {
      const contentWords =
        countWords(slide.subtitle) +
        slide.key_points.reduce((sum, pt) => sum + countWords(pt), 0) +
        countWords(slide.takeaway);
      if (contentWords > manifest.density.content_max_words) {
        warnings.push({
          severity: "warning",
          slide_index: slide.index,
          code: "CONTENT_TOO_DENSE",
          message: `Slide ${slide.index} has ${contentWords} planned body words (template "${templateId}" target <= ${manifest.density.content_max_words}); move prose detail into speaker_notes.`,
        });
      }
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

export type LocalTemplateScope = "user" | "workspace";

export interface InitLocalTemplateOptions {
  id: string;
  from?: string;
  scope?: LocalTemplateScope;
  targetRootDir?: string;
  name?: string;
  description?: string;
  force?: boolean;
  resolveOptions?: TemplateResolveOptions;
}

export interface InitLocalTemplateResult {
  status: "ok";
  id: string;
  source: TemplateSource;
  dir: string;
  files: string[];
  cloned_from?: string;
}

export interface TemplateCheckIssue {
  severity: "error" | "warning";
  code: string;
  message: string;
}

export interface TemplateCheckResult {
  valid: boolean;
  template_id: string;
  source: TemplateSource;
  dir: string;
  errors: TemplateCheckIssue[];
  warnings: TemplateCheckIssue[];
}

export interface CheckTemplateOptions {
  templateId?: string;
  templateDir?: string;
  strict?: boolean;
  resolveOptions?: TemplateResolveOptions;
}

function toDisplayName(kebabId: string): string {
  return kebabId
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

function buildStarterManifest(id: string, name?: string, description?: string): TemplateManifest {
  const displayName = name?.trim() || toDisplayName(id);
  const desc =
    description?.trim() ||
    "Custom local slide template with token-driven CSS and editable native layouts.";

  return TemplateManifestSchema.parse({
    id,
    name: displayName,
    description: desc,
    default_palette_id: `${id}-default`,
    palettes: [
      {
        id: `${id}-default`,
        name: `${displayName} Default`,
        palette: {
          ground: "#F8FAFC",
          surface: "#FFFFFF",
          dark_ground: "#0F172A",
          primary: "#1D4ED8",
          accent: "#0EA5E9",
          text_primary: "#0F172A",
          text_muted: "#475569",
        },
      },
    ],
    default_fonts: {
      heading: "Inter",
      body: "Inter",
      mono: "JetBrains Mono",
    },
    grammar: {
      canvas_pattern: "solid",
      card_style: "flat_hairline",
      border_width_px: 1,
      shadow_offset_px: { x: 0, y: 0 },
      alternating_rhythm: "none",
      radius: { card_px: 12, badge_px: 6, pill_px: 999 },
    },
    chrome: {
      header_style: "inline_eyebrow",
      title_style: "action_statement",
      footer_style: "minimal_counter",
      brand_slot: "top_right",
      dark_roles: ["cover", "closing"],
      decorative_motif: "accent_rule",
      sub_section_nav: "none",
      takeaway_banner: "none",
    },
    density: {
      title_max_words: 10,
      content_max_words: 55,
      min_whitespace_pct: 32,
      allow_consecutive_layout_for_reveal: false,
    },
    components: [
      { id: "kicker", name: "Section Kicker", role: "Uppercase section label", css_class: "lt-kicker" },
      { id: "title", name: "Slide Title", role: "Primary slide heading", css_class: "lt-title" },
      { id: "card", name: "Content Card", role: "Elevated surface container", css_class: "lt-card" },
      { id: "accent_bar", name: "Accent Rule", role: "Horizontal accent divider", css_class: "lt-rule" },
      { id: "slide_number", name: "Slide Number", role: "Bottom-right monospace slide counter rendered by default on all non-cover slides", css_class: "lt-slide-num" },
    ],
    layouts: [
      {
        id: "hero_cover",
        name: "Hero Cover",
        roles: ["cover", "closing"],
        category: "opener",
        composition: "Dark full-bleed cover with kicker, display title, accent bar, and subtitle",
        summary: "Opening or closing anchor slide on dark_ground.",
        components: ["kicker", "title", "accent_bar"],
        supports_dark: true,
        progressive_reveal: false,
      },
      {
        id: "content_cards",
        name: "Three-Card Overview",
        roles: ["content"],
        category: "grid",
        composition: "Header with kicker and title above three equal surface cards",
        summary: "Structured 3-pillar content overview.",
        components: ["kicker", "title", "card", "slide_number"],
        supports_dark: false,
        progressive_reveal: false,
      },
      {
        id: "split_summary",
        name: "Two-Column Split",
        roles: ["content"],
        category: "comparison",
        composition: "Left narrative column paired with right framed highlight card",
        summary: "Balanced comparison or narrative plus key metrics.",
        components: ["kicker", "title", "card", "accent_bar", "slide_number"],
        supports_dark: false,
        progressive_reveal: false,
      },
    ],
    meta: {
      version: "1.0.0",
    },
  });
}

function buildStarterCss(): string {
  return [
    `/* Local custom template stylesheet — keep colors token-driven via --sg-* */`,
    `.slide-container {`,
    `  width: 1280px;`,
    `  height: 720px;`,
    `  position: relative;`,
    `  overflow: hidden;`,
    `  box-sizing: border-box;`,
    `  display: flex;`,
    `  flex-direction: column;`,
    `  padding: 56px 72px;`,
    `  background-color: var(--sg-ground);`,
    `  background-image: var(--sg-pattern-image);`,
    `  background-size: var(--sg-pattern-size);`,
    `  color: var(--sg-text-primary);`,
    `  font-family: var(--sg-font-body);`,
    `}`,
    ``,
    `.lt-slide--dark {`,
    `  background-color: var(--sg-dark-ground);`,
    `  background-image: none;`,
    `  color: var(--sg-dark-text);`,
    `}`,
    ``,
    `.lt-kicker {`,
    `  margin: 0 0 10px 0;`,
    `  font-size: 14px;`,
    `  font-weight: 700;`,
    `  letter-spacing: 0.08em;`,
    `  text-transform: uppercase;`,
    `  color: var(--sg-primary);`,
    `}`,
    ``,
    `.lt-slide--dark .lt-kicker {`,
    `  color: var(--sg-accent-on-dark);`,
    `}`,
    ``,
    `.lt-title {`,
    `  margin: 0 0 24px 0;`,
    `  font-family: var(--sg-font-heading);`,
    `  font-size: 40px;`,
    `  font-weight: 700;`,
    `  line-height: 1.18;`,
    `  color: var(--sg-text-primary);`,
    `}`,
    ``,
    `.lt-slide--dark .lt-title {`,
    `  font-size: 52px;`,
    `  color: var(--sg-dark-text);`,
    `}`,
    ``,
    `.lt-subtitle {`,
    `  margin: 0;`,
    `  font-size: 20px;`,
    `  line-height: 1.45;`,
    `  color: var(--sg-text-muted);`,
    `}`,
    ``,
    `.lt-slide--dark .lt-subtitle {`,
    `  color: var(--sg-dark-muted);`,
    `}`,
    ``,
    `.lt-rule {`,
    `  width: 72px;`,
    `  height: 4px;`,
    `  margin: 0 0 24px 0;`,
    `  background-color: var(--sg-accent);`,
    `  border-radius: 2px;`,
    `}`,
    ``,
    `.lt-grid-3 {`,
    `  display: flex;`,
    `  gap: 24px;`,
    `  flex: 1;`,
    `  align-items: stretch;`,
    `}`,
    ``,
    `.lt-card {`,
    `  flex: 1;`,
    `  display: flex;`,
    `  flex-direction: column;`,
    `  padding: 28px;`,
    `  background-color: var(--sg-surface);`,
    `  border: var(--sg-border-w) solid var(--sg-border-subtle);`,
    `  border-radius: var(--sg-radius-card);`,
    `  box-sizing: border-box;`,
    `}`,
    ``,
    `.lt-card-title {`,
    `  margin: 0 0 12px 0;`,
    `  font-family: var(--sg-font-heading);`,
    `  font-size: 22px;`,
    `  font-weight: 700;`,
    `  color: var(--sg-text-primary);`,
    `}`,
    ``,
    `.lt-card-body {`,
    `  margin: 0;`,
    `  font-size: 18px;`,
    `  line-height: 1.5;`,
    `  color: var(--sg-text-muted);`,
    `}`,
    ``,
    `.lt-slide-num {`,
    `  position: absolute;`,
    `  right: 72px;`,
    `  bottom: 20px;`,
    `  margin: 0;`,
    `  font-family: var(--sg-font-mono);`,
    `  font-size: 13px;`,
    `  font-weight: 600;`,
    `  line-height: 1.25;`,
    `  color: var(--sg-text-muted);`,
    `  white-space: nowrap;`,
    `}`,
    ``,
    `.lt-slide--dark .lt-slide-num {`,
    `  color: var(--sg-dark-muted);`,
    `}`,
    ``,
  ].join("\n");
}

function buildStarterGuide(manifest: TemplateManifest): string {
  return [
    `# ${manifest.name} (\`${manifest.id}\`)`,
    ``,
    `> Local reusable template. Edit \`template.json\`, \`style.css\`, and this \`GUIDE.md\`, then validate with:`,
    `> \`npx tsx scripts/templates.ts check --template ${manifest.id}\``,
    ``,
    `## Brand & Surface Rules`,
    ``,
    `- Keep all slide dimensions locked at \`1280x720px\` (\`.slide-container\`).`,
    `- Include \`<div class="lt-slide-num"><span>2 / N</span></div>\` on all non-cover slides by default unless \`design_system.chrome.show_slide_number\` is \`false\`.`,
    `- Prefer \`--sg-*\` tokens in \`style.css\` so palettes remain swappable (set \`meta.locked_palette: true\` in \`template.json\` if this brand palette should remain fixed by default).`,
    `- Place reusable logos, illustrations, or custom fonts under \`assets/\`. Reference CSS assets as \`url("./assets/<file>")\` (auto-rewritten to \`file://\` URIs) and HTML \`<img>\` logos using the \`file_uri\` printed by \`npx tsx scripts/templates.ts inspect --template ${manifest.id}\`.`,
    ``,
    `## Layouts`,
    ``,
    `### 1. \`hero_cover\` (\`cover\`, \`closing\`)`,
    `Use \`.slide-container.lt-slide--dark\` with \`.lt-kicker\`, \`.lt-title\`, \`.lt-rule\`, and \`.lt-subtitle\`.`,
    ``,
    `### 2. \`content_cards\` (\`content\`)`,
    `Use \`.slide-container\` with \`.lt-kicker\`, \`.lt-title\`, and \`.lt-grid-3\` containing three \`.lt-card\` panels.`,
    ``,
    `### 3. \`split_summary\` (\`content\`)`,
    `Pair a narrative column on the left with a highlighted \`.lt-card\` on the right.`,
    ``,
  ].join("\n");
}

function copyDirContentsRecursive(
  srcDir: string,
  destDir: string,
  relPrefix = "assets"
): string[] {
  fs.mkdirSync(destDir, { recursive: true });
  const copied: string[] = [];
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    const relPath = `${relPrefix}/${entry.name}`;
    if (entry.isDirectory()) {
      copied.push(...copyDirContentsRecursive(srcPath, destPath, relPath));
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
      copied.push(relPath);
    }
  }
  return copied;
}

export function initLocalTemplate(options: InitLocalTemplateOptions): InitLocalTemplateResult {
  assertSafeTemplateId(options.id);

  let destRoot: string;
  let source: TemplateSource;
  if (options.targetRootDir) {
    destRoot = path.resolve(options.targetRootDir);
    source = "cli";
  } else if (options.scope === "workspace") {
    destRoot = getDefaultWorkspaceTemplatesDir(options.resolveOptions?.cwd);
    source = "workspace";
  } else {
    destRoot = options.resolveOptions?.userTemplatesDir
      ? path.resolve(options.resolveOptions.userTemplatesDir)
      : getDefaultUserTemplatesDir();
    source = "user";
  }

  if (canonicalPathKey(destRoot) === canonicalPathKey(DEFAULT_TEMPLATES_DIR)) {
    throw new Error(
      `Refusing to scaffold local template into built-in templates directory (${DEFAULT_TEMPLATES_DIR}).`
    );
  }

  const destDir = path.join(destRoot, options.id);
  if (!options.force) {
    if (fs.existsSync(destDir)) {
      throw new Error(
        `Template "${options.id}" already exists at ${destDir}. Pass --force to overwrite.`
      );
    }
    const builtinCandidate = path.join(DEFAULT_TEMPLATES_DIR, options.id, "template.json");
    if (fs.existsSync(builtinCandidate)) {
      throw new Error(
        `Template id "${options.id}" shadows a built-in template. Pick a distinct id or pass --force to override it locally.`
      );
    }
  }

  fs.mkdirSync(destRoot, { recursive: true });
  const nonce = `${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  const stagingDir = path.join(destRoot, `.tmp-${options.id}-${nonce}`);
  fs.mkdirSync(path.join(stagingDir, "assets"), { recursive: true });

  const writtenFiles = ["template.json", "style.css", "GUIDE.md"];

  try {
    if (options.from) {
      const base = loadTemplate(options.from, options.resolveOptions);
      const displayName = options.name?.trim() || `${base.manifest.name} (Local)`;
      const baseDefaultPalette =
        base.manifest.palettes.find((p) => p.id === base.manifest.default_palette_id) ??
        base.manifest.palettes[0];
      const clonedPaletteId = `${options.id}-default`;
      const clonedManifest = TemplateManifestSchema.parse({
        ...base.manifest,
        id: options.id,
        name: displayName,
        description: options.description?.trim() || base.manifest.description,
        default_palette_id: clonedPaletteId,
        palettes: [
          {
            id: clonedPaletteId,
            name: `${displayName} Default`,
            palette: baseDefaultPalette.palette,
          },
        ],
        meta: {
          ...(base.manifest.meta ?? {}),
          source_origin: `Cloned from ${options.from}`,
        },
      });
      fs.writeFileSync(
        path.join(stagingDir, "template.json"),
        `${JSON.stringify(clonedManifest, null, 2)}\n`,
        "utf-8"
      );
      fs.writeFileSync(path.join(stagingDir, "style.css"), base.css, "utf-8");
      const guideText = fs.readFileSync(base.guidePath, "utf-8").replace(/\r\n/g, "\n");
      fs.writeFileSync(path.join(stagingDir, "GUIDE.md"), guideText, "utf-8");

      const baseAssetsDir = path.join(base.dir, "assets");
      if (isExistingDirectory(baseAssetsDir) && isStrictlyInsideDir(base.dir, baseAssetsDir)) {
        writtenFiles.push(
          ...copyDirContentsRecursive(baseAssetsDir, path.join(stagingDir, "assets"))
        );
      }
    } else {
      const manifest = buildStarterManifest(options.id, options.name, options.description);
      fs.writeFileSync(
        path.join(stagingDir, "template.json"),
        `${JSON.stringify(manifest, null, 2)}\n`,
        "utf-8"
      );
      fs.writeFileSync(path.join(stagingDir, "style.css"), buildStarterCss(), "utf-8");
      fs.writeFileSync(path.join(stagingDir, "GUIDE.md"), buildStarterGuide(manifest), "utf-8");
    }

    if (fs.existsSync(destDir)) {
      const backupDir = path.join(destRoot, `.bak-${options.id}-${nonce}`);
      fs.renameSync(destDir, backupDir);
      try {
        fs.renameSync(stagingDir, destDir);
      } catch (swapErr) {
        fs.renameSync(backupDir, destDir);
        throw swapErr;
      }
      fs.rmSync(backupDir, { recursive: true, force: true });
    } else {
      fs.renameSync(stagingDir, destDir);
    }
  } catch (err) {
    fs.rmSync(stagingDir, { recursive: true, force: true });
    throw err;
  }

  return {
    status: "ok",
    id: options.id,
    source,
    dir: destDir,
    files: writtenFiles,
    ...(options.from ? { cloned_from: options.from } : {}),
  };
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function parseLengthPxValue(token: string): number | null {
  const trimmed = token.trim();
  if (trimmed === "0") return 0;
  const m = trimmed.match(/^(-?\d+(?:\.\d+)?)(px|pt|rem|em)$/i);
  if (!m) return null;
  return Number.parseFloat(m[1]);
}

function splitTopLevelCommas(value: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of value) {
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function splitTopLevelWhitespace(value: string): string[] {
  const tokens: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of value) {
    if (ch === "(") depth++;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    if (/\s/.test(ch) && depth === 0) {
      if (current) {
        tokens.push(current);
        current = "";
      }
    } else {
      current += ch;
    }
  }
  if (current) tokens.push(current);
  return tokens;
}

const CSS_COLOR_FUNC_RE = /^(?:rgba?|hsla?|hwb|oklab|oklch|lab|lch|color(?:-mix)?)\(/i;
const CSS_COLOR_VAR_HINT_RE =
  /--[a-z0-9-]*(?:color|ink|accent|primary|ground|surface|text|border|bg|ok|warn|danger|muted|tint|fill|stroke)/i;

function isCssColorToken(token: string): boolean {
  if (token.startsWith("#")) return true;
  if (CSS_COLOR_FUNC_RE.test(token)) return true;
  if (/^[a-zA-Z]+$/.test(token)) return true; // named colors, currentColor, transparent
  return false;
}

function inspectBoxShadows(cssNoComments: string, errors: TemplateCheckIssue[]): void {
  const shadowRe = /(?<![-\w])box-shadow\s*:\s*([^;{}]+)/gi;
  let m: RegExpExecArray | null;
  while ((m = shadowRe.exec(cssNoComments)) !== null) {
    const rawVal = m[1].trim();
    if (/^(?:none|inherit|initial|unset)$/i.test(rawVal)) continue;

    for (const layer of splitTopLevelCommas(rawVal)) {
      const rawTokens = splitTopLevelWhitespace(layer);
      if (rawTokens.some((tok) => tok.toLowerCase() === "inset")) {
        errors.push({
          severity: "error",
          code: "FORBIDDEN_CSS_INSET_SHADOW",
          message: `Inset box-shadow is not supported by PPTX/Google Slides export: "${layer}"`,
        });
        continue;
      }

      const isKnownColor = (tok: string): boolean =>
        isCssColorToken(tok) || (/^var\(/i.test(tok) && CSS_COLOR_VAR_HINT_RE.test(tok));

      const nonColorTokens = rawTokens.filter((tok) => !isKnownColor(tok));
      const hasKnownColor = nonColorTokens.length < rawTokens.length;
      // CSS box-shadow permits at most 4 lengths; if no known color token was found and >4
      // tokens remain, a leading or trailing custom var(...) must be the color token.
      const lengthCandidates = [...nonColorTokens];
      if (!hasKnownColor && lengthCandidates.length > 4) {
        if (/^var\(/i.test(lengthCandidates[0])) {
          lengthCandidates.shift();
        } else if (/^var\(/i.test(lengthCandidates[lengthCandidates.length - 1])) {
          lengthCandidates.pop();
        }
      }

      const lengths: Array<number | "var"> = [];
      for (const tok of lengthCandidates) {
        const parsed = parseLengthPxValue(tok);
        if (parsed !== null) {
          lengths.push(parsed);
        } else if (/^(?:var|calc)\(/i.test(tok)) {
          lengths.push("var");
        }
      }
      // 3rd length in box-shadow (index 2) is blur-radius
      const blur = lengths[2];
      if (typeof blur === "number" && blur > 0) {
        errors.push({
          severity: "error",
          code: "FORBIDDEN_CSS_BLUR_SHADOW",
          message: `Blurred box-shadow (blur ${blur}px > 0) is skipped during export; use a zero-blur offset shadow or border instead: "${layer}"`,
        });
      }
    }
  }
}

const PREVIEW_ONLY_SELECTORS = new Set([":root", "html", "body", "*", "::before", "::after"]);

function isPreviewOnlySelectorList(selectorText: string): boolean {
  const parts = selectorText
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return parts.length > 0 && parts.every((sel) => PREVIEW_ONLY_SELECTORS.has(sel));
}

function findHardcodedSlideColor(cssNoComments: string): string | null {
  const ruleRe = /([^{}@][^{}]*)\{([^{}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = ruleRe.exec(cssNoComments)) !== null) {
    const selector = m[1].trim();
    if (!selector || isPreviewOnlySelectorList(selector)) continue;
    const body = m[2];
    // Scan CSS declaration values only (after ':'), stripping url(...) so SVG #fragments are ignored
    for (const decl of body.split(";")) {
      const colonIdx = decl.indexOf(":");
      if (colonIdx === -1) continue;
      const prop = decl.slice(0, colonIdx).trim();
      if (prop.startsWith("--")) continue;
      const val = decl.slice(colonIdx + 1).replace(CSS_URL_PATTERN, "");
      const colorMatch = val.match(/#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(/i);
      if (colorMatch) {
        return colorMatch[0];
      }
    }
  }
  return null;
}

export function checkTemplate(options: CheckTemplateOptions): TemplateCheckResult {
  const errors: TemplateCheckIssue[] = [];
  const warnings: TemplateCheckIssue[] = [];

  let loaded: LoadedTemplate;
  if (options.templateDir) {
    const absDir = path.resolve(options.templateDir);
    const id = path.basename(absDir);
    try {
      loaded = loadTemplateFromDir(id, { source: "cli", dir: path.dirname(absDir) });
    } catch (err) {
      return {
        valid: false,
        template_id: id,
        source: "cli",
        dir: absDir,
        errors: [
          {
            severity: "error",
            code: "INVALID_TEMPLATE_PACKAGE",
            message: err instanceof Error ? err.message : String(err),
          },
        ],
        warnings: [],
      };
    }
  } else if (options.templateId) {
    const roots = resolveTemplateRoots(options.resolveOptions);
    const matchedRoot = roots.find((r) => isExistingDirectory(path.join(r.dir, options.templateId!)));
    try {
      loaded = loadTemplate(options.templateId, options.resolveOptions);
    } catch (err) {
      return {
        valid: false,
        template_id: options.templateId,
        source:
          matchedRoot?.source ??
          (options.resolveOptions?.source && options.resolveOptions.source !== "all"
            ? options.resolveOptions.source
            : "user"),
        dir: matchedRoot ? path.join(matchedRoot.dir, options.templateId) : "",
        errors: [
          {
            severity: "error",
            code: "INVALID_TEMPLATE_PACKAGE",
            message: err instanceof Error ? err.message : String(err),
          },
        ],
        warnings: [],
      };
    }
  } else {
    throw new Error("checkTemplate requires either templateId or templateDir.");
  }

  const cssNoComments = stripCssComments(loaded.css);

  // 1. Forbidden PPTX/Google Slides CSS checks (guarded against custom property names like --card-box-shadow)
  if (/(?<![-\w])backdrop-filter\s*:/i.test(cssNoComments)) {
    errors.push({
      severity: "error",
      code: "FORBIDDEN_CSS_BACKDROP_FILTER",
      message: "backdrop-filter is not supported in PowerPoint/Google Slides export; use solid or tinted fills.",
    });
  }
  if (/(?<![-\w])clip-path\s*:/i.test(cssNoComments)) {
    errors.push({
      severity: "error",
      code: "FORBIDDEN_CSS_CLIP_PATH",
      message: "clip-path is not supported natively; use border-radius or <svg data-rasterize=\"true\">.",
    });
  }
  if (/(?<![-\w])position\s*:\s*(?:fixed|sticky)\b/i.test(cssNoComments)) {
    errors.push({
      severity: "error",
      code: "FORBIDDEN_CSS_POSITION",
      message: "position: fixed/sticky breaks slide-relative extraction; use Flexbox, Grid, or position: absolute inside .slide-container.",
    });
  }
  if (/@keyframes\b|(?<![-\w])animation(?:-name)?\s*:/i.test(cssNoComments)) {
    errors.push({
      severity: "error",
      code: "FORBIDDEN_CSS_ANIMATION",
      message: "CSS animations/@keyframes produce non-deterministic snapshots; keep slide CSS static.",
    });
  }
  inspectBoxShadows(cssNoComments, errors);

  // 2. Hardcoded hex/rgb colors inside slide rules (excludes :root/html/body preview backdrop)
  const hardcodedColor = findHardcodedSlideColor(cssNoComments);
  if (hardcodedColor) {
    const issue: TemplateCheckIssue = {
      severity: options.strict ? "error" : "warning",
      code: "HARDCODED_COLOR",
      message: `Found hardcoded color "${hardcodedColor}" in slide stylesheet rules; prefer --sg-* tokens so palettes stay swappable.`,
    };
    if (options.strict) errors.push(issue);
    else warnings.push(issue);
  }

  // 3. Asset URL safety & existence check (shared parser with rewriteTemplateAssetUrls)
  const absTemplateDir = path.resolve(loaded.dir);
  const absAssetsDir = path.join(absTemplateDir, "assets");
  const assetUrlRe = new RegExp(CSS_URL_PATTERN.source, "gi");
  let assetMatch: RegExpExecArray | null;
  while ((assetMatch = assetUrlRe.exec(cssNoComments)) !== null) {
    const rawTarget = (assetMatch[1] ?? assetMatch[2] ?? assetMatch[3] ?? "").trim();
    if (!isLocalAssetTarget(rawTarget)) continue;
    try {
      const resolved = resolveLocalAssetUrl(rawTarget, absTemplateDir, absAssetsDir);
      if (!fs.existsSync(resolved.absPath)) {
        errors.push({
          severity: "error",
          code: "MISSING_ASSET",
          message: `CSS references missing local asset "${rawTarget}" (expected at ${resolved.absPath}).`,
        });
      }
    } catch (err) {
      errors.push({
        severity: "error",
        code: "UNSAFE_ASSET_URL",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // 4. Custom font reminder
  const fontAssets = loaded.assets.filter((a) => /\.(?:ttf|otf)$/i.test(a.rel_path));
  if (fontAssets.length > 0) {
    warnings.push({
      severity: "warning",
      code: "CUSTOM_FONT_ASSET",
      message: `Template bundles ${fontAssets.length} custom font file(s) (${fontAssets.map((f) => f.rel_path).join(", ")}). Chromium renders @font-face accurately, but PowerPoint recipients need the font installed locally or a Google Font fallback.`,
    });
  }

  // 5. Palette WCAG 2.1 contrast audit & dry-run CSS render
  for (const preset of loaded.manifest.palettes) {
    const resolved = resolvePalette(preset.palette);
    const bodyContrast = contrastRatio(resolved.text_primary, resolved.ground);
    if (bodyContrast < 4.5) {
      warnings.push({
        severity: "warning",
        code: "LOW_CONTRAST",
        message: `Palette "${preset.id}" text_primary (${resolved.text_primary}) on ground (${resolved.ground}) has contrast ${bodyContrast.toFixed(2)}:1 (< 4.5:1 AA).`,
      });
    }
    const accentContrast = contrastRatio(resolved.on_accent, resolved.accent);
    if (accentContrast < 4.5) {
      warnings.push({
        severity: "warning",
        code: "LOW_CONTRAST",
        message: `Palette "${preset.id}" on_accent (${resolved.on_accent}) on accent (${resolved.accent}) has contrast ${accentContrast.toFixed(2)}:1 (< 4.5:1 AA).`,
      });
    }
    const darkAccentContrast = contrastRatio(resolved.accent_on_dark, resolved.dark_ground);
    if (darkAccentContrast < 4.5) {
      warnings.push({
        severity: "warning",
        code: "LOW_CONTRAST",
        message: `Palette "${preset.id}" accent_on_dark (${resolved.accent_on_dark}) on dark_ground (${resolved.dark_ground}) has contrast ${darkAccentContrast.toFixed(2)}:1 (< 4.5:1 AA).`,
      });
    }
  }

  try {
    renderTemplateCss({
      templateId: loaded.manifest.id,
      templatesDir: path.dirname(loaded.dir),
    });
  } catch (err) {
    errors.push({
      severity: "error",
      code: "CSS_RENDER_ERROR",
      message: err instanceof Error ? err.message : String(err),
    });
  }

  return {
    valid: errors.length === 0,
    template_id: loaded.manifest.id,
    source: loaded.source,
    dir: loaded.dir,
    errors,
    warnings,
  };
}
