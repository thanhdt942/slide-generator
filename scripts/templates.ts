import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_TEMPLATES_DIR,
  listTemplates,
  loadTemplate,
  renderCssForPlan,
  renderTemplateCss,
  validatePlanAgainstTemplate,
  type PlanValidationResult,
  type TemplateSummary,
} from "./lib/templates.js";
import { DeckPlanSchema, type TemplateManifest } from "./lib/schemas.js";
import {
  CliUsageError,
  ensureParentDir,
  getFlag,
  isDirectExecution,
  requireFlag,
} from "./lib/cli.js";

const USAGE = [
  "npx tsx scripts/templates.ts list",
  "npx tsx scripts/templates.ts inspect --template <id>",
  "npx tsx scripts/templates.ts css (--plan <plan.json> | --template <id> [--palette <preset>]) [--out <style.css>]",
  "npx tsx scripts/templates.ts validate --plan <plan.json>",
].join("\n  ");

export function getTemplatesList(templatesDir: string = DEFAULT_TEMPLATES_DIR): TemplateSummary[] {
  return listTemplates(templatesDir);
}

export function inspectTemplate(
  templateId: string,
  templatesDir: string = DEFAULT_TEMPLATES_DIR
): TemplateManifest {
  return loadTemplate(templateId, templatesDir).manifest;
}

export function buildTemplateCssFile(options: {
  planPath?: string;
  templateId?: string;
  palettePresetId?: string;
  outPath?: string;
  templatesDir?: string;
}): { css: string; output?: string } {
  const templatesDir = options.templatesDir ?? DEFAULT_TEMPLATES_DIR;
  let css: string;

  if (options.planPath && (options.templateId || options.palettePresetId)) {
    throw new CliUsageError(
      `--plan cannot be combined with --template or --palette.\nUsage:\n  ${USAGE}`
    );
  }

  if (options.planPath) {
    const raw = fs.readFileSync(path.resolve(options.planPath), "utf-8");
    const plan = DeckPlanSchema.parse(JSON.parse(raw));
    css = renderCssForPlan(plan, templatesDir);
  } else if (options.templateId) {
    css = renderTemplateCss({
      templateId: options.templateId,
      palettePresetId: options.palettePresetId,
      templatesDir,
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
  templatesDir: string = DEFAULT_TEMPLATES_DIR
): PlanValidationResult {
  const raw = fs.readFileSync(path.resolve(planPath), "utf-8");
  const plan = DeckPlanSchema.parse(JSON.parse(raw));
  return validatePlanAgainstTemplate(plan, templatesDir);
}

function runCli(): void {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === "--help" || command === "-h") {
    console.log(`Usage:\n  ${USAGE}`);
    return;
  }

  switch (command) {
    case "list": {
      console.log(JSON.stringify({ templates: getTemplatesList() }, null, 2));
      return;
    }
    case "inspect": {
      const templateId = requireFlag(rest, "--template", USAGE);
      console.log(JSON.stringify(inspectTemplate(templateId), null, 2));
      return;
    }
    case "css": {
      const planPath = getFlag(rest, "--plan");
      const templateId = getFlag(rest, "--template");
      const palettePresetId = getFlag(rest, "--palette");
      const outPath = getFlag(rest, "--out");
      const result = buildTemplateCssFile({ planPath, templateId, palettePresetId, outPath });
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
      const result = validatePlanFile(planPath);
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
