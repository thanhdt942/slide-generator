import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CliUsageError, ensureDir, getFlag, isDirectExecution } from "./lib/cli.js";

const USAGE =
  "npx tsx scripts/install-skill.ts [--target .agents/skills/slide-generator] [--no-fonts]";
const DEFAULT_TARGET = path.join(".agents", "skills", "slide-generator");
const WINDOWS_USER_FONTS_REG_KEY = "HKCU\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts";

const RUNTIME_FILES = ["SKILL.md", "package.json", "tsconfig.json", ".env.example"] as const;
const RUNTIME_DIRS = ["references", "schemas"] as const;
const RUNTIME_SCRIPTS = [
  "templates.ts",
  "fetch-assets.ts",
  "qa-screenshot.ts",
  "extract-dom.ts",
  "compile-pptx.ts",
  "compile-html.ts",
  "compile-pdf.ts",
  "compile-gslides.ts",
  "build.ts",
] as const;
const FONT_EXTENSIONS = new Set([".ttf", ".otf"]);

export interface WindowsFontRegistryEntry {
  valueName: string;
  filePath: string;
}

export interface InstallSkillOptions {
  sourceDir?: string;
  targetDir?: string;
  installFonts?: boolean;
  fontsTargetDir?: string;
  registerWindowsFont?: (entry: WindowsFontRegistryEntry) => void;
}

export interface InstallSkillResult {
  status: "ok";
  source: string;
  target: string;
  files_copied: number;
  fonts_installed: number;
  fonts_registered: number;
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

function decodeUtf16Be(buf: Buffer): string {
  const len = buf.length - (buf.length % 2);
  let out = "";
  for (let i = 0; i < len; i += 2) {
    out += String.fromCharCode(buf.readUInt16BE(i));
  }
  return out.replace(/\0/g, "").trim();
}

function humanizeFontFileName(filePath: string): string {
  const stem = path
    .basename(filePath, path.extname(filePath))
    .replace(/\[[^\]]*\]/g, "")
    .replace(/[-_]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();
  return stem || "Custom Font";
}

/**
 * Zero-dependency OpenType/TrueType `name` table reader returning Full Font Name (nameID 4),
 * falling back to a humanized filename stem if the table is unavailable.
 */
export function readFontFullName(buffer: Buffer, fallbackFilePath: string = "font.ttf"): string {
  try {
    if (buffer.length < 12) return humanizeFontFileName(fallbackFilePath);
    const sfntVersion = buffer.readUInt32BE(0);
    const validSfnt =
      sfntVersion === 0x00010000 || // TrueType
      sfntVersion === 0x4f54544f || // OTTO (CFF OpenType)
      sfntVersion === 0x74727565 || // true
      sfntVersion === 0x74797031; // typ1
    if (!validSfnt) return humanizeFontFileName(fallbackFilePath);

    const numTables = buffer.readUInt16BE(4);
    let nameTableOffset = -1;
    let nameTableLength = 0;
    for (let i = 0; i < numTables; i++) {
      const recOffset = 12 + i * 16;
      if (recOffset + 16 > buffer.length) break;
      const tag = buffer.subarray(recOffset, recOffset + 4).toString("ascii");
      if (tag === "name") {
        nameTableOffset = buffer.readUInt32BE(recOffset + 8);
        nameTableLength = buffer.readUInt32BE(recOffset + 12);
        break;
      }
    }
    if (nameTableOffset < 0 || nameTableOffset + 6 > buffer.length) {
      return humanizeFontFileName(fallbackFilePath);
    }

    const count = buffer.readUInt16BE(nameTableOffset + 2);
    const stringOffset = buffer.readUInt16BE(nameTableOffset + 4);
    const storageBase = nameTableOffset + stringOffset;
    const tableEnd = Math.min(buffer.length, nameTableOffset + Math.max(6, nameTableLength));

    let bestScore = -1;
    let bestName: string | null = null;

    for (let i = 0; i < count; i++) {
      const nrOffset = nameTableOffset + 6 + i * 12;
      if (nrOffset + 12 > tableEnd) break;
      const platformID = buffer.readUInt16BE(nrOffset);
      const encodingID = buffer.readUInt16BE(nrOffset + 2);
      const languageID = buffer.readUInt16BE(nrOffset + 4);
      const nameID = buffer.readUInt16BE(nrOffset + 6);
      const length = buffer.readUInt16BE(nrOffset + 8);
      const offset = buffer.readUInt16BE(nrOffset + 10);

      if (nameID !== 4 || length === 0) continue;
      const strStart = storageBase + offset;
      const strEnd = strStart + length;
      if (strEnd > tableEnd) continue;

      let decoded = "";
      let score = 0;
      if (platformID === 3 && (encodingID === 1 || encodingID === 10)) {
        decoded = decodeUtf16Be(buffer.subarray(strStart, strEnd));
        score = languageID === 0x0409 ? 100 : 80;
      } else if (platformID === 0) {
        decoded = decodeUtf16Be(buffer.subarray(strStart, strEnd));
        score = 60;
      } else if (platformID === 1 && encodingID === 0) {
        decoded = buffer.subarray(strStart, strEnd).toString("latin1").replace(/\0/g, "").trim();
        score = languageID === 0 ? 50 : 40;
      }

      if (decoded && score > bestScore) {
        bestScore = score;
        bestName = decoded;
      }
    }

    return bestName || humanizeFontFileName(fallbackFilePath);
  } catch {
    return humanizeFontFileName(fallbackFilePath);
  }
}

export function buildWindowsFontRegistryEntry(
  fontFilePath: string,
  buffer?: Buffer
): WindowsFontRegistryEntry {
  const absPath = path.resolve(fontFilePath);
  const ext = path.extname(absPath).toLowerCase();
  const suffix = ext === ".otf" ? "(OpenType)" : "(TrueType)";
  const fontBuf = buffer ?? fs.readFileSync(absPath);
  const fullName = readFontFullName(fontBuf, absPath);
  return {
    valueName: `${fullName} ${suffix}`,
    filePath: absPath,
  };
}

function defaultRegisterWindowsFont(entry: WindowsFontRegistryEntry): void {
  execFileSync(
    "reg.exe",
    [
      "add",
      WINDOWS_USER_FONTS_REG_KEY,
      "/v",
      entry.valueName,
      "/t",
      "REG_SZ",
      "/d",
      entry.filePath,
      "/f",
    ],
    { stdio: "ignore" }
  );
}

export function registerWindowsUserFonts(
  fontFilePaths: readonly string[],
  registerFn: (entry: WindowsFontRegistryEntry) => void = defaultRegisterWindowsFont
): number {
  let registered = 0;
  let failed = 0;
  const usedNames = new Set<string>();

  for (const fontPath of fontFilePaths) {
    const baseEntry = buildWindowsFontRegistryEntry(fontPath);
    let valueName = baseEntry.valueName;
    if (usedNames.has(valueName.toLowerCase())) {
      const stem = path.basename(fontPath, path.extname(fontPath));
      const suffixMatch = valueName.match(/\s(\((?:TrueType|OpenType)\))$/);
      const suffix = suffixMatch ? suffixMatch[1] : "(TrueType)";
      const namePart = suffixMatch ? valueName.slice(0, suffixMatch.index) : valueName;
      valueName = `${namePart} [${stem}] ${suffix}`;
    }
    usedNames.add(valueName.toLowerCase());

    try {
      registerFn({ valueName, filePath: baseEntry.filePath });
      registered++;
    } catch {
      failed++;
    }
  }

  if (failed > 0) {
    console.warn(
      `[install-skill] Warning: could not register ${failed} font(s) in ${WINDOWS_USER_FONTS_REG_KEY}. Install fonts manually if PowerPoint does not list them.`
    );
  }
  return registered;
}

function copyFontsRecursive(srcDir: string, destDir: string): string[] {
  ensureDir(destDir);
  const copied: string[] = [];
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copied.push(...copyFontsRecursive(srcPath, destPath));
    } else if (
      entry.isFile() &&
      FONT_EXTENSIONS.has(path.extname(entry.name).toLowerCase())
    ) {
      fs.copyFileSync(srcPath, destPath);
      copied.push(destPath);
    }
  }
  return copied;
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
  let fontsRegistered = 0;
  let fontsDir: string | null = null;
  const shouldInstallFonts = options.installFonts ?? true;
  const srcFontsDir = path.join(sourceDir, "assets", "fonts");

  if (shouldInstallFonts && fs.existsSync(srcFontsDir)) {
    const destFontsDir = path.resolve(
      options.fontsTargetDir ?? getDefaultSystemFontsDir()
    );
    const installedFontPaths = copyFontsRecursive(srcFontsDir, destFontsDir);
    fontsInstalled = installedFontPaths.length;
    fontsDir = destFontsDir;
    if (fontsInstalled > 0) {
      if (options.registerWindowsFont) {
        fontsRegistered = registerWindowsUserFonts(
          installedFontPaths,
          options.registerWindowsFont
        );
      } else if (!options.fontsTargetDir) {
        if (process.platform === "win32") {
          fontsRegistered = registerWindowsUserFonts(installedFontPaths);
        } else {
          refreshLinuxFontCache(destFontsDir);
        }
      }
    }
  }

  return {
    status: "ok",
    source: sourceDir,
    target: targetDir,
    files_copied: filesCopied,
    fonts_installed: fontsInstalled,
    fonts_registered: fontsRegistered,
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
