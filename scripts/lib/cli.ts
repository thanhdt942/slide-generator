import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export class CliUsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CliUsageError";
  }
}

export function getFlag(args: readonly string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) {
    return undefined;
  }
  const value = args[idx + 1];
  if (value.startsWith("--")) {
    return undefined;
  }
  return value;
}

export function requireFlag(args: readonly string[], flag: string, usage: string): string {
  const value = getFlag(args, flag);
  if (!value) {
    throw new CliUsageError(`Missing required argument ${flag}.\nUsage: ${usage}`);
  }
  return value;
}

function resolveCanonicalPath(targetPath: string): string {
  try {
    return fs.realpathSync(targetPath);
  } catch {
    return path.resolve(targetPath);
  }
}

export function isDirectExecution(
  importMetaUrl: string,
  argv1: string | undefined = process.argv[1]
): boolean {
  if (!argv1) return false;
  const currentFile = resolveCanonicalPath(fileURLToPath(importMetaUrl));
  const invokedFile = resolveCanonicalPath(argv1);
  if (process.platform === "win32") {
    return currentFile.toLowerCase() === invokedFile.toLowerCase();
  }
  return currentFile === invokedFile;
}

export function ensureDir(dirPath: string): void {
  fs.mkdirSync(dirPath, { recursive: true });
}

export function ensureParentDir(filePath: string): void {
  ensureDir(path.dirname(path.resolve(filePath)));
}
