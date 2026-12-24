import fs from "node:fs";
import path from "node:path";
import {
  ENV_TEMPLATES_DIR,
  checkTemplate,
  discoverTemplates,
  getDefaultUserTemplatesDir,
  getDefaultWorkspaceTemplatesDir,
  initLocalTemplate,
  listTemplates,
  loadTemplate,
  renderCssForPlan,
  renderTemplateCss,
  resolveTemplateRoots,
  validatePlanAgainstTemplate,
  type CheckTemplateOptions,
  type InitLocalTemplateOptions,
  type InitLocalTemplateResult,
  type LocalTemplateScope,
  type PlanValidationResult,
  type TemplateAssetRef,
  type TemplateCheckResult,
  type TemplateDiscoveryResult,
  type TemplateResolveOptions,
  type TemplateSearchRoot,
  type TemplateSource,
  type TemplateSummary,
} from "./lib/templates.js";
import { inspectPptxFile, type PptxInspectReport } from "./lib/pptx-inspect.js";
import { DeckPlanSchema, type TemplateManifest } from "./lib/schemas.js";
import {
  CliUsageError,
  ensureParentDir,
  getFlag,
  isDirectExecution,
  requireFlag,
} from "./lib/cli.js";

const VALID_SOURCES = new Set<TemplateSource | "all">([
  "all",
  "cli",
  "env",
  "workspace",
  "user",
  "builtin",
]);
const VALID_SCOPES = new Set<LocalTemplateScope>(["user", "workspace"]);

const USAGE = [
  "npx tsx scripts/templates.ts list [--source all|builtin|user|workspace|env|cli] [--templates-dir <dir>]",
  "npx tsx scripts/templates.ts inspect --template <id> [--source <scope>] [--templates-dir <dir>]",
  "npx tsx scripts/templates.ts paths [--templates-dir <dir>]",
  "npx tsx scripts/templates.ts init --id <kebab-id> [--from <template-id>] [--scope user|workspace] [--templates-dir <dir>] [--name <name>] [--description <desc>] [--force]",
  "npx tsx scripts/templates.ts check (--template <id> [--source <scope>] | --dir <template-dir>) [--templates-dir <dir>] [--strict]",
  "npx tsx scripts/templates.ts extract-pptx --pptx <file.pptx> [--out-assets <dir>] [--out <report.json>]",
  "npx tsx scripts/templates.ts css (--plan <plan.json> | --template <id> [--palette <preset>]) [--out <style.css>] [--templates-dir <dir>] [--source <scope>]",
  "npx tsx scripts/templates.ts validate --plan <plan.json> [--templates-dir <dir>] [--source <scope>]",
].join("\n  ");

export interface TemplateInspectDetails extends TemplateManifest {
  source: TemplateSource;
  dir: string;
  guide_path: string;
  css_path: string;
  overrides?: TemplateSource[];
  assets: TemplateAssetRef[];
}

export interface TemplatePathEntry extends TemplateSearchRoot {
  exists: boolean;
  template_count: number;
}

export function getTemplatesList(
  options?: string | TemplateResolveOptions
): TemplateSummary[] {
  return listTemplates(options);
}

export function discoverTemplatesList(
  options?: string | TemplateResolveOptions
): TemplateDiscoveryResult {
  return discoverTemplates(options);
}

export function inspectTemplate(
  templateId: string,
  options?: string | TemplateResolveOptions
): TemplateManifest {
  return loadTemplate(templateId, options).manifest;
}

export function inspectTemplateDetails(
  templateId: string,
  options?: string | TemplateResolveOptions
): TemplateInspectDetails {
  const loaded = loadTemplate(templateId, options);
  return {
    source: loaded.source,
    dir: loaded.dir,
    guide_path: loaded.guidePath,
    css_path: loaded.cssPath,
    ...(loaded.overrides && loaded.overrides.length > 0 ? { overrides: loaded.overrides } : {}),
    assets: loaded.assets,
    ...loaded.manifest,
  };
}

export function getTemplatePaths(
  options?: string | TemplateResolveOptions
): TemplatePathEntry[] {
  return resolveTemplateRoots(options).map((root) => {
    const exists = fs.existsSync(root.dir);
    let templateCount = 0;
    if (exists) {
      try {
        templateCount = fs
          .readdirSync(root.dir, { withFileTypes: true })
          .filter(
            (e) =>
              e.isDirectory() &&
              !e.name.startsWith(".") &&
              fs.existsSync(path.join(root.dir, e.name, "template.json"))
          ).length;
      } catch {
        templateCount = 0;
      }
    }
    return { ...root, exists, template_count: templateCount };
  });
}

export function scaffoldLocalTemplate(
  options: InitLocalTemplateOptions
): InitLocalTemplateResult {
  return initLocalTemplate(options);
}

export function runTemplateCheck(options: CheckTemplateOptions): TemplateCheckResult {
  return checkTemplate(options);
}

export function extractPptxTemplateInfo(options: {
  pptxPath: string;
  outAssetsDir?: string;
  outPath?: string;
}): PptxInspectReport {
  const report = inspectPptxFile(options.pptxPath, { outAssetsDir: options.outAssetsDir });
  if (options.outPath) {
    const absOut = path.resolve(options.outPath);
    ensureParentDir(absOut);
    fs.writeFileSync(absOut, `${JSON.stringify(report, null, 2)}\n`, "utf-8");
  }
  return report;
}

export function buildTemplateCssFile(options: {
  planPath?: string;
  templateId?: string;
  palettePresetId?: string;
  outPath?: string;
  templatesDir?: string;
  resolveOptions?: TemplateResolveOptions;
}): { css: string; output?: string } {
  const resolveOpts: TemplateResolveOptions | string | undefined = options.templatesDir
    ? options.templatesDir
    : options.resolveOptions;
  let css: string;

  if (options.planPath && (options.templateId || options.palettePresetId)) {
    throw new CliUsageError(
      `--plan cannot be combined with --template or --palette.\nUsage:\n  ${USAGE}`
    );
  }

  if (options.planPath) {
    const raw = fs.readFileSync(path.resolve(options.planPath), "utf-8");
    const plan = DeckPlanSchema.parse(JSON.parse(raw));
    css = renderCssForPlan(plan, resolveOpts);
  } else if (options.templateId) {
    css = renderTemplateCss({
      templateId: options.templateId,
      palettePresetId: options.palettePresetId,
      templatesDir: options.templatesDir,
      resolveOptions: options.resolveOptions,
    });
  } else {
    throw new CliUsageError(`Missing --plan or --template.\nUsage:\n  ${USAGE}`);
  }

  if (options.outPath) {
    const absOut = path.resolve(options.outPath);
    ensureParentDir(absOut);
    fs.writeFileSync(absOut, css, "utf-8");
    return { css, output: options.outPath };
  }
  return { css };
}

export function validatePlanFile(
  planPath: string,
  options?: string | TemplateResolveOptions
): PlanValidationResult {
  const raw = fs.readFileSync(path.resolve(planPath), "utf-8");
  const plan = DeckPlanSchema.parse(JSON.parse(raw));
  return validatePlanAgainstTemplate(plan, options);
}

function parseSourceFlag(args: readonly string[]): TemplateSource | "all" | undefined {
  const raw = getFlag(args, "--source");
  if (!raw) return undefined;
  if (!VALID_SOURCES.has(raw as TemplateSource | "all")) {
    throw new CliUsageError(
      `Invalid --source "${raw}". Expected one of: all, builtin, user, workspace, env, cli.\nUsage:\n  ${USAGE}`
    );
  }
  return raw as TemplateSource | "all";
}

function parseScopeFlag(args: readonly string[]): LocalTemplateScope {
  const raw = getFlag(args, "--scope");
  if (!raw) return "user";
  if (!VALID_SCOPES.has(raw as LocalTemplateScope)) {
    throw new CliUsageError(
      `Invalid --scope "${raw}". Expected "user" or "workspace".\nUsage:\n  ${USAGE}`
    );
  }
  return raw as LocalTemplateScope;
}

function buildCliResolveOptions(args: readonly string[]): TemplateResolveOptions {
  const cliDir = getFlag(args, "--templates-dir");
  const source = parseSourceFlag(args);
  return {
    ...(cliDir ? { cliTemplatesDirs: [cliDir] } : {}),
    ...(source ? { source } : {}),
  };
}

function runCli(): void {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === "--help" || command === "-h") {
    console.log(`Usage:\n  ${USAGE}`);
    return;
  }

  switch (command) {
    case "list": {
      const resolveOptions = buildCliResolveOptions(rest);
      const discovery = discoverTemplatesList(resolveOptions);
      console.log(JSON.stringify(discovery, null, 2));
      return;
    }
    case "inspect": {
      const templateId = requireFlag(rest, "--template", USAGE);
      const resolveOptions = buildCliResolveOptions(rest);
      console.log(JSON.stringify(inspectTemplateDetails(templateId, resolveOptions), null, 2));
      return;
    }
    case "paths": {
      const resolveOptions = buildCliResolveOptions(rest);
      console.log(
        JSON.stringify(
          {
            default_user_dir: getDefaultUserTemplatesDir(),
            default_workspace_dir: getDefaultWorkspaceTemplatesDir(),
            env_var: ENV_TEMPLATES_DIR,
            search_paths: getTemplatePaths(resolveOptions),
          },
          null,
          2
        )
      );
      return;
    }
    case "init": {
      const id = requireFlag(rest, "--id", USAGE);
      const from = getFlag(rest, "--from");
      const scope = parseScopeFlag(rest);
      const targetRootDir = getFlag(rest, "--templates-dir");
      const name = getFlag(rest, "--name");
      const description = getFlag(rest, "--description");
      const force = rest.includes("--force");
      const result = scaffoldLocalTemplate({
        id,
        from,
        scope,
        targetRootDir,
        name,
        description,
        force,
        resolveOptions: targetRootDir ? { cliTemplatesDirs: [targetRootDir] } : undefined,
      });
      console.log(JSON.stringify(result, null, 2));
      return;
    }
    case "check": {
      const templateId = getFlag(rest, "--template");
      const templateDir = getFlag(rest, "--dir");
      const strict = rest.includes("--strict");
      if (templateId && templateDir) {
        throw new CliUsageError(`--template cannot be combined with --dir.\nUsage:\n  ${USAGE}`);
      }
      if (!templateId && !templateDir) {
        throw new CliUsageError(`Missing --template or --dir.\nUsage:\n  ${USAGE}`);
      }
      const resolveOptions = buildCliResolveOptions(rest);
      const result = runTemplateCheck({ templateId, templateDir, strict, resolveOptions });
      console.log(JSON.stringify(result, null, 2));
      if (!result.valid) {
        process.exit(1);
      }
      return;
    }
    case "extract-pptx": {
      const pptxPath = requireFlag(rest, "--pptx", USAGE);
      const outAssetsDir = getFlag(rest, "--out-assets");
      const outPath = getFlag(rest, "--out");
      const report = extractPptxTemplateInfo({ pptxPath, outAssetsDir, outPath });
      console.log(JSON.stringify(report, null, 2));
      return;
    }
    case "css": {
      const planPath = getFlag(rest, "--plan");
      const templateId = getFlag(rest, "--template");
      const palettePresetId = getFlag(rest, "--palette");
      const outPath = getFlag(rest, "--out");
      const resolveOptions = buildCliResolveOptions(rest);
      const result = buildTemplateCssFile({
        planPath,
        templateId,
        palettePresetId,
        outPath,
        resolveOptions,
      });
      if (result.output) {
        console.log(
          JSON.stringify({
            status: "ok",
            output: result.output,
            bytes: Buffer.byteLength(result.css, "utf-8"),
          })
        );
      } else {
        process.stdout.write(result.css);
      }
      return;
    }
    case "validate": {
      const planPath = requireFlag(rest, "--plan", USAGE);
      const resolveOptions = buildCliResolveOptions(rest);
      const result = validatePlanFile(planPath, resolveOptions);
      console.log(JSON.stringify(result, null, 2));
      if (!result.valid) {
        process.exit(1);
      }
      return;
    }
    default:
      throw new CliUsageError(`Unknown subcommand "${command}".\nUsage:\n  ${USAGE}`);
  }
}

if (isDirectExecution(import.meta.url)) {
  try {
    runCli();
  } catch (err: unknown) {
    if (err instanceof CliUsageError) {
      console.error(err.message);
    } else {
      console.error(err instanceof Error ? err.message : err);
    }
    process.exit(1);
  }
}
