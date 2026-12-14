import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, type Browser, type Page } from "playwright";

export const SLIDE_VIEWPORT = { width: 1280, height: 720 } as const;
export const SLIDE_DEVICE_SCALE_FACTOR = 2;
const DEFAULT_ASSET_WAIT_TIMEOUT_MS = 5000;

export async function waitForPageAssets(
  page: Page,
  timeoutMs: number = DEFAULT_ASSET_WAIT_TIMEOUT_MS
): Promise<void> {
  await page.evaluate(async (limitMs: number) => {
    const timeout = new Promise<void>((resolve) => setTimeout(resolve, limitMs));
    const fontsReady = document.fonts
      ? document.fonts.ready.then(() => undefined)
      : Promise.resolve();
    const imagesReady = Promise.all(
      Array.from(document.images).map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise<void>((resolve) => {
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        });
      })
    ).then(() => undefined);

    await Promise.race([Promise.all([fontsReady, imagesReady]), timeout]);
  }, timeoutMs);
}

export async function withSlidesPage<T>(
  htmlPath: string,
  fn: (page: Page) => Promise<T>
): Promise<T> {
  const absHtmlPath = path.resolve(htmlPath);
  if (!fs.existsSync(absHtmlPath)) {
    throw new Error(`Input HTML file not found: ${absHtmlPath}`);
  }
  fs.accessSync(absHtmlPath, fs.constants.R_OK);

  const browser: Browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      viewport: SLIDE_VIEWPORT,
      deviceScaleFactor: SLIDE_DEVICE_SCALE_FACTOR,
    });
    const page = await context.newPage();
    await page.goto(pathToFileURL(absHtmlPath).href, { waitUntil: "load" });
    await waitForPageAssets(page);
    return await fn(page);
  } finally {
    await browser.close();
  }
}
