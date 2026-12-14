import fs from "node:fs";
import path from "node:path";
import { CliUsageError, ensureDir, getFlag, isDirectExecution } from "./lib/cli.js";

const USAGE = "npx tsx scripts/install-skill.ts [--target .agents/skills/slide-generator]";
const DEFAULT_TARGET = path.join(".agents", "skills", "slide-generator");

const RUNTIME_FILES = ["SKILL.md", "package.json", "tsconfig.json", ".env.example"] as const;
const RUNTIME_DIRS = ["references", "schemas"] as const;
const RUNTIME_SCRIPTS = [
  "fetch-assets.ts",
  "qa-screenshot.ts",
  "extract-dom.ts",
  "compile-pptx.ts",
  "compile-gslides.ts",
] as const;

export interface InstallSkillOptions {
  sourceDir?: string;
  targetDir?: string;
}

export interface InstallSkillResult {
  status: "ok";
  source: string;
  target: string;
  files_copied: number;
}

function copyDirRecursive(srcDir: string, destDir: string): number {
  ensureDir(destDir);
  let count = 0;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      count += copyDirRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
      count++;
    }
  }
  return count;
}

export function installSkill(options: InstallSkillOptions = {}): InstallSkillResult {
  const sourceDir = path.resolve(options.sourceDir ?? process.cwd());
  const targetDir = path.resolve(options.targetDir ?? DEFAULT_TARGET);

  if (sourceDir.toLowerCase() === targetDir.toLowerCase()) {
    throw new Error("Target directory cannot be the same as source directory.");
  }

  // Prevent accidentally targeting an ancestor of sourceDir
  const relFromTarget = path.relative(targetDir, sourceDir);
  if (relFromTarget && !relFromTarget.startsWith("..") && !path.isAbsolute(relFromTarget)) {
    throw new Error("Target directory cannot be an ancestor of the source directory.");
  }

  ensureDir(targetDir);

  let filesCopied = 0;

  for (const fileName of RUNTIME_FILES) {
    const srcPath = path.join(sourceDir, fileName);
    if (!fs.existsSync(srcPath)) {
      throw new Error(`Required skill file missing: ${srcPath}`);
    }
    fs.copyFileSync(srcPath, path.join(targetDir, fileName));
    filesCopied++;
  }

  for (const dirName of RUNTIME_DIRS) {
    const srcPath = path.join(sourceDir, dirName);
    const destPath = path.join(targetDir, dirName);
    fs.rmSync(destPath, { recursive: true, force: true });
    filesCopied += copyDirRecursive(srcPath, destPath);
  }

  // Sync only runtime scripts + scripts/lib (exclude __tests__ and install-skill.ts)
  const destScriptsDir = path.join(targetDir, "scripts");
  fs.rmSync(destScriptsDir, { recursive: true, force: true });
  ensureDir(destScriptsDir);

  filesCopied += copyDirRecursive(
    path.join(sourceDir, "scripts", "lib"),
    path.join(destScriptsDir, "lib")
  );

  for (const scriptName of RUNTIME_SCRIPTS) {
    const srcPath = path.join(sourceDir, "scripts", scriptName);
    fs.copyFileSync(srcPath, path.join(destScriptsDir, scriptName));
    filesCopied++;
  }

  return {
    status: "ok",
    source: sourceDir,
    target: targetDir,
    files_copied: filesCopied,
  };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log(`Usage: ${USAGE}`);
    return;
  }
  const targetDir = getFlag(args, "--target") ?? DEFAULT_TARGET;
  const result = installSkill({ targetDir });
  console.log(JSON.stringify(result, null, 2));
}

if (isDirectExecution(import.meta.url)) {
  try {
    runCli();
  } catch (err: unknown) {
    if (err instanceof CliUsageError) {
      console.error(err.message);
    } else {
      console.error(err);
    }
    process.exit(1);
  }
}
