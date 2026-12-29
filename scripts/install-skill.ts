import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CliUsageError, ensureDir, getFlag, isDirectExecution } from "./lib/cli.js";

const USAGE =
  "npx tsx scripts/install-skill.ts [--target .agents/skills/slide-generator] [--no-fonts]";
const DEFAULT_TARGET = path.join(".agents", "skills", "slide-generator");

const RUNTIME_FILES = ["SKILL.md", "package.json", "tsconfig.json", ".env.example"] as const;
const RUNTIME_DIRS = ["references", "schemas"] as const;
const RUNTIME_SCRIPTS = [
  "templates.ts",
  "fetch-assets.ts",
  "qa-screenshot.ts",
  "extract-dom.ts",
  "compile-pptx.ts",
  "compile-html.ts",
  "compile-gslides.ts",
] as const;
const FONT_EXTENSIONS = new Set([".ttf", ".otf"]);

export interface InstallSkillOptions {
  sourceDir?: string;
  targetDir?: string;
  installFonts?: boolean;
  fontsTargetDir?: string;
}

export interface InstallSkillResult {
  status: "ok";
  source: string;
  target: string;
  files_copied: number;
  fonts_installed: number;
  fonts_dir: string | null;
}

function getDefaultSystemFontsDir(): string {
  if (process.platform === "darwin") {
    return path.join(os.homedir(), "Library", "Fonts", "slide-generator");
  }
  if (process.platform === "win32") {
    const localAppData =
      process.env.LOCALAPPDATA ?? path.join(os.homedir(), "AppData", "Local");
    return path.join(localAppData, "Microsoft", "Windows", "Fonts");
  }
  return path.join(os.homedir(), ".local", "share", "fonts", "slide-generator");
}

function copyFontsRecursive(srcDir: string, destDir: string): number {
  ensureDir(destDir);
  let count = 0;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      count += copyFontsRecursive(srcPath, destPath);
    } else if (
      entry.isFile() &&
      FONT_EXTENSIONS.has(path.extname(entry.name).toLowerCase())
    ) {
      fs.copyFileSync(srcPath, destPath);
      count++;
    }
  }
  return count;
}

function refreshLinuxFontCache(fontsDir: string): void {
  if (process.platform !== "linux") return;
  try {
    execFileSync("fc-cache", ["-f", fontsDir], { stdio: "ignore" });
  } catch {
    console.warn(
      `[install-skill] Warning: could not run fc-cache for ${fontsDir}. Run "fc-cache -f" manually if fonts do not appear.`
    );
  }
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

  // Copy only runtime template packages (README.md + dirs containing template.json), excluding standalone gallery HTML previews
  const srcTemplatesDir = path.join(sourceDir, "templates");
  const destTemplatesDir = path.join(targetDir, "templates");
  fs.rmSync(destTemplatesDir, { recursive: true, force: true });
  ensureDir(destTemplatesDir);
  for (const entry of fs.readdirSync(srcTemplatesDir, { withFileTypes: true })) {
    const srcPath = path.join(srcTemplatesDir, entry.name);
    const destPath = path.join(destTemplatesDir, entry.name);
    if (entry.isFile() && entry.name === "README.md") {
      fs.copyFileSync(srcPath, destPath);
      filesCopied++;
    } else if (entry.isDirectory() && fs.existsSync(path.join(srcPath, "template.json"))) {
      filesCopied += copyDirRecursive(srcPath, destPath);
    }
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

  let fontsInstalled = 0;
  let fontsDir: string | null = null;
  const shouldInstallFonts = options.installFonts ?? true;
  const srcFontsDir = path.join(sourceDir, "assets", "fonts");

  if (shouldInstallFonts && fs.existsSync(srcFontsDir)) {
    const destFontsDir = path.resolve(
      options.fontsTargetDir ?? getDefaultSystemFontsDir()
    );
    fontsInstalled = copyFontsRecursive(srcFontsDir, destFontsDir);
    fontsDir = destFontsDir;
    if (fontsInstalled > 0 && !options.fontsTargetDir) {
      refreshLinuxFontCache(destFontsDir);
    }
  }

  return {
    status: "ok",
    source: sourceDir,
    target: targetDir,
    files_copied: filesCopied,
    fonts_installed: fontsInstalled,
    fonts_dir: fontsDir,
  };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log(`Usage: ${USAGE}`);
    return;
  }
  const targetDir = getFlag(args, "--target") ?? DEFAULT_TARGET;
  const installFonts = !args.includes("--no-fonts");
  const result = installSkill({ targetDir, installFonts });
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
