import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  cleanHex,
  contrastRatio,
  cssColorToHex,
  cssColorToHexWithAlpha,
  hexToRgbFloat,
  mixHex,
  parseCssColor,
  pickContrastColor,
  relativeLuminance,
} from "../lib/colors.js";
import { computeBufferedTextRect, normalizeRotationDeg } from "../lib/geometry.js";
import { CliUsageError, getFlag, requireFlag } from "../lib/cli.js";
import {
  DeckPlanSchema,
  LayoutIRSchema,
  LineNodeSchema,
  TableNodeSchema,
  TemplateManifestSchema,
  type LayoutIR,
} from "../lib/schemas.js";
import { fetchAssets, fetchAssetsForPlan } from "../fetch-assets.js";
import {
  buildWindowsFontRegistryEntry,
  installSkill,
  readFontFullName,
  type WindowsFontRegistryEntry,
} from "../install-skill.js";
import {
  DEFAULT_TEMPLATES_DIR,
  checkTemplate,
  discoverTemplates,
  getDefaultUserTemplatesDir,
  getDefaultWorkspaceTemplatesDir,
  initLocalTemplate,
  listTemplateAssets,
  listTemplates,
  loadTemplate,
  renderCssForPlan,
  renderTemplateCss,
  resolvePalette,
  resolveTemplateRoots,
  rewriteTemplateAssetUrls,
  validatePlanAgainstTemplate,
} from "../lib/templates.js";
import { inspectPptxFile, readZipEntries } from "../lib/pptx-inspect.js";
import {
  buildTemplateCssFile,
  discoverTemplatesList,
  extractPptxTemplateInfo,
  getTemplatePaths,
  getTemplatesList,
  inspectTemplate,
  inspectTemplateDetails,
  runTemplateCheck,
  scaffoldLocalTemplate,
  validatePlanFile,
} from "../templates.js";
import { parseSlideFilter, runQaScreenshot, runQaScreenshotOnPage } from "../qa-screenshot.js";
import { withSlidesPage } from "../lib/browser.js";
import { extractDom, extractDomOnPage } from "../extract-dom.js";
import { PX_TO_IN, PX_TO_PT, compilePptx, compilePptxFromIR } from "../compile-pptx.js";
import {
  buildPresentationHtml,
  compileHtml,
  extractSlidesFromDeckHtml,
} from "../compile-html.js";
import { compilePdf, compilePdfOnPage } from "../compile-pdf.js";
import { buildDeck, parseFormatsFlag } from "../build.js";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import {
  MAX_BATCH_REQUESTS,
  buildPresentationRequests,
  buildSpeakerNotesRequests,
  chunkRequests,
  compileGslides,
  pxToEmu,
  pxToPt,
  type DriveApiSubset,
  type SlidesApiSubset,
} from "../compile-gslides.js";

const BUILTIN_ONLY = { source: "builtin" } as const;

const TINY_PNG_DATA_URI =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

let pngProbeSeq = 0;

async function samplePngPixels(
  tmpRoot: string,
  pngPath: string,
  coords: Array<{ fx: number; fy: number }>
): Promise<number[][]> {
  const probePath = path.join(tmpRoot, `probe_${++pngProbeSeq}_${path.basename(pngPath)}.html`);
  const b64 = fs.readFileSync(pngPath).toString("base64");
  fs.writeFileSync(
    probePath,
    `<!DOCTYPE html><html><body><img id="p" src="data:image/png;base64,${b64}" /></body></html>`,
    "utf-8"
  );
  try {
    return await withSlidesPage(probePath, async (page) =>
      page.evaluate((points: Array<{ fx: number; fy: number }>) => {
        const img = document.getElementById("p") as HTMLImageElement;
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext("2d")!;
        ctx.drawImage(img, 0, 0);
        return points.map(({ fx, fy }) => {
          const px = Math.min(c.width - 1, Math.max(0, Math.floor(c.width * fx)));
          const py = Math.min(c.height - 1, Math.max(0, Math.floor(c.height * fy)));
          return Array.from(ctx.getImageData(px, py, 1, 1).data);
        });
      }, coords)
    );
  } finally {
    fs.rmSync(probePath, { force: true });
  }
}

test("colors.ts parses CSS rgb/rgba/space/hex and converts to hex & Google RGB float", () => {
  assert.deepEqual(parseCssColor("rgb(15, 23, 42)"), { r: 15, g: 23, b: 42, a: 1 });
  assert.deepEqual(parseCssColor("rgba(37, 99, 235, 0.5)"), { r: 37, g: 99, b: 235, a: 0.5 });
  assert.deepEqual(parseCssColor("rgb(15 23 42 / 0)"), { r: 15, g: 23, b: 42, a: 0 });
  assert.equal(cssColorToHex("rgba(0, 0, 0, 0)"), null);
  assert.equal(cssColorToHex("transparent"), null);
  assert.equal(cssColorToHex("rgb(37, 99, 235)"), "#2563EB");
  assert.equal(cleanHex("#0f172a"), "0F172A");
  assert.equal(cleanHex("#fff"), "FFFFFF");
  assert.deepEqual(hexToRgbFloat("#FF0000"), { red: 1, green: 0, blue: 0 });
  assert.throws(() => cleanHex("not-a-color"), /Invalid hex color/);
  assert.equal(mixHex("#000000", "#FFFFFF", 0.5), "#808080");
  assert.equal(mixHex("#1B144B", "#FFFFFF", 1), "#1B144B");
  assert.equal(mixHex("#1B144B", "#FFFFFF", 0), "#FFFFFF");
  assert.equal(mixHex("#EE7621", "#FFFFFF", 0.2), "#FCE4D3");
  assert.throws(() => mixHex("#000000", "#FFFFFF", Number.NaN), RangeError);
  assert.throws(() => mixHex("#000000", "#FFFFFF", Number.POSITIVE_INFINITY), RangeError);
});

test("cli.ts parses flags safely without returning argv[0] when missing", () => {
  const args = ["--plan", "a.json", "--out"];
  assert.equal(getFlag(args, "--plan"), "a.json");
  assert.equal(getFlag(args, "--missing"), undefined);
  assert.equal(getFlag(args, "--out"), undefined);
  assert.equal(getFlag(["--plan", "--out", "b.json"], "--plan"), undefined);
  assert.throws(() => requireFlag(args, "--out", "usage"), CliUsageError);
});

test("fetchAssetsForPlan falls back gracefully without UNSPLASH_ACCESS_KEY", async () => {
  const plan = DeckPlanSchema.parse(
    JSON.parse(fs.readFileSync(path.resolve("fixtures/sample_plan.json"), "utf-8"))
  );
  const manifest = await fetchAssetsForPlan(plan, { unsplashAccessKey: "" });
  assert.equal(manifest.assets.length, 1);
  assert.equal(manifest.assets[0].status, "failed");
  if (manifest.assets[0].status === "failed") {
    assert.match(manifest.assets[0].reason, /UNSPLASH_ACCESS_KEY/);
  }
});

test("fetchAssetsForPlan verifies HTTP 200 candidates, handles 405->GET fallback, and passes AbortSignal", async () => {
  const plan = DeckPlanSchema.parse(
    JSON.parse(fs.readFileSync(path.resolve("fixtures/sample_plan.json"), "utf-8"))
  );

  let sawAbortSignal = false;
  let sawGetFallback = false;

  const mockFetch: typeof fetch = async (input, init) => {
    if (init?.signal) sawAbortSignal = true;
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.startsWith("https://api.unsplash.com/search/photos")) {
      return new Response(
        JSON.stringify({
          results: [
            {
              urls: { regular: "https://images.example.com/broken.jpg" },
              alt_description: "Broken photo",
            },
            {
              urls: { regular: "https://images.example.com/no-head.jpg" },
              alt_description: "Clean workflow",
              user: { name: "Ada Lovelace" },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }
    if (url === "https://images.example.com/broken.jpg" && init?.method === "HEAD") {
      return new Response(null, { status: 404 });
    }
    if (url === "https://images.example.com/no-head.jpg" && init?.method === "HEAD") {
      return new Response(null, { status: 405 });
    }
    if (url === "https://images.example.com/no-head.jpg" && init?.method === "GET") {
      sawGetFallback = true;
      return new Response("ok", { status: 200 });
    }
    return new Response(null, { status: 500 });
  };

  const manifest = await fetchAssetsForPlan(plan, {
    unsplashAccessKey: "test-key",
    fetchImpl: mockFetch,
    timeoutMs: 2500,
  });

  assert.equal(sawAbortSignal, true);
  assert.equal(sawGetFallback, true);
  assert.equal(manifest.assets.length, 1);
  assert.equal(manifest.assets[0].status, "ok");
  if (manifest.assets[0].status === "ok") {
    assert.equal(manifest.assets[0].url, "https://images.example.com/no-head.jpg");
    assert.equal(manifest.assets[0].credit, "Photo by Ada Lovelace on Unsplash");
  }
});

test("compile-gslides converts EMU accurately, chunks <= 300 requests, and builds all node types", () => {
  assert.equal(pxToEmu(1280), 9144000);
  assert.equal(pxToEmu(720), 5143500);
  assert.equal(pxToPt(32), 18);
  assert.equal(PX_TO_IN, 1 / 96);
  assert.equal(PX_TO_PT, 0.75);

  const dummy = Array.from({ length: 650 }, (_, i) => i);
  const chunks = chunkRequests(dummy);
  assert.deepEqual(
    chunks.map((c) => c.length),
    [MAX_BATCH_REQUESTS, MAX_BATCH_REQUESTS, 50]
  );

  const sampleIr: LayoutIR = LayoutIRSchema.parse({
    canvas: { width_px: 1280, height_px: 720 },
    slides: [
      {
        index: 1,
        background_color: "#0F172A",
        elements: [
          {
            id: "s1_n1",
            type: "shape",
            z_index: 1,
            x: 64,
            y: 48,
            w: 240,
            h: 40,
            fill_color: "#2563EB",
            border_color: null,
            border_width_px: 0,
            border_radius_px: 12,
          },
          {
            id: "s1_n2",
            type: "text",
            z_index: 2,
            x: 64,
            y: 120,
            w: 800,
            h: 80,
            text: "Sample Heading",
            font_family: "Inter",
            font_size_px: 40,
            font_weight: 700,
            color: "#F8FAFC",
            align: "LEFT",
            line_height_px: 48,
          },
          {
            id: "s1_n3",
            type: "image",
            z_index: 3,
            x: 64,
            y: 220,
            w: 300,
            h: 200,
            src: "C:/local/raster.png",
            object_fit: "contain",
          },
          {
            id: "s1_n4",
            type: "table",
            z_index: 4,
            x: 400,
            y: 220,
            w: 600,
            h: 200,
            rows: 2,
            cols: 2,
            cells: [
              {
                row: 0,
                col: 0,
                text: "Column A",
                fill_color: "#2563EB",
                text_color: "#FFFFFF",
                font_size_px: 18,
                bold: true,
              },
              {
                row: 1,
                col: 0,
                text: "Value",
                fill_color: "#FFFFFF",
                text_color: "#0F172A",
                font_size_px: 18,
                bold: false,
              },
            ],
          },
        ],
      },
    ],
  });

  const urlMap = new Map([["C:/local/raster.png", "https://drive.google.com/uc?id=fake123"]]);
  const requests = buildPresentationRequests(sampleIr, urlMap, "initial_blank_id");

  assert.ok(requests.some((r) => r.createSlide?.objectId === "slide_001"));
  assert.ok(requests.some((r) => r.updatePageProperties?.objectId === "slide_001"));
  assert.ok(requests.some((r) => r.createShape?.shapeType === "ROUND_RECTANGLE"));
  assert.ok(requests.some((r) => r.insertText?.text === "Sample Heading"));
  assert.ok(
    requests.some((r) => r.createImage?.url === "https://drive.google.com/uc?id=fake123")
  );
  assert.ok(requests.some((r) => r.createTable?.rows === 2 && r.createTable?.columns === 2));
  assert.ok(requests.some((r) => r.deleteObject?.objectId === "initial_blank_id"));
});

test("compileGslides cleans up partial Drive uploads on mid-loop failure and supports data: URIs", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-gslides-"));
  try {
    const irPath = path.join(tmpRoot, "ir.json");
    const pngFile = path.join(tmpRoot, "local.png");
    fs.writeFileSync(pngFile, Buffer.from(TINY_PNG_DATA_URI.split(",")[1], "base64"));

    const ir: LayoutIR = LayoutIRSchema.parse({
      canvas: { width_px: 1280, height_px: 720 },
      slides: [
        {
          index: 1,
          background_color: "#FFFFFF",
          elements: [
            {
              id: "img1",
              type: "image",
              z_index: 1,
              x: 0,
              y: 0,
              w: 100,
              h: 100,
              src: TINY_PNG_DATA_URI,
              object_fit: "contain",
            },
            {
              id: "img2",
              type: "image",
              z_index: 2,
              x: 120,
              y: 0,
              w: 100,
              h: 100,
              src: pngFile,
              object_fit: "contain",
            },
          ],
        },
      ],
    });
    fs.writeFileSync(irPath, JSON.stringify(ir), "utf-8");

    // Case 1: Fail on 2nd Drive upload -> 1st Drive file must still be deleted in finally
    const deletedOnFailure: string[] = [];
    const uploadedMimes: string[] = [];
    let uploadAttempt = 0;

    const failingDriveApi: DriveApiSubset = {
      files: {
        async create(params) {
          uploadAttempt++;
          uploadedMimes.push(params.media.mimeType);
          if (uploadAttempt === 1) {
            return { data: { id: "temp_file_1" } };
          }
          throw new Error("Simulated Drive quota error");
        },
        async delete({ fileId }) {
          deletedOnFailure.push(fileId);
        },
      },
      permissions: {
        async create() {
          return {};
        },
      },
    };

    const noopSlidesApi: SlidesApiSubset = {
      presentations: {
        async create() {
          return { data: { presentationId: "pres_1", slides: [{ objectId: "init_1" }] } };
        },
        async batchUpdate() {
          return {};
        },
      },
    };

    await assert.rejects(
      () =>
        compileGslides({
          irPath,
          title: "Failure Cleanup Test",
          clients: { slidesApi: noopSlidesApi, driveApi: failingDriveApi },
        }),
      /Simulated Drive quota error/
    );
    assert.deepEqual(uploadedMimes, ["image/png", "image/png"]);
    assert.deepEqual(deletedOnFailure, ["temp_file_1"]);

    // Case 2: Both uploads succeed -> presentation created and both temp Drive files deleted
    const deletedOnSuccess: string[] = [];
    let counter = 0;
    const succeedingDriveApi: DriveApiSubset = {
      files: {
        async create() {
          counter++;
          return { data: { id: `temp_ok_${counter}` } };
        },
        async delete({ fileId }) {
          deletedOnSuccess.push(fileId);
        },
      },
      permissions: {
        async create() {
          return {};
        },
      },
    };

    const res = await compileGslides({
      irPath,
      title: "Success Cleanup Test",
      clients: { slidesApi: noopSlidesApi, driveApi: succeedingDriveApi },
    });
    assert.equal(res.status, "ok");
    assert.equal(res.presentation_id, "pres_1");
    assert.deepEqual(deletedOnSuccess, ["temp_ok_1", "temp_ok_2"]);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("all 7 CLI scripts export pure/reusable functions for MCP integration", () => {
  assert.equal(typeof fetchAssets, "function");
  assert.equal(typeof runQaScreenshot, "function");
  assert.equal(typeof runQaScreenshotOnPage, "function");
  assert.equal(typeof parseSlideFilter, "function");
  assert.equal(typeof extractDom, "function");
  assert.equal(typeof extractDomOnPage, "function");
  assert.equal(typeof compilePptx, "function");
  assert.equal(typeof compilePptxFromIR, "function");
  assert.equal(typeof compileHtml, "function");
  assert.equal(typeof buildPresentationHtml, "function");
  assert.equal(typeof extractSlidesFromDeckHtml, "function");
  assert.equal(typeof compilePdf, "function");
  assert.equal(typeof compilePdfOnPage, "function");
  assert.equal(typeof buildDeck, "function");
  assert.equal(typeof parseFormatsFlag, "function");
  assert.equal(typeof compileGslides, "function");
  assert.equal(typeof getTemplatesList, "function");
  assert.equal(typeof inspectTemplate, "function");
  assert.equal(typeof buildTemplateCssFile, "function");
  assert.equal(typeof validatePlanFile, "function");
});

test("schemas/ directory contains valid JSON Schema files and DeckPlanSchema rejects empty plans", () => {
  const expectedFiles = [
    "plan.schema.json",
    "assets.schema.json",
    "qa-report.schema.json",
    "layout-ir.schema.json",
    "template.schema.json",
  ];
  for (const file of expectedFiles) {
    const fullPath = path.resolve("schemas", file);
    assert.ok(fs.existsSync(fullPath), `Missing schema file: ${file}`);
    const parsed = JSON.parse(fs.readFileSync(fullPath, "utf-8")) as { $schema?: string };
    assert.equal(parsed.$schema, "https://json-schema.org/draft/2020-12/schema");
  }

  const validPlan = JSON.parse(fs.readFileSync(path.resolve("fixtures/sample_plan.json"), "utf-8"));
  assert.throws(() => DeckPlanSchema.parse({ ...validPlan, slides: [] }));
  assert.throws(() =>
    DeckPlanSchema.parse({ ...validPlan, meta: { ...validPlan.meta, title: "" } })
  );
});

test("skill suite is authored in English, SKILL.md links resolve, and schema language defaults match", () => {
  const skillMd = fs.readFileSync(path.resolve("SKILL.md"), "utf-8");
  const frontmatterMatch = skillMd.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  assert.ok(frontmatterMatch, "SKILL.md must begin with valid YAML frontmatter");
  assert.match(frontmatterMatch[1], /^name:\s*slide-generator$/m);
  assert.match(frontmatterMatch[1], /^description:\s*\S+/m);

  // Every concrete reference, schema, and script path cited in SKILL.md must exist
  const refPaths = new Set(
    Array.from(
      skillMd.matchAll(/\b((?:references|schemas|scripts|templates)\/[a-zA-Z0-9._/-]+\.(?:md|json|ts|css))\b/g)
    ).map((m) => m[1])
  );
  assert.ok(refPaths.size >= 8, `Expected at least 8 skill paths in SKILL.md, found ${refPaths.size}`);
  for (const relPath of refPaths) {
    assert.ok(fs.existsSync(path.resolve(relPath)), `Missing path referenced in SKILL.md: ${relPath}`);
  }

  // DeckPlanSchema and schemas/plan.schema.json must both default meta.language to "en"
  const planJsonSchema = JSON.parse(
    fs.readFileSync(path.resolve("schemas/plan.schema.json"), "utf-8")
  ) as { properties?: { meta?: { properties?: { language?: { default?: string } } } } };
  assert.equal(planJsonSchema.properties?.meta?.properties?.language?.default, "en");

  const validPlan = JSON.parse(fs.readFileSync(path.resolve("fixtures/sample_plan.json"), "utf-8"));
  const planWithoutLang = {
    ...validPlan,
    meta: { title: validPlan.meta.title, total_slides: validPlan.meta.total_slides },
  };
  assert.equal(DeckPlanSchema.parse(planWithoutLang).meta.language, "en");
  assert.equal(
    DeckPlanSchema.parse({ ...validPlan, meta: { ...validPlan.meta, language: "vi" } }).meta.language,
    "vi"
  );

  // Guard against Vietnamese diacritics re-entering runtime skill docs, schemas, fixtures, scripts, or README
  const vnDiacriticPattern =
    /[\u00C0-\u00C3\u00C8-\u00CA\u00CC-\u00CD\u00D2-\u00D5\u00D9-\u00DA\u00DD\u00E0-\u00E3\u00E8-\u00EA\u00EC-\u00ED\u00F2-\u00F5\u00F9-\u00FA\u00FD\u0102-\u0103\u0110-\u0111\u0128-\u0129\u0168-\u0169\u01A0-\u01A1\u01AF-\u01B0\u1EA0-\u1EF9]/;

  const listFiles = (dir: string, suffix?: string): string[] =>
    fs
      .readdirSync(path.resolve(dir), { withFileTypes: true })
      .filter((entry) => entry.isFile() && (!suffix || entry.name.endsWith(suffix)))
      .map((entry) => path.join(dir, entry.name));

  const listFilesRecursive = (dir: string, suffix?: string): string[] => {
    const out: string[] = [];
    for (const entry of fs.readdirSync(path.resolve(dir), { withFileTypes: true })) {
      const rel = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        out.push(...listFilesRecursive(rel, suffix));
      } else if (entry.isFile() && (!suffix || entry.name.endsWith(suffix))) {
        out.push(rel);
      }
    }
    return out;
  };

  const filesToAudit = [
    "SKILL.md",
    "README.md",
    "package.json",
    ...listFiles("references"),
    ...listFiles("schemas"),
    ...listFilesRecursive("templates"),
    ...listFiles("fixtures"),
    ...listFiles("scripts", ".ts"),
    ...listFiles("scripts/lib", ".ts"),
    ...listFiles("scripts/__tests__", ".ts"),
  ];

  const offenders = filesToAudit.filter((relPath) =>
    vnDiacriticPattern.test(fs.readFileSync(path.resolve(relPath), "utf-8").normalize("NFC"))
  );
  assert.deepEqual(
    offenders,
    [],
    `Unexpected Vietnamese diacritics found in English skill files: ${offenders.join(", ")}`
  );
});

test("end-to-end pipeline: sample_deck.html -> QA -> LayoutIR -> PPTX OOXML geometry, overflow, and duplicate indices", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-e2e-"));
  try {
    const qaDir = path.join(tmpRoot, "qa");
    const rasterDir = path.join(tmpRoot, "raster");
    const irPath = path.join(tmpRoot, "layout_ir.json");
    const pptxPath = path.join(tmpRoot, "sample.pptx");

    const qaReport = await runQaScreenshot({
      htmlPath: path.resolve("fixtures/sample_deck.html"),
      outDir: qaDir,
    });
    assert.equal(qaReport.total_slides, 3);
    assert.deepEqual(qaReport.overflow_slides, []);
    assert.equal(qaReport.screenshots.length, 3);
    for (let i = 1; i <= 3; i++) {
      const pngPath = path.join(qaDir, `slide_0${i}.png`);
      assert.ok(fs.existsSync(pngPath), `Missing screenshot ${pngPath}`);
      assert.ok(fs.statSync(pngPath).size > 1000, `Screenshot too small: ${pngPath}`);
    }

    const ir = await extractDom({
      htmlPath: path.resolve("fixtures/sample_deck.html"),
      outPath: irPath,
      rasterDir,
    });
    assert.equal(ir.slides.length, 3);
    const slide1Texts = ir.slides[0].elements.filter((el) => el.type === "text");
    assert.ok(slide1Texts.some((el) => el.text === "Slide Generator Pipeline"));
    assert.ok(slide1Texts.some((el) => el.text.includes("1280 × 720 px")));

    const slide2Image = ir.slides[1].elements.find((el) => el.type === "image");
    assert.ok(slide2Image && slide2Image.type === "image");
    assert.ok(fs.existsSync(slide2Image.src), "Rasterized SVG PNG must exist on disk");

    const slide3Table = ir.slides[2].elements.find((el) => el.type === "table");
    assert.ok(slide3Table && slide3Table.type === "table");
    assert.equal(slide3Table.rows, 5);
    assert.equal(slide3Table.cols, 4);

    const pptxResult = await compilePptx({ irPath, outPath: pptxPath });
    assert.equal(pptxResult.status, "ok");
    assert.equal(pptxResult.slides, 3);

    // Inspect real OOXML ZIP archive contents
    const zipEntries = readZipEntries(fs.readFileSync(pptxPath));
    assert.ok(zipEntries.has("ppt/slides/slide1.xml"));
    assert.ok(zipEntries.has("ppt/slides/slide2.xml"));
    assert.ok(zipEntries.has("ppt/slides/slide3.xml"));
    assert.ok(
      Array.from(zipEntries.keys()).some((k) => k.startsWith("ppt/media/image")),
      "PPTX must embed rasterized SVG PNG in ppt/media/"
    );

    // Verify proportional 0.75 pt/px typography on Slide 1 (48px title => 36pt = sz="3600")
    const slide1Xml = zipEntries.get("ppt/slides/slide1.xml")!.toString("utf-8");
    assert.ok(slide1Xml.includes('sz="3600"'), "48px cover title should compile to 36pt (sz=3600)");

    // Verify Slide 3 table grid preserves exact 12.00in = 10,972,800 EMU width (no scalar colW floor truncation)
    const slide3Xml = zipEntries.get("ppt/slides/slide3.xml")!.toString("utf-8");
    const gridColWidths = Array.from(slide3Xml.matchAll(/<a:gridCol w="(\d+)"/g)).map((m) =>
      Number.parseInt(m[1], 10)
    );
    assert.equal(gridColWidths.length, 4);
    const totalTableWidthEmu = gridColWidths.reduce((a, b) => a + b, 0);
    assert.equal(totalTableWidthEmu, 10_972_800, "1152px table must span exact 12.00 in (10,972,800 EMU)");

    // Overflow fixture must detect slide 1 overflowing 720px height
    const overflowReport = await runQaScreenshot({
      htmlPath: path.resolve("fixtures/overflow_deck.html"),
      outDir: path.join(tmpRoot, "overflow-qa"),
    });
    assert.equal(overflowReport.total_slides, 1);
    assert.deepEqual(overflowReport.overflow_slides, [1]);

    // Duplicate data-slide-index + mixed-content whitespace + thead background fallback resilience
    const edgeHtmlPath = path.join(tmpRoot, "edge_cases.html");
    fs.writeFileSync(
      edgeHtmlPath,
      `<!DOCTYPE html><html><head><style>
        body { margin: 0; }
        .slide-container { width: 1280px; height: 720px; position: relative; overflow: hidden; box-sizing: border-box; padding: 48px; background: #fff; }
        thead { background-color: #1e40af; color: #fff; }
        .highlight { background-color: #fef08a; padding: 2px 6px; }
      </style></head><body>
        <section class="slide-container" data-slide-index="1">
          <p>
            Intro text
            continued <span class="highlight">badge</span>
          </p>
          <svg data-rasterize="true" width="40" height="40"><rect width="40" height="40" fill="#2563eb"/></svg>
        </section>
        <section class="slide-container" data-slide-index="1">
          <table><thead><tr><th>Header</th></tr></thead><tbody><tr><td>Cell</td></tr></tbody></table>
          <svg data-rasterize="true" width="40" height="40"><circle cx="20" cy="20" r="18" fill="#0d9488"/></svg>
        </section>
      </body></html>`,
      "utf-8"
    );

    const edgeQa = await runQaScreenshot({
      htmlPath: edgeHtmlPath,
      outDir: path.join(tmpRoot, "edge-qa"),
    });
    assert.equal(edgeQa.total_slides, 2);
    assert.equal(new Set(edgeQa.screenshots).size, 2, "Duplicate data-slide-index must not clobber PNGs");

    const edgeIr = await extractDom({
      htmlPath: edgeHtmlPath,
      outPath: path.join(tmpRoot, "edge_ir.json"),
      rasterDir: path.join(tmpRoot, "edge-raster"),
    });
    assert.equal(edgeIr.slides.length, 2);
    assert.notEqual(edgeIr.slides[0].index, edgeIr.slides[1].index);
    const mixedText = edgeIr.slides[0].elements.find(
      (el) => el.type === "text" && el.text.includes("Intro text")
    );
    assert.ok(mixedText && mixedText.type === "text");
    assert.equal(mixedText.text, "Intro text continued");

    const edgeTable = edgeIr.slides[1].elements.find((el) => el.type === "table");
    assert.ok(edgeTable && edgeTable.type === "table");
    assert.equal(edgeTable.cells[0].fill_color, "#1E40AF");
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("tactile primitives: cached background, hard box-shadow, dashed border, SVG isolation, pill/ellipse/runs in PPTX & GSlides", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-tactile-"));
  try {
    const htmlPath = path.join(tmpRoot, "tactile.html");
    const irPath = path.join(tmpRoot, "ir.json");
    const rasterDir = path.join(tmpRoot, "raster");
    const pptxPath = path.join(tmpRoot, "tactile.pptx");

    fs.writeFileSync(
      htmlPath,
      `<!DOCTYPE html><html><head><style>
        body { margin: 0; font-family: Arial, sans-serif; }
        .slide-container { width: 1280px; height: 720px; position: relative; overflow: hidden; box-sizing: border-box; padding: 48px; }
        .dots {
          background-color: #FAF9FC;
          background-image: radial-gradient(circle, #D6D4E4 1.5px, transparent 1.5px);
          background-size: 24px 24px;
        }
        .card {
          box-sizing: border-box;
          width: 300px; height: 120px; background: #FFFFFF; border: 3px solid #1B144B;
          border-radius: 18px; box-shadow: 6px 6px 0 0 #EE7621, 0 4px 12px #000000, inset 2px 2px 0 #1B144B;
        }
        .pill { box-sizing: border-box; width: 200px; height: 40px; background: #FDE9D7; border: 2px solid #1B144B; border-radius: 999px; }
        .circle { box-sizing: border-box; width: 48px; height: 48px; background: #EE7621; border: 2px solid #1B144B; border-radius: 50%; }
        .zone { box-sizing: border-box; width: 240px; height: 100px; border: 2px dashed #D63324; border-radius: 16px; }
        .dotted-zone { box-sizing: border-box; width: 140px; height: 60px; border: 2px dotted #2E9E44; border-radius: 10px; }
        .flex-tile {
          position: absolute; left: 600px; top: 100px; width: 210px; height: 210px;
          display: flex; align-items: center; justify-content: center; text-align: center;
          font-size: 72px; font-weight: 700; color: #1B144B; background: #EE7621;
        }
        .shadow-img { width: 40px; height: 40px; box-shadow: 5px 5px 0 0 #1B144B; display: block; }
        .empty-img { width: 40px; height: 40px; box-shadow: 5px 5px 0 0 #2E9E44; display: block; }
        .headline { font-size: 28px; font-weight: 700; color: #1B144B; margin: 0; }
        .accent { color: #EE7621; font-style: italic; }
        .note { font-size: 16px; font-style: italic; color: #554F73; margin: 0; }
        .svg-box { position: relative; width: 160px; height: 80px; background: #FFFFFF; color: #1B144B; }
        .overlay-label { position: absolute; left: 20px; top: 20px; font-size: 28px; font-weight: 900; color: #00FF00; }
      </style></head><body>
        <section class="slide-container dots" data-slide-index="1">
          <div class="card"></div>
          <div class="pill"></div>
          <div class="circle"></div>
          <div class="zone"></div>
          <div class="dotted-zone"></div>
          <div class="flex-tile">01</div>
          <img class="shadow-img" src="${TINY_PNG_DATA_URI}" />
          <img class="empty-img" />
          <p class="headline">Make it <span class="accent">bounded</span> now</p>
          <p class="note">Source citation</p>
          <div class="svg-box">
            <svg data-rasterize="true" width="160" height="80" viewBox="0 0 160 80" style="color: inherit;">
              <rect x="0" y="0" width="160" height="80" fill="currentColor" />
            </svg>
            <div class="overlay-label">OVERLAY</div>
          </div>
        </section>
        <section class="slide-container dots" data-slide-index="2">
          <p class="note">Second dot-grid slide</p>
          <svg data-rasterize="true" width="160" height="80" viewBox="0 0 160 80">
            <rect x="0" y="0" width="160" height="80" fill="#1B144B" />
          </svg>
        </section>
      </body></html>`,
      "utf-8"
    );

    const ir = await extractDom({ htmlPath, outPath: irPath, rasterDir });
    assert.equal(ir.slides.length, 2);

    // 1. Both dot-grid slides share a single cached background PNG
    assert.ok(ir.slides[0].background_image);
    assert.equal(ir.slides[0].background_image, ir.slides[1].background_image);
    assert.ok(fs.existsSync(ir.slides[0].background_image!));
    const bgFiles = fs.readdirSync(rasterDir).filter((f) => f.startsWith("bg_pattern_"));
    assert.equal(bgFiles.length, 1);

    const s1Shapes = ir.slides[0].elements.filter((el) => el.type === "shape");
    // 2. Zero-blur orange hard shadow emitted directly before card; blurred & inset shadows ignored
    const cardIdx = s1Shapes.findIndex((s) => s.fill_color === "#FFFFFF" && s.w === 300);
    assert.ok(cardIdx >= 1, "Card shape must follow its hard shadow shape");
    const shadow = s1Shapes[cardIdx - 1];
    assert.equal(shadow.fill_color, "#EE7621");
    assert.equal(shadow.x, s1Shapes[cardIdx].x + 6);
    assert.equal(shadow.y, s1Shapes[cardIdx].y + 6);
    assert.equal(shadow.border_width_px, 0);
    assert.ok(!s1Shapes.some((s) => s.fill_color === "#000000"), "Blurred shadow must be skipped");

    // 3. Dashed & dotted borders extracted
    const zone = s1Shapes.find((s) => s.border_color === "#D63324");
    assert.ok(zone);
    assert.equal(zone.border_style, "dashed");
    const dottedZone = s1Shapes.find((s) => s.border_color === "#2E9E44");
    assert.ok(dottedZone);
    assert.equal(dottedZone.border_style, "dotted");

    // 3b. IMG hard shadow emitted for valid src, skipped for empty src
    const imgShadow = s1Shapes.find((s) => s.fill_color === "#1B144B" && s.w === 40 && s.h === 40);
    assert.ok(imgShadow, "Valid <img> must emit its hard box-shadow shape");
    assert.ok(
      !s1Shapes.some((s) => s.fill_color === "#2E9E44" && s.w === 40 && s.h === 40),
      "Empty-src <img> must not emit an orphan shadow shape"
    );

    // 3c. Bare text inside flex-centered tile uses Range rect (vertically centered, not top-pinned at y=100)
    const s1Texts = ir.slides[0].elements.filter((el) => el.type === "text");
    const tileText = s1Texts.find((t) => t.text === "01");
    assert.ok(tileText, "Bare text inside flex-centered tile must be extracted");
    assert.ok(tileText.y > 140 && tileText.y < 185, `Expected centered y, got ${tileText.y}`);
    assert.ok(tileText.h < 120, `Expected glyph-height range box, got ${tileText.h}`);

    // 4. Inline styled runs & italic extracted and strictly match text
    const headline = s1Texts.find((t) => t.text === "Make it bounded now");
    assert.ok(headline && headline.runs);
    assert.equal(headline.runs.length, 3);
    assert.equal(headline.runs.map((r) => r.text).join(""), headline.text);
    assert.equal(headline.runs[1].color, "#EE7621");
    assert.equal(headline.runs[1].italic, true);
    const note = s1Texts.find((t) => t.text === "Source citation");
    assert.ok(note);
    assert.equal(note.italic, true);

    // 5. Overlap-safe SVG isolation (including style="color: inherit" + currentColor)
    const svg1 = ir.slides[0].elements.find((el) => el.type === "image" && el.w === 160);
    const svg2 = ir.slides[1].elements.find((el) => el.type === "image" && el.w === 160);
    assert.ok(svg1 && svg1.type === "image" && svg2 && svg2.type === "image");
    assert.deepEqual(fs.readFileSync(svg1.src), fs.readFileSync(svg2.src));
    assert.ok(s1Texts.some((t) => t.text === "OVERLAY"), "Overlaid HTML label remains editable TextNode");

    // 6. PPTX compilation: background blipFill, ellipse, exact pill adj=50000, dash/sysDot, exact <a:r> italic & color
    await compilePptx({ irPath, outPath: pptxPath });
    const zipEntries = readZipEntries(fs.readFileSync(pptxPath));
    const slide1Xml = zipEntries.get("ppt/slides/slide1.xml")!.toString("utf-8");
    assert.match(slide1Xml, /<p:bg><p:bgPr><a:blipFill/);
    assert.ok(slide1Xml.includes('prst="ellipse"'), "Circle div must emit OOXML ellipse");
    assert.ok(slide1Xml.includes('fmla="val 50000"'), "Full pill must emit OOXML adj=50000");
    assert.ok(slide1Xml.includes('val="dash"'), "Dashed border must emit OOXML dashType");
    assert.ok(slide1Xml.includes('val="sysDot"'), "Dotted border must emit OOXML sysDot");
    const boundedRun = slide1Xml.match(/<a:r>(?:(?!<\/a:r>).)*?<a:t>bounded<\/a:t><\/a:r>/);
    assert.ok(boundedRun, "Expected dedicated <a:r> for inline run 'bounded'");
    assert.ok(boundedRun[0].includes('i="1"'), "'bounded' run must be italic");
    assert.ok(boundedRun[0].includes('val="EE7621"'), "'bounded' run must be colored #EE7621");
    const noteRun = slide1Xml.match(/<a:r>(?:(?!<\/a:r>).)*?<a:t>Source citation<\/a:t><\/a:r>/);
    assert.ok(noteRun && noteRun[0].includes('i="1"'), "Node-level italic must apply to 'Source citation'");

    // Missing background_image fails loudly in compilePptxFromIR
    await assert.rejects(
      () =>
        compilePptxFromIR(
          {
            ...ir,
            slides: [{ ...ir.slides[0], background_image: path.join(tmpRoot, "missing-bg.png") }],
          },
          path.join(tmpRoot, "bad.pptx")
        ),
      /Background image missing/
    );

    // Mismatched runs/text fails loudly in buildPresentationRequests
    assert.throws(
      () =>
        buildPresentationRequests({
          canvas: { width_px: 1280, height_px: 720 },
          slides: [
            {
              index: 1,
              background_color: "#FFFFFF",
              elements: [
                {
                  id: "bad_runs",
                  type: "text",
                  z_index: 1,
                  x: 0,
                  y: 0,
                  w: 200,
                  h: 40,
                  text: "Hello world",
                  font_family: "Inter",
                  font_size_px: 18,
                  font_weight: 400,
                  color: "#000000",
                  align: "LEFT",
                  line_height_px: 22,
                  runs: [{ text: "Hello" }],
                },
              ],
            },
          ],
        }),
      /runs concatenation/
    );

    // 7. Google Slides compilation: structured checks for 2 stretchedPictureFill slides, ELLIPSE, DASH/DOT, FIXED_RANGE
    const uploaded: string[] = [];
    const deleted: string[] = [];
    const allReqs: Array<Record<string, any>> = [];
    let counter = 0;
    await compileGslides({
      irPath,
      title: "Tactile GSlides Test",
      clients: {
        driveApi: {
          files: {
            async create({ requestBody }) {
              counter++;
              uploaded.push(requestBody.name);
              return { data: { id: `f_${counter}` } };
            },
            async delete({ fileId }) {
              deleted.push(fileId);
            },
          },
          permissions: {
            async create() {
              return {};
            },
          },
        },
        slidesApi: {
          presentations: {
            async create() {
              return { data: { presentationId: "p_tactile", slides: [{ objectId: "init" }] } };
            },
            async batchUpdate({ requestBody }) {
              allReqs.push(...(requestBody.requests as Array<Record<string, any>>));
              return {};
            },
          },
        },
      },
    });
    // 1 shared bg_pattern + 1 data-URI shadow-img + 2 SVG raster files = 4 uploads total
    assert.equal(uploaded.length, 4);
    assert.equal(deleted.length, 4);
    const bgPictureReqs = allReqs.filter(
      (r) => r.updatePageProperties?.pageProperties?.pageBackgroundFill?.stretchedPictureFill
    );
    assert.equal(bgPictureReqs.length, 2, "Both dot-grid slides must use stretchedPictureFill");
    assert.ok(allReqs.some((r) => r.createShape?.shapeType === "ELLIPSE"));
    assert.ok(allReqs.some((r) => r.updateShapeProperties?.shapeProperties?.outline?.dashStyle === "DASH"));
    assert.ok(allReqs.some((r) => r.updateShapeProperties?.shapeProperties?.outline?.dashStyle === "DOT"));
    const fixedRangeReq = allReqs.find(
      (r) =>
        r.updateTextStyle?.textRange?.type === "FIXED_RANGE" &&
        r.updateTextStyle?.textRange?.startIndex === 8 &&
        r.updateTextStyle?.textRange?.endIndex === 15
    );
    assert.ok(fixedRangeReq, "Expected FIXED_RANGE updateTextStyle for 'bounded' [8,15)");
    assert.equal(fixedRangeReq.updateTextStyle.style.italic, true);
    assert.ok(fixedRangeReq.updateTextStyle.style.foregroundColor?.opaqueColor?.rgbColor);
    const fields = String(fixedRangeReq.updateTextStyle.fields).split(",");
    assert.ok(fields.includes("foregroundColor") && fields.includes("italic"));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("templates registry decouples layout style from palette, derives extended roles, and enforces reveal_group", () => {
  const summaries = listTemplates({ source: "builtin" });
  const ids = summaries.map((t) => t.id);
  assert.deepEqual(ids, ["clean-minimal", "field-notes", "mission-brief", "neo-tactile", "pastel-pop"]);

  const clean = loadTemplate("clean-minimal", { source: "builtin" });
  const fieldNotes = loadTemplate("field-notes", { source: "builtin" });
  const missionBrief = loadTemplate("mission-brief", { source: "builtin" });
  const tactile = loadTemplate("neo-tactile", { source: "builtin" });
  const pastelPop = loadTemplate("pastel-pop", { source: "builtin" });
  assert.equal(clean.manifest.layouts.length, 10);
  assert.deepEqual(
    clean.manifest.palettes.map((p) => p.id),
    ["modern-tech-blue", "strategic-indigo", "cartesian", "broadside", "swiss-modern"]
  );
  assert.equal(fieldNotes.manifest.layouts.length, 13);
  assert.equal(fieldNotes.manifest.components.length, 16);
  assert.deepEqual(
    fieldNotes.manifest.palettes.map((p) => p.id),
    ["acid-lime"]
  );
  assert.equal(missionBrief.manifest.layouts.length, 13);
  assert.equal(missionBrief.manifest.components.length, 15);
  assert.deepEqual(
    missionBrief.manifest.palettes.map((p) => p.id),
    ["midnight-signal"]
  );
  assert.equal(tactile.manifest.layouts.length, 27);
  assert.deepEqual(
    tactile.manifest.palettes.map((p) => p.id),
    ["indigo-orange"]
  );
  assert.equal(pastelPop.manifest.layouts.length, 13);
  assert.equal(pastelPop.manifest.components.length, 16);
  assert.deepEqual(
    pastelPop.manifest.palettes.map((p) => p.id),
    ["pastel-confetti"]
  );
  assert.equal(
    new Set([
      clean.manifest.grammar.card_style,
      fieldNotes.manifest.grammar.card_style,
      missionBrief.manifest.grammar.card_style,
      tactile.manifest.grammar.card_style,
      pastelPop.manifest.grammar.card_style,
    ]).size,
    5,
    "Each shipped template must use a distinct card_style grammar"
  );
  assert.equal(
    new Set([
      clean.manifest.chrome.header_style,
      fieldNotes.manifest.chrome.header_style,
      missionBrief.manifest.chrome.header_style,
      tactile.manifest.chrome.header_style,
      pastelPop.manifest.chrome.header_style,
    ]).size,
    5,
    "Each shipped template must use a distinct header_style"
  );
  assert.deepEqual(fieldNotes.manifest.chrome.dark_roles, ["interstitial"]);
  assert.deepEqual(missionBrief.manifest.chrome.dark_roles, ["cover", "closing"]);
  assert.deepEqual(pastelPop.manifest.chrome.dark_roles, ["interstitial"]);
  assert.equal(pastelPop.manifest.chrome.decorative_motif, "pastel_pills");
  assert.equal(missionBrief.manifest.chrome.footer_style, "minimal_counter");
  assert.notEqual(clean.manifest.grammar.canvas_pattern, tactile.manifest.grammar.canvas_pattern);
  assert.notEqual(clean.manifest.chrome.footer_style, tactile.manifest.chrome.footer_style);

  // Every curated preset (9 total) yields readable on_accent, accent_on_dark, accent_on_light, and pastel tint contrast
  const allPresets = [
    ...clean.manifest.palettes,
    ...fieldNotes.manifest.palettes,
    ...missionBrief.manifest.palettes,
    ...tactile.manifest.palettes,
    ...pastelPop.manifest.palettes,
  ];
  assert.equal(allPresets.length, 9);
  for (const preset of allPresets) {
    const r = resolvePalette(preset.palette);
    assert.ok(
      contrastRatio(r.accent, r.on_accent) >= 4.5,
      `Preset "${preset.id}" on_accent contrast below 4.5:1`
    );
    assert.ok(
      contrastRatio(r.dark_ground, r.accent_on_dark) >= 4.5,
      `Preset "${preset.id}" accent_on_dark contrast below 4.5:1`
    );
    assert.ok(
      contrastRatio(r.ground, r.accent_on_light) >= 2.0,
      `Preset "${preset.id}" accent_on_light contrast below 2.0:1`
    );
    for (const bg of [
      r.tint_primary,
      r.tint_accent,
      r.tint_accent_strong,
      r.semantic_ok_bg,
      r.semantic_warn_bg,
    ]) {
      assert.ok(
        contrastRatio(r.ink, bg) >= 7.0,
        `Preset "${preset.id}" ink contrast on pastel wash ${bg} below 7.0:1`
      );
    }
  }
  // acid-lime, midnight-signal, and pastel-confetti explicit semantic_warn/ok also meet >= 4.5:1
  const limeResolvedPreset = resolvePalette(fieldNotes.manifest.palettes[0].palette);
  assert.ok(contrastRatio(limeResolvedPreset.semantic_warn, limeResolvedPreset.semantic_warn_bg) >= 4.5);
  const signalResolvedPreset = resolvePalette(missionBrief.manifest.palettes[0].palette);
  assert.ok(contrastRatio(signalResolvedPreset.semantic_warn, signalResolvedPreset.semantic_warn_bg) >= 4.5);
  const pastelResolvedPreset = resolvePalette(pastelPop.manifest.palettes[0].palette);
  assert.ok(contrastRatio(pastelResolvedPreset.semantic_ok, pastelResolvedPreset.semantic_ok_bg) >= 4.5);
  assert.ok(contrastRatio(pastelResolvedPreset.semantic_warn, pastelResolvedPreset.semantic_warn_bg) >= 4.5);
  assert.ok(contrastRatio(pastelResolvedPreset.semantic_danger, pastelResolvedPreset.semantic_danger_bg) >= 4.5);

  const fnCssAfterBody = fieldNotes.css.slice(fieldNotes.css.indexOf(".slide-container"));
  assert.equal(
    /#[0-9a-fA-F]{3,8}\b/.test(fnCssAfterBody),
    false,
    "field-notes style.css must not hardcode hex colors inside .slide-container rules"
  );
  const mbCssAfterBody = missionBrief.css.slice(missionBrief.css.indexOf(".slide-container"));
  assert.equal(
    /#[0-9a-fA-F]{3,8}\b/.test(mbCssAfterBody),
    false,
    "mission-brief style.css must not hardcode hex colors inside .slide-container rules"
  );
  const ppCssAfterBody = pastelPop.css.slice(pastelPop.css.indexOf(".slide-container"));
  assert.equal(
    /#[0-9a-fA-F]{3,8}\b/.test(ppCssAfterBody),
    false,
    "pastel-pop style.css must not hardcode hex colors inside .slide-container rules"
  );

  // Any 7-role palette resolves deterministically to all 25 tokens
  const resolved = resolvePalette({
    ground: "#FFFFFF",
    surface: "#FFFFFF",
    dark_ground: "#0F766E",
    primary: "#0F766E",
    accent: "#F59E0B",
    text_primary: "#111827",
    text_muted: "#4B5563",
  });
  assert.equal(resolved.ink, "#0F766E");
  assert.match(resolved.grid_dot, /^#[0-9A-F]{6}$/);
  assert.match(resolved.tint_accent, /^#[0-9A-F]{6}$/);
  assert.match(resolved.dark_surface, /^#[0-9A-F]{6}$/);

  // Cross-template palette preset works without errors
  const crossCss = renderTemplateCss({
    templateId: "neo-tactile",
    palettePresetId: "strategic-indigo",
    resolveOptions: BUILTIN_ONLY,
  });
  assert.ok(crossCss.includes("--sg-primary: #4F46E5;"));
  assert.ok(crossCss.includes("--sg-accent: #10B981;"));
  assert.ok(crossCss.includes(".nt-card"));

  const mbCrossCss = renderTemplateCss({
    templateId: "mission-brief",
    palettePresetId: "broadside",
    resolveOptions: BUILTIN_ONLY,
  });
  assert.ok(mbCrossCss.includes("--sg-dark-ground: #111111;"));
  assert.ok(mbCrossCss.includes("--sg-accent-on-dark: #E85D26;"));
  assert.ok(mbCrossCss.includes(".mb-top-rail"));

  const ppIndigoCss = renderTemplateCss({
    templateId: "pastel-pop",
    palettePresetId: "strategic-indigo",
    resolveOptions: BUILTIN_ONLY,
  });
  assert.ok(ppIndigoCss.includes("--sg-primary: #4F46E5;"));
  assert.ok(ppIndigoCss.includes("--sg-accent: #10B981;"));
  assert.ok(ppIndigoCss.includes(".pp-pill-cloud"));

  const ppBroadsideCss = renderTemplateCss({
    templateId: "pastel-pop",
    palettePresetId: "broadside",
    resolveOptions: BUILTIN_ONLY,
  });
  assert.ok(ppBroadsideCss.includes("--sg-accent: #1A1A18;"));
  assert.ok(ppBroadsideCss.includes("--sg-on-accent: #F8FAFC;"));
  assert.ok(ppBroadsideCss.includes(".pp-wash--sky"));

  // Existing sample_plan.json defaults to clean-minimal and validates cleanly
  const samplePlan = DeckPlanSchema.parse(
    JSON.parse(fs.readFileSync(path.resolve("fixtures/sample_plan.json"), "utf-8"))
  );
  assert.equal(samplePlan.design_system.template, "clean-minimal");
  assert.equal(validatePlanAgainstTemplate(samplePlan, BUILTIN_ONLY).valid, true);

  // Unknown template, consecutive duplicates, and reveal_group exception
  assert.equal(
    validatePlanAgainstTemplate(
      {
        ...samplePlan,
        design_system: { ...samplePlan.design_system, template: "does-not-exist" },
      },
      BUILTIN_ONLY
    ).errors[0]?.code,
    "UNKNOWN_TEMPLATE"
  );

  const dupPlan = {
    ...samplePlan,
    design_system: { ...samplePlan.design_system, template: "neo-tactile" },
    slides: [
      { ...samplePlan.slides[0], layout_type: "hero_cover" },
      { ...samplePlan.slides[1], layout_type: "annotated_diagram_split", reveal_group: "rg1" },
      { ...samplePlan.slides[2], layout_type: "annotated_diagram_split", reveal_group: "rg1" },
    ],
  };
  assert.equal(validatePlanAgainstTemplate(dupPlan, BUILTIN_ONLY).valid, true);

  const ungroupedDup = {
    ...dupPlan,
    slides: dupPlan.slides.map((s) => ({ ...s, reveal_group: undefined })),
  };
  assert.ok(
    validatePlanAgainstTemplate(ungroupedDup, BUILTIN_ONLY).errors.some(
      (e) => e.code === "CONSECUTIVE_DUPLICATE_LAYOUT"
    )
  );

  // reveal_group must be rejected when the layout itself has progressive_reveal: false
  const nonRevealDup = {
    ...dupPlan,
    slides: [
      { ...samplePlan.slides[0], layout_type: "hero_cover", reveal_group: "rg2" },
      { ...samplePlan.slides[1], layout_type: "hero_cover", reveal_group: "rg2" },
      { ...samplePlan.slides[2], layout_type: "two_col_comparison" },
    ],
  };
  assert.ok(
    validatePlanAgainstTemplate(nonRevealDup, BUILTIN_ONLY).errors.some(
      (e) => e.code === "LAYOUT_NOT_PROGRESSIVE_REVEAL"
    )
  );

  // Preset-only plan (no palette object) passes schema and renders all preset tokens
  const ntPlan = DeckPlanSchema.parse(
    JSON.parse(fs.readFileSync(path.resolve("fixtures/neo_tactile_plan.json"), "utf-8"))
  );
  assert.equal(ntPlan.design_system.palette, undefined);
  const indigoPlanCss = renderCssForPlan(
    {
      ...ntPlan,
      design_system: { ...ntPlan.design_system, palette_preset: "indigo-orange" },
    },
    BUILTIN_ONLY
  );
  assert.ok(indigoPlanCss.includes("--sg-dark-ground: #1B144B;"));
  assert.ok(indigoPlanCss.includes("--sg-dark-surface: #383070;"));
  assert.ok(indigoPlanCss.includes("--sg-accent: #EE7621;"));
  assert.ok(indigoPlanCss.includes("--sg-tint-accent: #FDE9D7;"));
  const broadsidePlanCss = renderCssForPlan(
    {
      ...ntPlan,
      design_system: { ...ntPlan.design_system, palette_preset: "broadside" },
    },
    BUILTIN_ONLY
  );
  assert.ok(broadsidePlanCss.includes("--sg-dark-ground: #111111;"));
  assert.ok(broadsidePlanCss.includes("--sg-primary: #E85D26;"));

  // Partial core override over a preset clears and re-derives dependent extended tints
  const partialOverrideCss = renderCssForPlan(
    {
      ...ntPlan,
      design_system: {
        ...ntPlan.design_system,
        palette_preset: "indigo-orange",
        palette: { accent: "#2563EB" },
      },
    },
    BUILTIN_ONLY
  );
  assert.ok(partialOverrideCss.includes("--sg-accent: #2563EB;"));
  assert.ok(
    !partialOverrideCss.includes("--sg-tint-accent: #FDE9D7;"),
    "Overriding accent must not leak the preset's old orange tint_accent"
  );
  assert.ok(partialOverrideCss.includes("--sg-dark-ground: #1B144B;"));

  // Omitting both palette_preset and full 7-role palette is rejected by DeckPlanSchema
  assert.throws(() =>
    DeckPlanSchema.parse({
      ...ntPlan,
      design_system: { template: "neo-tactile", fonts: ntPlan.design_system.fonts },
    })
  );

  // Invalid color string is caught by validatePlanAgainstTemplate
  const badColorRes = validatePlanAgainstTemplate(
    {
      ...ntPlan,
      design_system: { ...ntPlan.design_system, palette: { accent: "not-a-color" } },
    },
    BUILTIN_ONLY
  );
  assert.equal(badColorRes.valid, false);
  assert.ok(badColorRes.errors.some((e) => e.code === "INVALID_COLOR"));

  // Full 7-role override alongside a differing palette_preset emits a warning
  const allCoreWarnRes = validatePlanAgainstTemplate(
    {
      ...samplePlan,
      design_system: {
        ...samplePlan.design_system,
        palette_preset: "strategic-indigo",
      },
    },
    BUILTIN_ONLY
  );
  assert.ok(allCoreWarnRes.warnings.some((w) => w.code === "PALETTE_OVERRIDES_ALL_CORE_ROLES"));

  // CLI helper rejects mutually exclusive --plan with --palette or --template
  assert.throws(
    () => buildTemplateCssFile({ planPath: "fixtures/neo_tactile_plan.json", palettePresetId: "strategic-indigo", resolveOptions: BUILTIN_ONLY }),
    CliUsageError
  );
  assert.throws(
    () => buildTemplateCssFile({ planPath: "fixtures/neo_tactile_plan.json", templateId: "clean-minimal", resolveOptions: BUILTIN_ONLY }),
    CliUsageError
  );

  // loadTemplate error paths & path traversal protection
  assert.throws(() => loadTemplate("../etc", BUILTIN_ONLY), /Invalid template id/);
  assert.throws(() => loadTemplate("missing-template", BUILTIN_ONLY), /not found/);
  const tmpTpl = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-tpl-err-"));
  try {
    const validBase = JSON.parse(
      fs.readFileSync(path.resolve("templates/clean-minimal/template.json"), "utf-8")
    );
    const makeTpl = (dirName: string, manifest: unknown, opts: { css?: boolean; guide?: boolean } = {}) => {
      const d = path.join(tmpTpl, dirName);
      fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, "template.json"), JSON.stringify(manifest));
      if (opts.css !== false) fs.writeFileSync(path.join(d, "style.css"), "/* ok */");
      if (opts.guide !== false) fs.writeFileSync(path.join(d, "GUIDE.md"), "# ok");
    };
    makeTpl("no-css", { ...validBase, id: "no-css" }, { css: false });
    assert.throws(() => loadTemplate("no-css", tmpTpl), /missing required stylesheet/);
    makeTpl("no-guide", { ...validBase, id: "no-guide" }, { guide: false });
    assert.throws(() => loadTemplate("no-guide", tmpTpl), /missing required guide/);
    makeTpl("id-mismatch", { ...validBase, id: "other-id" });
    assert.throws(() => loadTemplate("id-mismatch", tmpTpl), /does not match manifest id/);
    makeTpl("bad-def", { ...validBase, id: "bad-def", default_palette_id: "nope" });
    assert.throws(() => loadTemplate("bad-def", tmpTpl), /default_palette_id/);
    makeTpl("dup-pal", { ...validBase, id: "dup-pal", palettes: [validBase.palettes[0], validBase.palettes[0]] });
    assert.throws(() => loadTemplate("dup-pal", tmpTpl), /duplicate palette id/);
    makeTpl("dup-comp", { ...validBase, id: "dup-comp", components: [validBase.components[0], validBase.components[0]] });
    assert.throws(() => loadTemplate("dup-comp", tmpTpl), /duplicate component id/);
    makeTpl("dup-lay", { ...validBase, id: "dup-lay", layouts: [validBase.layouts[0], validBase.layouts[0]] });
    assert.throws(() => loadTemplate("dup-lay", tmpTpl), /duplicate layout id/);
    makeTpl("bad-comp-ref", {
      ...validBase,
      id: "bad-comp-ref",
      layouts: [{ ...validBase.layouts[0], components: ["ghost"] }],
    });
    assert.throws(() => loadTemplate("bad-comp-ref", tmpTpl), /unknown component/);
    makeTpl("bad-color", {
      ...validBase,
      id: "bad-color",
      palettes: [{ ...validBase.palettes[0], palette: { ...validBase.palettes[0].palette, accent: "nope" } }],
    });
    assert.throws(() => loadTemplate("bad-color", tmpTpl), /Invalid color/);

    // installSkill copies templates/ and scripts/templates.ts cleanly into an isolated target
    const installTarget = path.join(tmpTpl, "installed-skill");
    const installed = installSkill({ targetDir: installTarget, installFonts: false });
    assert.equal(installed.status, "ok");
    assert.ok(fs.existsSync(path.join(installTarget, "templates", "neo-tactile", "template.json")));
    assert.ok(fs.existsSync(path.join(installTarget, "templates", "field-notes", "template.json")));
    assert.ok(fs.existsSync(path.join(installTarget, "templates", "field-notes", "style.css")));
    assert.ok(fs.existsSync(path.join(installTarget, "templates", "mission-brief", "template.json")));
    assert.ok(fs.existsSync(path.join(installTarget, "templates", "mission-brief", "style.css")));
    assert.ok(fs.existsSync(path.join(installTarget, "templates", "pastel-pop", "template.json")));
    assert.ok(fs.existsSync(path.join(installTarget, "templates", "pastel-pop", "style.css")));
    assert.ok(fs.existsSync(path.join(installTarget, "templates", "pastel-pop", "GUIDE.md")));
    assert.ok(fs.existsSync(path.join(installTarget, "templates", "clean-minimal", "style.css")));
    assert.ok(fs.existsSync(path.join(installTarget, "templates", "README.md")));
    assert.equal(
      fs.existsSync(path.join(installTarget, "templates", "cartesian.html")),
      false,
      "Standalone gallery preview HTML files must not be copied into installed skill bundle"
    );
    assert.ok(fs.existsSync(path.join(installTarget, "scripts", "templates.ts")));
    assert.ok(fs.existsSync(path.join(installTarget, "scripts", "compile-html.ts")));
  } finally {
    fs.rmSync(tmpTpl, { recursive: true, force: true });
  }
});

test("neo-tactile 14-slide showcase passes validation, QA, cached-bg extraction, and multi-run newline PPTX compilation", async () => {
  const planPath = path.resolve("fixtures/neo_tactile_plan.json");
  const htmlPath = path.resolve("fixtures/neo_tactile_showcase.html");
  const validation = validatePlanFile(planPath, BUILTIN_ONLY);
  assert.equal(validation.valid, true, JSON.stringify(validation.errors));
  assert.equal(validation.template_id, "neo-tactile");
  const expectedCss = buildTemplateCssFile({ planPath, resolveOptions: BUILTIN_ONLY }).css.trim();
  const showcaseHtml = fs.readFileSync(htmlPath, "utf-8");
  const embeddedMatch = showcaseHtml.match(
    /\/\* BEGIN GENERATED TEMPLATE CSS \*\/\r?\n([\s\S]*?)\r?\n\/\* END GENERATED TEMPLATE CSS \*\//
  );
  assert.ok(embeddedMatch, "Showcase HTML must wrap generated template CSS in markers");
  assert.equal(
    embeddedMatch[1].replace(/\r\n/g, "\n").trim(),
    expectedCss,
    "Embedded showcase CSS must match CLI output"
  );

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-nt-showcase-"));
  try {
    const qaDir = path.join(tmpRoot, "qa");
    const rasterDir = path.join(tmpRoot, "raster");
    const irPath = path.join(tmpRoot, "layout_ir.json");
    const pptxPath = path.join(tmpRoot, "showcase.pptx");

    const qa = await runQaScreenshot({ htmlPath, outDir: qaDir });
    assert.equal(qa.total_slides, 14);
    assert.deepEqual(qa.overflow_slides, []);

    const ir = await extractDom({ htmlPath, outPath: irPath, rasterDir });
    assert.equal(ir.slides.length, 14);
    // 10 light dot-grid slides share one cached background_image; 4 dark slides (1,4,12,14) omit it
    const bgSet = new Set(ir.slides.map((s) => s.background_image).filter(Boolean));
    assert.equal(bgSet.size, 1);
    for (const darkIdx of [1, 4, 12, 14]) {
      assert.equal(ir.slides[darkIdx - 1].background_image, undefined);
    }

    await compilePptx({ irPath, outPath: pptxPath });
    const zipEntries = readZipEntries(fs.readFileSync(pptxPath));
    // Slide 2 regression: trailing text after \n ("from stalling the ") must stay in the same <a:p> as "whole platform"
    const slide2Xml = zipEntries.get("ppt/slides/slide2.xml")!.toString("utf-8");
    const between = slide2Xml.match(/from stalling the [\s\S]*?whole platform/);
    assert.ok(between, "Slide 2 must contain inline highlighted phrase");
    assert.equal(between[0].includes("</a:p>"), false, "Inline run must not be split across paragraphs");

    // Slide 6 regression: "parse error: " and "null amount" must stay in the same <a:p>
    const slide6Xml = zipEntries.get("ppt/slides/slide6.xml")!.toString("utf-8");
    const termBetween = slide6Xml.match(/parse error:[\s\S]*?null amount/);
    assert.ok(termBetween);
    assert.equal(termBetween[0].includes("</a:p>"), false);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("WCAG contrast tokens and geometry helpers preserve readability and rotated text anchors", () => {
  assert.equal(relativeLuminance("#000000"), 0);
  assert.equal(relativeLuminance("#FFFFFF"), 1);
  assert.equal(Number(contrastRatio("#000000", "#FFFFFF").toFixed(2)), 21);
  assert.equal(contrastRatio("#FFFFFF", "#000000"), contrastRatio("#000000", "#FFFFFF"));
  assert.equal(pickContrastColor("#D8FF3E", "#141714", "#F6F6F2"), "#141714");
  assert.equal(pickContrastColor("#1A1A18", "#111111", "#F8FAFC"), "#F8FAFC");

  // Rotation normalization into (-180, 180]
  assert.equal(normalizeRotationDeg(0), 0);
  assert.equal(normalizeRotationDeg(-3), -3);
  assert.equal(normalizeRotationDeg(357), -3);
  assert.equal(normalizeRotationDeg(-180), 180);
  assert.equal(normalizeRotationDeg(180), 180);
  assert.equal(normalizeRotationDeg(540), 180);
  assert.equal(normalizeRotationDeg(365), 5);
  assert.throws(() => normalizeRotationDeg(Number.NaN), RangeError);

  // Unrotated text buffer keeps existing anchor contract
  const leftFlat = computeBufferedTextRect(100, 200, 200, 40, "LEFT", 0);
  assert.deepEqual(leftFlat, { x: 100, y: 200, w: 208, h: 40 });
  const centerFlat = computeBufferedTextRect(100, 200, 200, 40, "CENTER", 0);
  assert.deepEqual(centerFlat, { x: 96, y: 200, w: 208, h: 40 });
  const rightFlat = computeBufferedTextRect(100, 200, 200, 40, "RIGHT", 0);
  assert.deepEqual(rightFlat, { x: 92, y: 200, w: 208, h: 40 });
  const clampedFlat = computeBufferedTextRect(2, 200, 200, 40, "RIGHT", 0);
  assert.equal(clampedFlat.x, 0);

  // Rotated LEFT/CENTER/RIGHT text buffers keep their respective rotated anchors pinned
  const deg = -3;
  const rad = (deg * Math.PI) / 180;
  const cornerOf = (r: { x: number; y: number; w: number; h: number }, lx: number, ly: number) => {
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    return {
      x: cx + lx * Math.cos(rad) - ly * Math.sin(rad),
      y: cy + lx * Math.sin(rad) + ly * Math.cos(rad),
    };
  };
  const orig = { x: 100, y: 200, w: 300, h: 40 };
  const bufferedLeft = computeBufferedTextRect(orig.x, orig.y, orig.w, orig.h, "LEFT", deg);
  assert.equal(bufferedLeft.w, 312);
  assert.ok(Math.abs(cornerOf(bufferedLeft, -bufferedLeft.w / 2, -20).x - cornerOf(orig, -150, -20).x) < 0.001);
  assert.ok(Math.abs(cornerOf(bufferedLeft, -bufferedLeft.w / 2, -20).y - cornerOf(orig, -150, -20).y) < 0.001);
  const bufferedCenter = computeBufferedTextRect(orig.x, orig.y, orig.w, orig.h, "CENTER", deg);
  assert.ok(Math.abs(bufferedCenter.x + bufferedCenter.w / 2 - (orig.x + orig.w / 2)) < 0.001);
  assert.ok(Math.abs(bufferedCenter.y + bufferedCenter.h / 2 - (orig.y + orig.h / 2)) < 0.001);
  const bufferedRight = computeBufferedTextRect(orig.x, orig.y, orig.w, orig.h, "RIGHT", deg);
  assert.ok(Math.abs(cornerOf(bufferedRight, bufferedRight.w / 2, -20).x - cornerOf(orig, 150, -20).x) < 0.001);
  assert.ok(Math.abs(cornerOf(bufferedRight, bufferedRight.w / 2, -20).y - cornerOf(orig, 150, -20).y) < 0.001);

  // resolvePalette derives readable on_accent and accent_on_dark across bright, dark, and double-dark accents
  const limeResolved = resolvePalette({
    ground: "#F5F4EE",
    surface: "#FFFFFF",
    dark_ground: "#1A1E19",
    primary: "#2D332B",
    accent: "#D8FF3E",
    text_primary: "#141714",
    text_muted: "#52564F",
    ink: "#141714",
    dark_text: "#F6F6F2",
  });
  assert.equal(limeResolved.on_accent, "#141714");
  assert.equal(limeResolved.accent_on_dark, "#D8FF3E");

  // Dark accent falls back to primary when primary meets >= 4.5:1 against dark_ground
  const broadsideResolved = resolvePalette({
    ground: "#F0ECE5",
    surface: "#FFFFFF",
    dark_ground: "#111111",
    primary: "#E85D26",
    accent: "#1A1A18",
    text_primary: "#111111",
    text_muted: "#505048",
  });
  assert.equal(broadsideResolved.on_accent, "#F8FAFC");
  assert.equal(broadsideResolved.accent_on_dark, "#E85D26");

  // Both accent and primary too dark against dark_ground -> falls back to dark_text
  const allDarkResolved = resolvePalette({
    ground: "#F5F5F5",
    surface: "#FFFFFF",
    dark_ground: "#111111",
    primary: "#222222",
    accent: "#1A1A1A",
    text_primary: "#111111",
    text_muted: "#555555",
  });
  assert.equal(allDarkResolved.accent_on_dark, "#F8FAFC");
  assert.equal(allDarkResolved.accent_on_light, "#1A1A1A");

  // Dark custom accent override on midnight-signal stays dark on light ground while dark slides promote dark_text
  const darkBlueOverride = resolvePalette({
    ground: "#F4F6FA",
    surface: "#FFFFFF",
    dark_ground: "#0E1626",
    primary: "#1E3A63",
    accent: "#1D4ED8",
    text_primary: "#0E1626",
    text_muted: "#4A586E",
  });
  assert.equal(darkBlueOverride.accent_on_dark, "#F8FAFC");
  assert.equal(darkBlueOverride.accent_on_light, "#1D4ED8");

  // Both accent and primary invisible on light ground -> accent_on_light falls back to ink
  const allLightResolved = resolvePalette({
    ground: "#F4F6FA",
    surface: "#FFFFFF",
    dark_ground: "#0E1626",
    primary: "#F8FAFC",
    accent: "#FFFFFF",
    text_primary: "#0E1626",
    text_muted: "#4A586E",
  });
  assert.equal(allLightResolved.accent_on_light, "#0E1626");
  // acid-lime promotes primary on light ground instead of neon yellow; broadside promotes fire-orange
  assert.equal(limeResolved.accent_on_light, "#2D332B");
  assert.equal(broadsideResolved.accent_on_light, "#E85D26");

  const css = renderTemplateCss({ templateId: "clean-minimal", palettePresetId: "broadside", resolveOptions: BUILTIN_ONLY });
  assert.ok(css.includes("--sg-on-accent: #F8FAFC;"));
  assert.ok(css.includes("--sg-accent-on-dark: #E85D26;"));
  assert.ok(css.includes("--sg-accent-on-light: #E85D26;"));
});

test("editorial primitives: inline mark highlight, rotated shape/text, and filtered grayscale img in IR, PPTX & GSlides", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-editorial-"));
  try {
    const htmlPath = path.join(tmpRoot, "editorial.html");
    const irPath = path.join(tmpRoot, "ir.json");
    const rasterDir = path.join(tmpRoot, "raster");
    const pptxPath = path.join(tmpRoot, "editorial.pptx");

    const colorSvgDataUri =
      "data:image/svg+xml;base64," +
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80"><rect width="120" height="80" fill="#E63946"/></svg>').toString("base64");

    fs.writeFileSync(
      htmlPath,
      `<!DOCTYPE html><html><head><style>
        body { margin: 0; font-family: Arial, sans-serif; }
        .slide-container { width: 1280px; height: 720px; position: relative; overflow: hidden; box-sizing: border-box; background: #F5F4EE; }
        .photo-wrap { position: absolute; left: 0; top: 0; width: 240px; height: 160px; }
        .mono-photo { width: 240px; height: 160px; object-fit: cover; filter: grayscale(100%); display: block; }
        .overlay-title { position: absolute; left: 20px; top: 40px; font-size: 32px; font-weight: 700; color: #00FF00; margin: 0; }
        .empty-filtered { width: 40px; height: 40px; filter: grayscale(100%); display: block; }
        .broken-filtered { position: absolute; left: 360px; top: 0; width: 40px; height: 40px; filter: grayscale(100%); display: block; }
        .plain-photo { position: absolute; left: 300px; top: 0; width: 40px; height: 40px; display: block; }
        .heading { position: absolute; left: 64px; top: 220px; font-size: 56px; font-weight: 700; color: #141714; margin: 0; }
        .heading mark { background-color: #D8FF3E; color: #141714; padding: 0 2px; }
        .dark-heading { position: absolute; left: 64px; top: 310px; font-size: 40px; font-weight: 700; color: #111111; margin: 0; }
        .dark-heading mark { background-color: #1A1A18; color: #F8FAFC; }
        .rounded-mark-line { position: absolute; left: 64px; top: 380px; font-size: 24px; color: #141714; margin: 0; }
        .rounded-mark-line mark { background-color: #D8FF3E; border-radius: 10px; padding: 2px 8px; }
        .tape {
          position: absolute; left: 64px; top: 460px; width: 280px; height: 48px;
          padding: 10px 16px 6px 12px; box-sizing: border-box;
          background-color: #D8FF3E; color: #141714; font-size: 24px; font-weight: 800;
          transform: rotate(-3deg);
        }
        .stamp {
          position: absolute; left: 460px; top: 460px; width: 220px; height: 44px;
          color: #141714; font-size: 28px; font-weight: 900;
          transform: rotate(-4deg);
        }
        .rot-flex {
          position: absolute; left: 760px; top: 460px; width: 180px; height: 48px;
          display: flex; align-items: center; justify-content: center;
          background-color: #D8FF3E; color: #141714; font-size: 20px; font-weight: 700;
          transform: rotate(2deg);
        }
        .flipped { position: absolute; left: 64px; top: 560px; width: 100px; height: 32px; background: #141714; color: #fff; transform: scaleX(-1); }
        .scaled-rot { position: absolute; left: 220px; top: 560px; width: 100px; height: 32px; background: #141714; color: #fff; transform: scale(1.5) rotate(10deg); }
        .rot-3d { position: absolute; left: 420px; top: 560px; width: 100px; height: 32px; background: #141714; color: #fff; transform: perspective(400px) rotateX(45deg); }
        .near-180 { position: absolute; left: 580px; top: 560px; width: 100px; height: 32px; background: #141714; color: #fff; transform: rotate(-179.999deg); }
        .frac-rot { position: absolute; left: 940px; top: 560px; width: 100px; height: 32px; background: #141714; color: #fff; transform: rotate(-3.1deg); }
        .skewed { position: absolute; left: 64px; top: 620px; width: 100px; height: 32px; background: #141714; color: #fff; transform: skewX(20deg); }
        .rot-3d-child { width: 100px; height: 32px; color: #fff; transform: rotate(-3deg); }
        .nested-outer { position: absolute; left: 760px; top: 560px; width: 140px; height: 32px; transform: rotate(-1deg); }
        .nested-inner { width: 140px; height: 32px; background: #D8FF3E; color: #141714; transform: rotate(-2deg); }
        ${renderTemplateCss({ templateId: "field-notes", palettePresetId: "acid-lime", resolveOptions: BUILTIN_ONLY })}
      </style></head><body>
        <section class="slide-container" data-slide-index="1">
          <div class="photo-wrap">
            <img class="mono-photo" src="${colorSvgDataUri}" />
            <p class="overlay-title">KEEP</p>
          </div>
          <img class="empty-filtered" />
          <img class="broken-filtered" src="data:image/png;base64,notvalid" />
          <img class="plain-photo" src="${TINY_PNG_DATA_URI}" />
          <h2 class="heading">Is it <mark>confirmed</mark>?</h2>
          <h2 class="dark-heading">Try <mark>reverse</mark> tape</h2>
          <p class="rounded-mark-line">Keep <mark>pill</mark> split</p>
          <div class="tape">Before you start</div>
          <div class="stamp">Read it aloud.</div>
          <div class="rot-flex">FLEX</div>
          <div class="flipped">FLIP</div>
          <div class="scaled-rot">SCALE</div>
          <div class="rot-3d"><div class="rot-3d-child">3D</div></div>
          <div class="near-180">HALF</div>
          <div class="frac-rot">FRAC</div>
          <div class="skewed">SKEW</div>
          <div class="nested-outer"><div class="nested-inner">NEST</div></div>
        </section>
        <section class="slide-container fn-slide--divider fn-slide--dark" data-slide-index="2">
          <div class="fn-tag fn-tag--dark">Part 01</div>
          <h2 class="fn-title fn-title--lg">Dark divider</h2>
          <div class="fn-rule-strong fn-rule-strong--short"></div>
          <p class="fn-lead">Readable lead without modifier</p>
        </section>
        <section class="slide-container fn-slide--content" data-slide-index="3">
          <h2 class="fn-title">Three lenses</h2>
          <div class="fn-cols-3">
            <div class="fn-col-ruled"><p class="fn-body-text">Col A</p></div>
            <div class="fn-col-ruled"><p class="fn-body-text">Col B</p></div>
            <div class="fn-col-ruled"><p class="fn-body-text">Col C</p></div>
          </div>
        </section>
      </body></html>`,
      "utf-8"
    );

    const ir = await extractDom({ htmlPath, outPath: irPath, rasterDir });
    const s1 = ir.slides[0];
    const texts = s1.elements.filter((el) => el.type === "text");
    const shapes = s1.elements.filter((el) => el.type === "shape");
    const images = s1.elements.filter((el) => el.type === "image");

    // 1. Inline square <mark> collapses into one editable TextNode with run.background_color
    const heading = texts.find((t) => t.text === "Is it confirmed?");
    assert.ok(heading && heading.runs, "Expected single TextNode with runs for 'Is it confirmed?'");
    assert.equal(heading.runs.map((r) => r.text).join(""), heading.text);
    const markRun = heading.runs.find((r) => r.text === "confirmed");
    assert.equal(markRun?.background_color, "#D8FF3E");
    assert.equal(markRun?.color, undefined, "Matching foreground color should stay omitted on run");

    const darkHeading = texts.find((t) => t.text === "Try reverse tape");
    const darkRun = darkHeading?.runs?.find((r) => r.text === "reverse");
    assert.equal(darkRun?.background_color, "#1A1A18");
    assert.equal(darkRun?.color, "#F8FAFC");

    // Rounded <mark> (radius >= 2px) does NOT collapse into inline highlight
    assert.equal(texts.some((t) => t.text === "Keep pill split"), false);
    assert.ok(shapes.some((s) => s.fill_color === "#D8FF3E" && s.border_radius_px === 10));

    // 2. Rotated tape emits unrotated shape (280x48) and padding-inset text, both at -3 deg
    const tapeShape = shapes.find((s) => s.fill_color === "#D8FF3E" && s.w === 280);
    assert.ok(tapeShape, "Rotated tape must preserve unrotated width 280 (not AABB ~282)");
    assert.equal(tapeShape.h, 48);
    assert.equal(tapeShape.rotation_deg, -3);
    assert.ok(Math.abs(tapeShape.x - 64) < 0.6);
    assert.ok(Math.abs(tapeShape.y - 460) < 0.6);

    const tapeText = texts.find((t) => t.text === "Before you start");
    assert.ok(tapeText);
    assert.equal(tapeText.rotation_deg, -3);
    assert.equal(tapeText.w, 252);
    assert.equal(tapeText.h, 32);
    // Asymmetric padding (top 10, right 16, bottom 6, left 12) shifts local center by (-2, +2), rotated -3 deg
    const radM3 = (-3 * Math.PI) / 180;
    const expectedTextCx = 64 + 140 + (-2) * Math.cos(radM3) - 2 * Math.sin(radM3);
    const expectedTextCy = 460 + 24 + (-2) * Math.sin(radM3) + 2 * Math.cos(radM3);
    assert.ok(Math.abs(tapeText.x + tapeText.w / 2 - expectedTextCx) < 0.6);
    assert.ok(Math.abs(tapeText.y + tapeText.h / 2 - expectedTextCy) < 0.6);

    const stampText = texts.find((t) => t.text === "Read it aloud.");
    assert.equal(stampText?.rotation_deg, -4);
    const flexText = texts.find((t) => t.text === "FLEX");
    assert.ok(flexText);
    assert.equal(flexText.rotation_deg, 2);
    assert.ok(flexText.h > 16 && flexText.h < 28, `Expected unrotated Range height, got ${flexText.h}`);

    // Non-pure-rotation transforms (reflection, non-unit scale, 3D ancestor + child, skew) are rejected; nested, -179.999, and fractional -3.1 normalize cleanly
    for (const label of ["FLIP", "SCALE", "3D", "SKEW"]) {
      const node = texts.find((t) => t.text === label);
      assert.ok(node, `Expected node "${label}" to be extracted`);
      assert.equal(node.rotation_deg, undefined, `Expected "${label}" to omit rotation_deg`);
    }
    assert.equal(texts.find((t) => t.text === "HALF")?.rotation_deg, 180);
    assert.equal(texts.find((t) => t.text === "FRAC")?.rotation_deg, -3.1);
    assert.equal(texts.find((t) => t.text === "NEST")?.rotation_deg, -3);

    // Dark section_divider stays vertically centered and adapts title/lead/rule polarity automatically
    const s2Texts = ir.slides[1].elements.filter((el) => el.type === "text");
    const s2Shapes = ir.slides[1].elements.filter((el) => el.type === "shape");
    const divTitle = s2Texts.find((t) => t.text === "Dark divider");
    const divLead = s2Texts.find((t) => t.text === "Readable lead without modifier");
    const divTag = s2Texts.find((t) => t.text === "Part 01");
    const divRule = s2Shapes.find((s) => s.w === 120 && s.h === 2);
    assert.ok(divTitle && divLead && divTag && divRule);
    assert.equal(divTitle.color, "#F6F6F2");
    assert.equal(divLead.color, "#F6F6F2");
    assert.equal(divRule.fill_color, "#D8FF3E");
    assert.ok(divTag.y > 160 && divLead.y < 540, `Expected centered divider (tag=${divTag.y}, lead=${divLead.y})`);

    // three_col_ruled (.fn-cols-3) places all 3 columns side-by-side horizontally
    const s3Texts = ir.slides[2].elements.filter((el) => el.type === "text");
    const [colA, colB, colC] = ["Col A", "Col B", "Col C"].map((label) =>
      s3Texts.find((t) => t.text === label)
    );
    assert.ok(colA && colB && colC);
    assert.ok(colA.x < colB.x && colB.x < colC.x);
    assert.ok(Math.abs(colA.y - colB.y) < 1 && Math.abs(colB.y - colC.y) < 1);

    // 3. Filtered grayscale <img> rasterizes to a local monochrome PNG without baking green overlay
    const monoImg = images.find((im) => im.w === 240 && im.h === 160);
    assert.ok(monoImg && fs.existsSync(monoImg.src) && monoImg.src.endsWith(".png"));
    assert.ok(texts.some((t) => t.text === "KEEP"), "Overlay text must remain editable");
    // Unfiltered plain <img> keeps its original data URI; broken filtered <img> is NOT rasterized (stays original data URI); empty-src skipped
    const plainImg = images.find((im) => im.w === 40 && im.h === 40 && im.src === TINY_PNG_DATA_URI);
    assert.ok(plainImg);
    const brokenImg = images.find((im) => im.src === "data:image/png;base64,notvalid");
    assert.ok(brokenImg, "Broken filtered <img> must fall through unrasterized instead of creating a blank PNG");
    assert.equal(images.length, 3);

    // Inspect center & overlay-area pixels of rasterized PNG to prove grayscale + isolation
    const [mid, corner] = await samplePngPixels(tmpRoot, monoImg.src, [
      { fx: 0.5, fy: 0.5 },
      { fx: 0.12, fy: 0.31 },
    ]);
    assert.ok(Math.abs(mid[0] - mid[1]) <= 2 && Math.abs(mid[1] - mid[2]) <= 2, `Expected grayscale center pixel, got ${mid.join(",")}`);
    assert.ok(mid[0] > 40 && mid[0] < 200, `Expected non-blank desaturated red luminance, got ${mid.join(",")}`);
    assert.ok(Math.abs(corner[0] - corner[1]) <= 2 && Math.abs(corner[1] - corner[2]) <= 2, `Overlay text leaked into raster pixel: ${corner.join(",")}`);

    // 4. PPTX OOXML: rot="-180000" on rotated nodes and <a:highlight> on 'confirmed' & 'reverse'
    await compilePptx({ irPath, outPath: pptxPath });
    const zipEntries = readZipEntries(fs.readFileSync(pptxPath));
    const slide1Xml = zipEntries.get("ppt/slides/slide1.xml")!.toString("utf-8");
    const rotCount = (slide1Xml.match(/rot="-180000"/g) ?? []).length;
    assert.ok(rotCount >= 2, `Expected at least 2 rot="-180000" elements (shape + text), got ${rotCount}`);
    const confirmedRun = slide1Xml.match(/<a:r>(?:(?!<\/a:r>).)*?<a:t>confirmed<\/a:t><\/a:r>/);
    assert.ok(confirmedRun && confirmedRun[0].includes("<a:highlight><a:srgbClr val=\"D8FF3E\"/></a:highlight>"));
    const reverseRun = slide1Xml.match(/<a:r>(?:(?!<\/a:r>).)*?<a:t>reverse<\/a:t><\/a:r>/);
    assert.ok(reverseRun && reverseRun[0].includes("<a:highlight><a:srgbClr val=\"1A1A18\"/></a:highlight>"));
    assert.ok(reverseRun && reverseRun[0].includes('val="F8FAFC"'));

    // 5. Google Slides: centered 2D affine rotation transform & FIXED_RANGE backgroundColor
    const reqs = buildPresentationRequests(ir);
    const rotatedShapeCreate = reqs.find(
      (r) =>
        r.createShape?.shapeType === "RECTANGLE" &&
        typeof r.createShape.elementProperties?.transform?.shearY === "number" &&
        r.createShape.elementProperties.transform.shearY < 0
    );
    assert.ok(rotatedShapeCreate, "Expected rotated RECTANGLE with negative shearY for -3 deg");
    const t = rotatedShapeCreate!.createShape!.elementProperties!.transform!;
    const sz = rotatedShapeCreate!.createShape!.elementProperties!.size!;
    const wEmu = sz.width!.magnitude!;
    const hEmu = sz.height!.magnitude!;
    const mappedCx = t.scaleX! * (wEmu / 2) + t.shearX! * (hEmu / 2) + t.translateX!;
    const mappedCy = t.shearY! * (wEmu / 2) + t.scaleY! * (hEmu / 2) + t.translateY!;
    assert.ok(Math.abs(mappedCx - pxToEmu(tapeShape.x + tapeShape.w / 2)) < 2000);
    assert.ok(Math.abs(mappedCy - pxToEmu(tapeShape.y + tapeShape.h / 2)) < 2000);

    const rotatedTextCreate = reqs.find(
      (r) =>
        r.createShape?.shapeType === "TEXT_BOX" &&
        typeof r.createShape.elementProperties?.transform?.shearY === "number" &&
        r.createShape.elementProperties.transform.shearY < 0
    );
    assert.ok(rotatedTextCreate, "Expected rotated TEXT_BOX with negative shearY");
    assert.ok(rotatedTextCreate!.createShape!.elementProperties!.transform!.shearX! > 0);

    const bgStyleReq = reqs.find(
      (r) =>
        r.updateTextStyle?.textRange?.type === "FIXED_RANGE" &&
        r.updateTextStyle.textRange.startIndex === 6 &&
        r.updateTextStyle.textRange.endIndex === 15
    );
    assert.ok(bgStyleReq, "Expected FIXED_RANGE updateTextStyle for 'confirmed' [6,15)");
    assert.ok(String(bgStyleReq!.updateTextStyle!.fields).split(",").includes("backgroundColor"));
    assert.ok(bgStyleReq!.updateTextStyle!.style?.backgroundColor?.opaqueColor?.rgbColor);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("field-notes 11-slide showcase passes validation, CSS parity, QA, monochrome raster, and PPTX compilation", async () => {
  const planPath = path.resolve("fixtures/field_notes_plan.json");
  const htmlPath = path.resolve("fixtures/field_notes_showcase.html");
  const validation = validatePlanFile(planPath, BUILTIN_ONLY);
  assert.equal(validation.valid, true, JSON.stringify(validation.errors));
  assert.equal(validation.template_id, "field-notes");

  const expectedCss = buildTemplateCssFile({ planPath, resolveOptions: BUILTIN_ONLY }).css.trim();
  const showcaseHtml = fs.readFileSync(htmlPath, "utf-8");
  const embeddedMatch = showcaseHtml.match(
    /\/\* BEGIN GENERATED TEMPLATE CSS \*\/\r?\n([\s\S]*?)\r?\n\/\* END GENERATED TEMPLATE CSS \*\//
  );
  assert.ok(embeddedMatch, "Showcase HTML must wrap generated template CSS in markers");
  assert.equal(
    embeddedMatch[1].replace(/\r\n/g, "\n").trim(),
    expectedCss,
    "Embedded showcase CSS must match CLI output"
  );

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-fn-showcase-"));
  try {
    const qaDir = path.join(tmpRoot, "qa");
    const rasterDir = path.join(tmpRoot, "raster");
    const irPath = path.join(tmpRoot, "layout_ir.json");
    const pptxPath = path.join(tmpRoot, "field-notes.pptx");

    const qa = await runQaScreenshot({ htmlPath, outDir: qaDir });
    assert.equal(qa.total_slides, 11);
    assert.deepEqual(qa.overflow_slides, []);

    const ir = await extractDom({ htmlPath, outPath: irPath, rasterDir });
    assert.equal(ir.slides.length, 11);
    // Single dark pause slide (slide 6) on #1A1E19; solid warm paper everywhere else; zero cached bg patterns
    assert.equal(ir.slides[5].background_color, "#1A1E19");
    assert.equal(ir.slides.some((s) => Boolean(s.background_image)), false);

    // 4 filtered grayscale photos (slides 1, 3, 7, 11) all rasterized to local PNGs
    for (const photoSlideIdx of [1, 3, 7, 11]) {
      const imgs = ir.slides[photoSlideIdx - 1].elements.filter((e) => e.type === "image");
      assert.equal(imgs.length, 1, `Slide ${photoSlideIdx} must contain 1 rasterized photo`);
      assert.ok(imgs[0].src.endsWith(".png") && fs.existsSync(imgs[0].src));
    }
    const coverRaster = ir.slides[0].elements.find((e) => e.type === "image");
    assert.ok(coverRaster && coverRaster.type === "image");
    const samples = await samplePngPixels(tmpRoot, coverRaster.src, [
      { fx: 0.1, fy: 0.5 },
      { fx: 0.5, fy: 0.4 },
      { fx: 0.85, fy: 0.45 },
    ]);
    for (const [r, g, b] of samples) {
      assert.ok(Math.abs(r - g) <= 2 && Math.abs(g - b) <= 2, `Expected grayscale sample, got ${r},${g},${b}`);
    }

    // Slide 3 inline <mark> stays a single editable TextNode with #D8FF3E run highlight
    const s3Title = ir.slides[2].elements.find(
      (e) => e.type === "text" && e.text === "Was it saved?"
    );
    assert.ok(s3Title && s3Title.type === "text" && s3Title.runs);
    assert.equal(s3Title.runs.find((r) => r.text === "saved")?.background_color, "#D8FF3E");

    // Slide 6 dark kicker uses #D8FF3E and rotates -3 deg; Slide 11 stamp rotates -4 deg
    const s6Kicker = ir.slides[5].elements.find(
      (e) => e.type === "text" && e.text === "Hold the silence."
    );
    assert.ok(s6Kicker && s6Kicker.type === "text");
    assert.equal(s6Kicker.color, "#D8FF3E");
    assert.equal(s6Kicker.rotation_deg, -3);
    const s11Stamp = ir.slides[10].elements.find(
      (e) => e.type === "text" && e.text === "Read it aloud."
    );
    assert.ok(s11Stamp && s11Stamp.type === "text");
    assert.equal(s11Stamp.rotation_deg, -4);

    // Slide 10 bar chart emits 4 sharp 0px-radius native bar shapes
    const s10Bars = ir.slides[9].elements.filter(
      (e): e is Extract<typeof e, { type: "shape" }> =>
        e.type === "shape" && e.h === 28 && e.border_radius_px === 0
    );
    assert.equal(s10Bars.length, 4);
    assert.equal(s10Bars[0].fill_color, "#D8FF3E");

    await compilePptx({ irPath, outPath: pptxPath });
    const zipEntries = readZipEntries(fs.readFileSync(pptxPath));
    const slide3Xml = zipEntries.get("ppt/slides/slide3.xml")!.toString("utf-8");
    assert.ok(slide3Xml.includes('<a:highlight><a:srgbClr val="D8FF3E"/></a:highlight>'));
    const slide11Xml = zipEntries.get("ppt/slides/slide11.xml")!.toString("utf-8");
    assert.ok(slide11Xml.includes('rot="-240000"'), "Slide 11 stamp must emit -4 deg (rot=-240000)");
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("table fidelity: borderless & bordered tables preserve col widths, row heights, borders, fonts, and padding in IR, PPTX & GSlides", async () => {
  const baseTable = {
    id: "t1",
    type: "table" as const,
    z_index: 1,
    x: 0,
    y: 0,
    w: 600,
    h: 140,
    rows: 2,
    cols: 2,
    cells: [
      { row: 0, col: 0, text: "A", fill_color: "#0E1626", text_color: "#F8FAFC", font_size_px: 16, bold: true },
      { row: 1, col: 0, text: "B", fill_color: "#F4F6FA", text_color: "#0E1626", font_size_px: 16, bold: false },
    ],
  };
  assert.throws(() => TableNodeSchema.parse({ ...baseTable, col_widths_px: [600] }));
  assert.throws(() => TableNodeSchema.parse({ ...baseTable, row_heights_px: [50, 50, 40] }));
  assert.throws(() => TableNodeSchema.parse({ ...baseTable, col_widths_px: [0, 600] }));
  assert.throws(() =>
    LayoutIRSchema.parse({
      canvas: { width_px: 1280, height_px: 720 },
      slides: [{ index: 1, background_color: "#FFFFFF", elements: [{ ...baseTable, col_widths_px: [200] }] }],
    })
  );

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-table-"));
  try {
    const htmlPath = path.join(tmpRoot, "tables.html");
    const irPath = path.join(tmpRoot, "ir.json");
    const rasterDir = path.join(tmpRoot, "raster");
    const pptxPath = path.join(tmpRoot, "tables.pptx");
    const legacyPptxPath = path.join(tmpRoot, "legacy.pptx");
    const edgePptxPath = path.join(tmpRoot, "edge.pptx");

    fs.writeFileSync(
      htmlPath,
      `<!DOCTYPE html><html><head><style>
        body { margin: 0; font-family: "Be Vietnam Pro", Arial, sans-serif; }
        .slide-container { width: 1280px; height: 720px; position: relative; overflow: hidden; box-sizing: border-box; padding: 48px 64px; background: #F4F6FA; }
        .zebra { width: 1000px; table-layout: fixed; border-collapse: collapse; border: none; font-family: "Be Vietnam Pro", Arial, sans-serif; }
        .zebra th, .zebra td { border: none; padding: 16px 24px; text-align: left; font-size: 18px; }
        .zebra thead tr { height: 56px; background: #0E1626; color: #F8FAFC; }
        .zebra tbody tr { height: 88px; }
        .zebra tbody tr:nth-child(odd) { background: #F4F6FA; }
        .zebra tbody tr:nth-child(even) { background: #DFE8F6; }
        .ruled { width: 600px; table-layout: fixed; border-collapse: collapse; }
        .ruled th { background: #1E3A63; color: #FFFFFF; padding: 12px 16px; border: none; }
        .ruled td { background: #FFFFFF; color: #0E1626; padding: 12px 16px; border-bottom: 2px solid #94A3B8; }
        .row-ruled { width: 400px; table-layout: fixed; border-collapse: collapse; border: none; }
        .row-ruled th, .row-ruled td { border: none; padding: 8px 12px; }
        .row-ruled tr { border-bottom: 1px solid #64748B; }
        .thead-ruled { width: 400px; table-layout: fixed; border-collapse: collapse; border: none; }
        .thead-ruled th, .thead-ruled td { border: none; padding: 8px 12px; }
        .thead-ruled thead { border-bottom: 2px solid #334155; }
        .colspan-fallback { width: 600px; table-layout: fixed; border-collapse: collapse; border: none; }
        .colspan-fallback th, .colspan-fallback td { border: none; padding: 0 16px; height: 40px; }
      </style></head><body>
        <section class="slide-container" data-slide-index="1">
          <table class="zebra">
            <colgroup><col style="width: 200px;"><col style="width: 300px;"><col style="width: 500px;"></colgroup>
            <thead><tr><th>Owner</th><th>Deliverable</th><th>Acceptance check</th></tr></thead>
            <tbody>
              <tr><td>Ops</td><td>Runbook</td><td>Verify cold start recovery</td></tr>
              <tr><td>Field</td><td>Checklist</td><td>Complete shift handoff</td></tr>
            </tbody>
          </table>
        </section>
        <section class="slide-container" data-slide-index="2">
          <table class="ruled">
            <colgroup><col style="width: 200px;"><col style="width: 400px;"></colgroup>
            <thead><tr><th>Key</th><th>Detail</th></tr></thead>
            <tbody><tr><td>SLA</td><td>99.9% monthly uptime</td></tr></tbody>
          </table>
        </section>
        <section class="slide-container" data-slide-index="3">
          <table class="row-ruled"><tbody><tr><td>R1</td></tr></tbody></table>
          <table class="thead-ruled"><thead><tr><th>H1</th></tr></thead><tbody><tr><td>B1</td></tr></tbody></table>
          <table class="colspan-fallback">
            <colgroup><col span="2" style="width: 150px;"><col style="width: 300px;"></colgroup>
            <tbody><tr><td colspan="2">Merged</td><td>Tail</td></tr></tbody>
          </table>
        </section>
      </body></html>`,
      "utf-8"
    );

    const ir = await extractDom({ htmlPath, outPath: irPath, rasterDir });
    const t1 = ir.slides[0].elements.find((e): e is Extract<typeof e, { type: "table" }> => e.type === "table");
    const t2 = ir.slides[1].elements.find((e): e is Extract<typeof e, { type: "table" }> => e.type === "table");
    const s3Tables = ir.slides[2].elements.filter(
      (e): e is Extract<typeof e, { type: "table" }> => e.type === "table"
    );
    assert.ok(t1 && t2 && s3Tables.length === 3);

    assert.equal(t1.border_color, null);
    assert.equal(t1.border_width_px, 0);
    assert.equal(t1.col_widths_px?.length, 3);
    assert.ok(Math.abs(t1.col_widths_px![0] - 200) <= 2);
    assert.ok(Math.abs(t1.col_widths_px![1] - 300) <= 2);
    assert.ok(Math.abs(t1.col_widths_px![2] - 500) <= 2);
    assert.equal(t1.row_heights_px?.length, 3);
    assert.ok(Math.abs(t1.row_heights_px![0] - 56) <= 3);
    assert.ok(Math.abs(t1.row_heights_px![1] - 88) <= 3);
    assert.equal(t1.cell_padding_x_px, 24);
    assert.equal(t1.cell_padding_y_px, 16);
    assert.equal(t1.cells[0].font_family, "Be Vietnam Pro");

    assert.equal(t2.border_color, "#94A3B8");
    assert.equal(t2.border_width_px, 2);
    assert.ok(t2.col_widths_px && Math.abs(t2.col_widths_px[0] - 200) <= 2);

    // Collapsed <tr> and <thead> borders and <col span="2"> fallback widths are detected
    assert.equal(s3Tables[0].border_color, "#64748B");
    assert.equal(s3Tables[0].border_width_px, 1);
    assert.equal(s3Tables[1].border_color, "#334155");
    assert.equal(s3Tables[1].border_width_px, 2);
    assert.equal(s3Tables[2].col_widths_px?.length, 3);
    assert.ok(Math.abs(s3Tables[2].col_widths_px![0] - 150) <= 2);
    assert.ok(Math.abs(s3Tables[2].col_widths_px![1] - 150) <= 2);
    assert.ok(Math.abs(s3Tables[2].col_widths_px![2] - 300) <= 2);

    await compilePptx({ irPath, outPath: pptxPath });
    const zipEntries = readZipEntries(fs.readFileSync(pptxPath));
    const s1Xml = zipEntries.get("ppt/slides/slide1.xml")!.toString("utf-8");
    const s1Cols = Array.from(s1Xml.matchAll(/<a:gridCol w="(\d+)"/g)).map((m) => Number.parseInt(m[1], 10));
    assert.equal(s1Cols.length, 3);
    assert.equal(s1Cols.reduce((a, b) => a + b, 0), 1000 * 9525);
    assert.ok(s1Cols[0] < s1Cols[1] && s1Cols[1] < s1Cols[2]);
    assert.ok(Math.abs(s1Cols[0] - 200 * 9525) <= 9525);
    const s1Rows = Array.from(s1Xml.matchAll(/<a:tr h="(\d+)"/g)).map((m) => Number.parseInt(m[1], 10));
    assert.equal(s1Rows.length, 3);
    assert.ok(s1Rows[0] < s1Rows[1]);
    // Graphic frame <a:ext cy> matches summed row heights (not PptxGenJS's 1-inch 914400 EMU default)
    const s1RowSumEmu = s1Rows.reduce((a, b) => a + b, 0);
    assert.ok(s1Xml.includes(`cy="${s1RowSumEmu}"`), `Expected <a:ext cy="${s1RowSumEmu}"> on Slide 1 table`);
    for (const edge of ["lnL", "lnR", "lnT", "lnB"]) {
      assert.match(s1Xml, new RegExp(`<a:${edge}[^>]*><a:noFill\\/><\\/a:${edge}>`));
    }
    assert.equal(s1Xml.includes("CBD5E1"), false, "Borderless table must not emit legacy CBD5E1 border");
    assert.ok(s1Xml.includes('typeface="Be Vietnam Pro"'));
    assert.ok(s1Xml.includes('marL="228600"'), "24px padding should map to 18pt (228600 EMU)");

    const s2Xml = zipEntries.get("ppt/slides/slide2.xml")!.toString("utf-8");
    const s2Cols = Array.from(s2Xml.matchAll(/<a:gridCol w="(\d+)"/g)).map((m) => Number.parseInt(m[1], 10));
    assert.equal(s2Cols.reduce((a, b) => a + b, 0), 600 * 9525);
    assert.ok(s2Xml.includes("94A3B8"), "Bordered table must emit extracted border color");

    // Legacy table omitting optional border/width fields preserves 0.5pt #CBD5E1 fallback
    await compilePptxFromIR(
      { canvas: { width_px: 1280, height_px: 720 }, slides: [{ index: 1, background_color: "#FFFFFF", elements: [baseTable] }] },
      legacyPptxPath
    );
    const legacyXml = readZipEntries(fs.readFileSync(legacyPptxPath)).get("ppt/slides/slide1.xml")!.toString("utf-8");
    assert.ok(legacyXml.includes("CBD5E1"));

    // PptxGenJS margin[0] < 1 pt unit-switch regression (0px and 1px vertical padding must not inflate marL 72x),
    // single-field custom border defaults, and w < cols proportional scaling
    await compilePptxFromIR(
      {
        canvas: { width_px: 1280, height_px: 720 },
        slides: [
          {
            index: 1,
            background_color: "#FFFFFF",
            elements: [{ ...baseTable, cell_padding_y_px: 0, cell_padding_x_px: 16, border_color: "#DC2626" }],
          },
          {
            index: 2,
            background_color: "#FFFFFF",
            elements: [{ ...baseTable, cell_padding_y_px: 1, cell_padding_x_px: 16, w: 1, cols: 2, col_widths_px: [500, 500], border_width_px: 2 }],
          },
        ],
      },
      edgePptxPath
    );
    const edgeZip = readZipEntries(fs.readFileSync(edgePptxPath));
    const edgeS1 = edgeZip.get("ppt/slides/slide1.xml")!.toString("utf-8");
    assert.ok(edgeS1.includes('marL="152400"'), "padY=0, padX=16 must emit 152400 EMU (not 10972800)");
    assert.ok(edgeS1.includes('marT="0"'));
    assert.ok(edgeS1.includes("DC2626"), "Single-field border_color must be applied in PPTX");
    const edgeS2 = edgeZip.get("ppt/slides/slide2.xml")!.toString("utf-8");
    assert.ok(edgeS2.includes('marL="152400"'), "padY=1, padX=16 must emit 152400 EMU (not 10972800)");
    assert.ok(edgeS2.includes('marT="9525"'));
    assert.ok(edgeS2.includes('w="19050"') && edgeS2.includes("CBD5E1"), "Single-field border_width_px must emit 1.5pt with default CBD5E1");
    const edgeS2Cols = Array.from(edgeS2.matchAll(/<a:gridCol w="(\d+)"/g)).map((m) => Number.parseInt(m[1], 10));
    assert.ok(edgeS2Cols.reduce((a, b) => a + b, 0) <= 9526, "w < cols must stay scaled to w");

    // Google Slides requests: borderless alpha=0, column/row sizing, rebalancing, fontFamily, MIDDLE alignment, fields masks
    const reqs = buildPresentationRequests(ir);
    assert.ok(
      reqs.some(
        (r) =>
          r.updateTableBorderProperties?.objectId === "el_001_0001" &&
          r.updateTableBorderProperties.tableBorderProperties?.tableBorderFill?.solidFill?.alpha === 0 &&
          r.updateTableBorderProperties.fields === "tableBorderFill.solidFill.color,tableBorderFill.solidFill.alpha"
      )
    );
    const colReqs = reqs.filter((r) => r.updateTableColumnProperties?.objectId === "el_001_0001");
    assert.equal(colReqs.length, 3);
    assert.ok(
      Math.abs(
        (colReqs[2].updateTableColumnProperties?.tableColumnProperties?.columnWidth?.magnitude ?? 0) - pxToEmu(500)
      ) <= pxToEmu(2)
    );
    assert.equal(reqs.filter((r) => r.updateTableRowProperties?.objectId === "el_001_0001").length, 3);
    assert.ok(
      reqs.some(
        (r) =>
          r.updateTextStyle?.objectId === "el_001_0001" &&
          r.updateTextStyle.style?.fontFamily === "Be Vietnam Pro" &&
          String(r.updateTextStyle.fields).split(",").includes("fontFamily")
      )
    );
    assert.ok(
      reqs.some(
        (r) =>
          r.updateTableCellProperties?.objectId === "el_001_0001" &&
          r.updateTableCellProperties.tableCellProperties?.contentAlignment === "MIDDLE" &&
          String(r.updateTableCellProperties.fields).split(",").includes("contentAlignment")
      )
    );
    assert.ok(
      reqs.some(
        (r) =>
          r.updateTableBorderProperties?.objectId === "el_002_0001" &&
          Boolean(r.updateTableBorderProperties.tableBorderProperties?.tableBorderFill?.solidFill?.color) &&
          (r.updateTableBorderProperties.tableBorderProperties?.weight?.magnitude ?? 0) > 0 &&
          r.updateTableBorderProperties.fields === "tableBorderFill.solidFill.color,weight"
      )
    );

    const narrowReqs = buildPresentationRequests({
      canvas: { width_px: 1280, height_px: 720 },
      slides: [
        {
          index: 1,
          background_color: "#FFFFFF",
          elements: [
            { ...baseTable, col_widths_px: [20, 580], border_color: null },
            { ...baseTable, id: "t2", z_index: 2, col_widths_px: [1, 3], border_color: "#DC2626" },
            { ...baseTable, id: "t3", z_index: 3, border_width_px: 2 },
          ],
        },
      ],
    });
    const narrowCols = narrowReqs
      .filter((r) => r.updateTableColumnProperties?.objectId === "el_001_0001")
      .map((r) => r.updateTableColumnProperties?.tableColumnProperties?.columnWidth?.magnitude ?? 0);
    assert.deepEqual(narrowCols, [406400, pxToEmu(600) - 406400]);
    const scaledCols = narrowReqs
      .filter((r) => r.updateTableColumnProperties?.objectId === "el_001_0002")
      .map((r) => r.updateTableColumnProperties?.tableColumnProperties?.columnWidth?.magnitude ?? 0);
    assert.deepEqual(scaledCols, [pxToEmu(150), pxToEmu(600) - pxToEmu(150)]);
    assert.equal(scaledCols[0] + scaledCols[1], pxToEmu(600));
    assert.ok(
      narrowReqs.some(
        (r) =>
          r.updateTableCellProperties?.objectId === "el_001_0001" &&
          r.updateTableCellProperties.tableCellProperties?.contentAlignment === "MIDDLE"
      )
    );
    assert.ok(
      narrowReqs.some(
        (r) =>
          r.updateTableBorderProperties?.objectId === "el_001_0002" &&
          r.updateTableBorderProperties.fields === "tableBorderFill.solidFill.color"
      )
    );
    assert.ok(
      narrowReqs.some(
        (r) =>
          r.updateTableBorderProperties?.objectId === "el_001_0003" &&
          r.updateTableBorderProperties.fields === "weight" &&
          r.updateTableBorderProperties.tableBorderProperties?.weight?.magnitude === pxToPt(2)
      )
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("mission-brief 12-slide showcase passes validation, CSS parity, QA, borderless tables, SVG rasters, and PPTX compilation", async () => {
  const planPath = path.resolve("fixtures/mission_brief_plan.json");
  const htmlPath = path.resolve("fixtures/mission_brief_showcase.html");
  const validation = validatePlanFile(planPath, BUILTIN_ONLY);
  assert.equal(validation.valid, true, JSON.stringify(validation.errors));
  assert.deepEqual(validation.warnings, []);
  assert.equal(validation.template_id, "mission-brief");

  const expectedCss = buildTemplateCssFile({ planPath, resolveOptions: BUILTIN_ONLY }).css.trim();
  const showcaseHtml = fs.readFileSync(htmlPath, "utf-8");
  const embeddedMatch = showcaseHtml.match(
    /\/\* BEGIN GENERATED TEMPLATE CSS \*\/\r?\n([\s\S]*?)\r?\n\/\* END GENERATED TEMPLATE CSS \*\//
  );
  assert.ok(embeddedMatch, "Showcase HTML must wrap generated template CSS in markers");
  assert.equal(
    embeddedMatch[1].replace(/\r\n/g, "\n").trim(),
    expectedCss,
    "Embedded showcase CSS must match CLI output"
  );

  // Confirm no third-party reference brand names leak into showcase, plan, or template package
  for (const rel of [
    "fixtures/mission_brief_showcase.html",
    "fixtures/mission_brief_plan.json",
    "templates/mission-brief/template.json",
    "templates/mission-brief/style.css",
    "templates/mission-brief/GUIDE.md",
  ]) {
    assert.equal(/dockshift|officedex/i.test(fs.readFileSync(path.resolve(rel), "utf-8")), false, `Leak in ${rel}`);
  }

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-mb-showcase-"));
  try {
    const qaDir = path.join(tmpRoot, "qa");
    const rasterDir = path.join(tmpRoot, "raster");
    const irPath = path.join(tmpRoot, "layout_ir.json");
    const pptxPath = path.join(tmpRoot, "mission-brief.pptx");

    const qa = await runQaScreenshot({ htmlPath, outDir: qaDir });
    assert.equal(qa.total_slides, 12);
    assert.deepEqual(qa.overflow_slides, []);

    const ir = await extractDom({ htmlPath, outPath: irPath, rasterDir });
    assert.equal(ir.slides.length, 12);
    // Dark bookends (1, 12) and optional dark divider (7) on #0E1626; solid ground everywhere else; zero cached bg patterns
    for (const darkIdx of [1, 7, 12]) {
      assert.equal(ir.slides[darkIdx - 1].background_color, "#0E1626");
    }
    assert.equal(ir.slides[2].background_color, "#F4F6FA");
    assert.equal(ir.slides.some((s) => Boolean(s.background_image)), false);

    // Every light content slide opens with a full-width 1280x14 top rail
    for (const lightIdx of [2, 3, 4, 5, 6, 8, 9, 10, 11]) {
      const rail = ir.slides[lightIdx - 1].elements.find(
        (e) => e.type === "shape" && e.x === 0 && e.y === 0 && e.w === 1280 && e.h === 14
      );
      assert.ok(rail, `Slide ${lightIdx} must contain a 1280x14 top rail`);
    }

    // Inline SVG radial instruments rasterized strictly inside the 1280x720 frame
    assert.equal(ir.slides[0].elements.filter((e) => e.type === "image").length, 1);
    assert.equal(ir.slides[3].elements.filter((e) => e.type === "image").length, 1);
    assert.equal(ir.slides[7].elements.filter((e) => e.type === "image").length, 4);
    assert.equal(ir.slides[11].elements.filter((e) => e.type === "image").length, 1);
    const coverImg = ir.slides[0].elements.find((e) => e.type === "image")!;
    assert.ok(coverImg.x >= 0 && coverImg.y >= 0 && coverImg.x + coverImg.w <= 1280 && coverImg.y + coverImg.h <= 720);

    // Slides 5 & 10 extract as borderless native tables with custom column widths (Slide 10 col 3 > col 4)
    const s5Table = ir.slides[4].elements.find((e): e is Extract<typeof e, { type: "table" }> => e.type === "table");
    const s10Table = ir.slides[9].elements.find((e): e is Extract<typeof e, { type: "table" }> => e.type === "table");
    assert.ok(s5Table && s10Table);
    assert.equal(s5Table.border_color, null);
    assert.equal(s5Table.border_width_px, 0);
    assert.equal(s10Table.border_color, null);
    assert.equal(s10Table.border_width_px, 0);
    assert.ok(s10Table.col_widths_px && s10Table.col_widths_px[2] > s10Table.col_widths_px[3] * 2);

    // Slide 9 grouped bar chart emits 6 flush-paired sharp 0px-radius native bar shapes (3 ink, 3 accent)
    const s9Bars = ir.slides[8].elements.filter(
      (e): e is Extract<typeof e, { type: "shape" }> =>
        e.type === "shape" && e.w === 88 && e.border_radius_px === 0 && e.h >= 15
    );
    assert.equal(s9Bars.length, 6);
    assert.equal(s9Bars.filter((b) => b.fill_color === "#0E1626").length, 3);
    assert.equal(s9Bars.filter((b) => b.fill_color === "#E84B1C").length, 3);

    await compilePptx({ irPath, outPath: pptxPath });
    const zipEntries = readZipEntries(fs.readFileSync(pptxPath));
    const slide10Xml = zipEntries.get("ppt/slides/slide10.xml")!.toString("utf-8");
    assert.match(slide10Xml, /<a:lnL[^>]*><a:noFill\/><\/a:lnL>/);
    assert.equal(slide10Xml.includes("CBD5E1"), false);
    const s10GridCols = Array.from(slide10Xml.matchAll(/<a:gridCol w="(\d+)"/g)).map((m) =>
      Number.parseInt(m[1], 10)
    );
    assert.equal(s10GridCols.length, 4);
    assert.equal(s10GridCols.reduce((a, b) => a + b, 0), 1160 * 9525);
    assert.ok(s10GridCols[2] > s10GridCols[3] * 2);

    // Dark-blue accent override on light Slide 4 radar dial resolves --mb-signal to #1D4ED8 (not #F8FAFC)
    const darkAccentCss = renderTemplateCss({
      templateId: "mission-brief",
      palettePresetId: "midnight-signal",
      paletteOverride: { accent: "#1D4ED8" },
      resolveOptions: BUILTIN_ONLY,
    }).trim();
    const swappedHtmlPath = path.join(tmpRoot, "dark-accent.html");
    const swappedHtml = showcaseHtml.replace(
      /\/\* BEGIN GENERATED TEMPLATE CSS \*\/[\s\S]*?\/\* END GENERATED TEMPLATE CSS \*\//,
      () => `/* BEGIN GENERATED TEMPLATE CSS */\n${darkAccentCss}\n/* END GENERATED TEMPLATE CSS */`
    );
    fs.writeFileSync(swappedHtmlPath, swappedHtml, "utf-8");
    const swappedIr = await extractDom({
      htmlPath: swappedHtmlPath,
      outPath: path.join(tmpRoot, "swapped_ir.json"),
      rasterDir: path.join(tmpRoot, "swapped_raster"),
    });
    const swappedKpi = swappedIr.slides[2].elements.find(
      (e): e is Extract<typeof e, { type: "text" }> => e.type === "text" && e.text === "$180K"
    );
    assert.equal(swappedKpi?.color, "#1D4ED8");
    const swappedDial = swappedIr.slides[3].elements.find((e) => e.type === "image");
    assert.ok(swappedDial && swappedDial.type === "image");
    const [[dr, dg, db]] = await samplePngPixels(tmpRoot, swappedDial.src, [{ fx: 0.68, fy: 0.36 }]);
    assert.ok(db > dr + 120 && dg < 120, `Expected dark-blue radar wedge (#1D4ED8), got rgb(${dr},${dg},${db})`);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("template manifest supports pastel-pop grammar enums and CRLF-safe CSS rendering", () => {
  const baseManifest = JSON.parse(
    fs.readFileSync(path.resolve("templates/clean-minimal/template.json"), "utf-8")
  );
  const parsed = TemplateManifestSchema.parse({
    ...baseManifest,
    id: "pastel-probe",
    grammar: {
      ...baseManifest.grammar,
      card_style: "pastel_panel",
      border_width_px: 1.5,
      radius: { card_px: 0, badge_px: 16, pill_px: 999 },
    },
    chrome: {
      ...baseManifest.chrome,
      header_style: "underlined_kicker",
      decorative_motif: "pastel_pills",
    },
  });
  assert.equal(parsed.grammar.card_style, "pastel_panel");
  assert.equal(parsed.chrome.header_style, "underlined_kicker");
  assert.equal(parsed.chrome.decorative_motif, "pastel_pills");

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-crlf-"));
  try {
    const dir = path.join(tmpRoot, "pastel-probe");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "template.json"), JSON.stringify(parsed));
    fs.writeFileSync(path.join(dir, "style.css"), ".slide-container {\r\n  background-color: var(--sg-ground);\r\n}\r\n");
    fs.writeFileSync(path.join(dir, "GUIDE.md"), "# Probe\r\n");
    const rendered = renderTemplateCss({ templateId: "pastel-probe", templatesDir: tmpRoot });
    assert.equal(rendered.includes("\r\n"), false, "renderTemplateCss must normalize CRLF to LF");
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("pastel-pop 13-slide showcase passes validation, CSS parity, QA, pastel washes, bordered table, SVG rasters, and PPTX compilation", async () => {
  const planPath = path.resolve("fixtures/pastel_pop_plan.json");
  const htmlPath = path.resolve("fixtures/pastel_pop_showcase.html");
  const validation = validatePlanFile(planPath, BUILTIN_ONLY);
  assert.equal(validation.valid, true, JSON.stringify(validation.errors));
  assert.deepEqual(validation.warnings, []);
  assert.equal(validation.template_id, "pastel-pop");

  const expectedCss = buildTemplateCssFile({ planPath, resolveOptions: BUILTIN_ONLY }).css.trim();
  const showcaseHtml = fs.readFileSync(htmlPath, "utf-8");
  const embeddedMatch = showcaseHtml.match(
    /\/\* BEGIN GENERATED TEMPLATE CSS \*\/\r?\n([\s\S]*?)\r?\n\/\* END GENERATED TEMPLATE CSS \*\//
  );
  assert.ok(embeddedMatch, "Showcase HTML must wrap generated template CSS in markers");
  assert.equal(
    embeddedMatch[1].replace(/\r\n/g, "\n").trim(),
    expectedCss,
    "Embedded showcase CSS must match CLI output"
  );

  // Confirm zero third-party reference brand names or stock attribution leak into shipped files
  for (const rel of [
    "fixtures/pastel_pop_showcase.html",
    "fixtures/pastel_pop_plan.json",
    "templates/pastel-pop/template.json",
    "templates/pastel-pop/style.css",
    "templates/pastel-pop/GUIDE.md",
  ]) {
    assert.equal(
      /dream travel|sarina gwan|slidescarnival|pexels|pixabay|sketchify/i.test(
        fs.readFileSync(path.resolve(rel), "utf-8")
      ),
      false,
      `Third-party reference leak in ${rel}`
    );
  }

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-pp-showcase-"));
  try {
    const qaDir = path.join(tmpRoot, "qa");
    const rasterDir = path.join(tmpRoot, "raster");
    const irPath = path.join(tmpRoot, "layout_ir.json");
    const pptxPath = path.join(tmpRoot, "pastel-pop.pptx");

    const qa = await runQaScreenshot({ htmlPath, outDir: qaDir });
    assert.equal(qa.total_slides, 13);
    assert.deepEqual(qa.overflow_slides, []);

    const ir = await extractDom({ htmlPath, outPath: irPath, rasterDir });
    assert.equal(ir.slides.length, 13);
    assert.equal(ir.slides.some((s) => Boolean(s.background_image)), false);

    // Verify rotating cream, espresso dark interstitial, and 6 pastel wash canvases
    assert.equal(ir.slides[0].background_color, "#FFFAF1");
    assert.equal(ir.slides[5].background_color, "#F5C7E2");
    assert.equal(ir.slides[6].background_color, "#3C201F");
    assert.equal(ir.slides[7].background_color, "#C7D157");
    assert.equal(ir.slides[8].background_color, "#C6EFFD");
    assert.equal(ir.slides[9].background_color, "#75BBEE");
    assert.equal(ir.slides[10].background_color, "#ECBEFC");
    assert.equal(ir.slides[11].background_color, "#FFB07A");

    // Slide 2 agenda cloud emits 6 thick 4px pastel-ringed capsule shapes
    const s2Pills = ir.slides[1].elements.filter(
      (e): e is Extract<typeof e, { type: "shape" }> =>
        e.type === "shape" && e.border_width_px === 4 && e.border_radius_px >= 20
    );
    assert.equal(s2Pills.length, 6);

    // Slide 4 snapshot emits 3 rounded pastel meter fills, 5 horizontal #75BBEE native bar shapes, and 1 rasterized star SVG
    const s4MeterFills = ir.slides[3].elements.filter(
      (e): e is Extract<typeof e, { type: "shape" }> =>
        e.type === "shape" &&
        Math.abs(e.h - 28) <= 1 &&
        e.border_radius_px >= 14 &&
        ["#C7D157", "#C6EFFD", "#ECBEFC"].includes(e.fill_color ?? "")
    );
    assert.equal(s4MeterFills.length, 3);
    const s4Bars = ir.slides[3].elements.filter(
      (e): e is Extract<typeof e, { type: "shape" }> =>
        e.type === "shape" && e.fill_color === "#75BBEE" && Math.abs(e.h - 34) <= 1
    );
    assert.equal(s4Bars.length, 5);
    // Exact axis alignment: 28% / 20% bar widths stay in exact 28:20 ratio (1.40x) and axis rule starts cleanly at bar x
    const s4AxisLine = ir.slides[3].elements.find(
      (e): e is Extract<typeof e, { type: "shape" }> =>
        e.type === "shape" && e.h <= 2 && e.w >= 400 && Math.abs(e.x - s4Bars[0].x) <= 2
    );
    assert.ok(s4AxisLine, "Slide 4 bar axis hairline must align cleanly with bar plot start x");
    assert.ok(Math.abs(s4Bars[0].w / s4Bars[2].w - 28 / 20) < 0.03);
    assert.equal(ir.slides[3].elements.filter((e) => e.type === "image").length, 1);

    // Slide 6 divided cream strategy box emits a center vertical 1.5px ink divider bar
    const s6CenterRule = ir.slides[5].elements.find(
      (e): e is Extract<typeof e, { type: "shape" }> =>
        e.type === "shape" && e.fill_color === "#3C201F" && e.w <= 2 && e.h >= 300
    );
    assert.ok(s6CenterRule, "Slide 6 split box must emit a center vertical divider shape");

    // Slide 9 timeline emits 3 circular 28x28 ink nodes
    const s9Nodes = ir.slides[8].elements.filter(
      (e): e is Extract<typeof e, { type: "shape" }> =>
        e.type === "shape" && e.fill_color === "#3C201F" && Math.abs(e.w - 28) <= 1 && Math.abs(e.h - 28) <= 1
    );
    assert.equal(s9Nodes.length, 3);

    // Slide 3 & 13 split layouts must not emit redundant full-height ground-colored rectangles behind copy
    for (const splitIdx of [3, 13]) {
      const redundantGround = ir.slides[splitIdx - 1].elements.find(
        (e): e is Extract<typeof e, { type: "shape" }> =>
          e.type === "shape" && e.fill_color === "#FFFAF1" && e.h >= 718 && e.w >= 600
      );
      assert.equal(redundantGround, undefined, `Slide ${splitIdx} must not emit redundant full-height ground shape`);
    }

    // Slide 10 extracts as a 1.5px #3C201F bordered semantic table with custom column widths (col 3 > col 2 * 2)
    const s10Table = ir.slides[9].elements.find(
      (e): e is Extract<typeof e, { type: "table" }> => e.type === "table"
    );
    assert.ok(s10Table);
    assert.equal(s10Table.rows, 5);
    assert.equal(s10Table.cols, 5);
    assert.equal(s10Table.border_color, "#3C201F");
    assert.ok(s10Table.border_width_px && s10Table.border_width_px >= 1);
    assert.ok(s10Table.col_widths_px && s10Table.col_widths_px[2] > s10Table.col_widths_px[1] * 2);

    // Every rasterized inline SVG stays bounded inside 1280x720
    for (const slide of ir.slides) {
      for (const img of slide.elements.filter((e) => e.type === "image")) {
        assert.ok(
          img.x >= 0 && img.y >= 0 && img.x + img.w <= 1280.5 && img.y + img.h <= 720.5,
          `Raster image out of bounds on slide ${slide.index}`
        );
      }
    }

    await compilePptx({ irPath, outPath: pptxPath });
    const zipEntries = readZipEntries(fs.readFileSync(pptxPath));
    assert.ok(zipEntries.has("ppt/slides/slide1.xml"));
    assert.ok(zipEntries.has("ppt/slides/slide13.xml"));
    const slide10Xml = zipEntries.get("ppt/slides/slide10.xml")!.toString("utf-8");
    assert.ok(slide10Xml.includes("3C201F"), "Slide 10 bordered table must emit #3C201F border/header color");
    const s10GridCols = Array.from(slide10Xml.matchAll(/<a:gridCol w="(\d+)"/g)).map((m) =>
      Number.parseInt(m[1], 10)
    );
    assert.equal(s10GridCols.length, 5);
    assert.ok(s10GridCols[2] > s10GridCols[1] * 2);

    // Broadside dark-accent palette swap automatically flips Slide 10 sky-wash title to #F8FAFC (on_accent)
    // and section_divider dark/sky variants keep .pp-lead, .pp-kicker, .pp-divider-rule, and .pp-pill--dark-tag legible
    const broadsideCss = renderTemplateCss({
      templateId: "pastel-pop",
      palettePresetId: "broadside",
      resolveOptions: BUILTIN_ONLY,
    }).trim();
    const swappedHtmlPath = path.join(tmpRoot, "broadside.html");
    const dividerProbeSlides = `
      <section class="slide-container pp-slide--divider pp-slide--dark" data-slide-index="14">
        <p class="pp-kicker">Chapter Two</p>
        <div class="pp-pill--dark-tag">Pause</div>
        <h2 class="pp-title">Dark Divider</h2>
        <div class="pp-divider-rule"></div>
        <p class="pp-lead">Readable dark divider copy</p>
      </section>
      <section class="slide-container pp-slide--divider pp-wash pp-wash--sky" data-slide-index="15">
        <p class="pp-kicker">Chapter Three</p>
        <h2 class="pp-title">Sky Divider</h2>
        <div class="pp-divider-rule"></div>
        <p class="pp-lead">Readable sky divider copy</p>
      </section>
    </body>`;
    const swappedHtml = showcaseHtml
      .replace(
        /\/\* BEGIN GENERATED TEMPLATE CSS \*\/[\s\S]*?\/\* END GENERATED TEMPLATE CSS \*\//,
        () => `/* BEGIN GENERATED TEMPLATE CSS */\n${broadsideCss}\n/* END GENERATED TEMPLATE CSS */`
      )
      .replace("</body>", dividerProbeSlides);
    fs.writeFileSync(swappedHtmlPath, swappedHtml, "utf-8");
    const swappedIr = await extractDom({
      htmlPath: swappedHtmlPath,
      outPath: path.join(tmpRoot, "swapped_ir.json"),
      rasterDir: path.join(tmpRoot, "swapped_raster"),
    });
    assert.equal(swappedIr.slides[9].background_color, "#1A1A18");
    const s10Title = swappedIr.slides[9].elements.find(
      (e): e is Extract<typeof e, { type: "text" }> => e.type === "text" && e.text === "Risks and mitigation"
    );
    assert.equal(s10Title?.color, "#F8FAFC");
    const s14Lead = swappedIr.slides[13].elements.find(
      (e): e is Extract<typeof e, { type: "text" }> => e.type === "text" && e.text === "Readable dark divider copy"
    );
    const s14Kicker = swappedIr.slides[13].elements.find(
      (e): e is Extract<typeof e, { type: "text" }> => e.type === "text" && e.text === "CHAPTER TWO"
    );
    const s14PillShape = swappedIr.slides[13].elements.find(
      (e): e is Extract<typeof e, { type: "shape" }> => e.type === "shape" && e.border_width_px === 3
    );
    assert.ok(s14Lead && contrastRatio(s14Lead.color, "#111111") >= 4.5);
    assert.ok(s14Kicker && contrastRatio(s14Kicker.color, "#111111") >= 4.5);
    assert.equal(s14PillShape?.fill_color, "#111111", ".pp-pill--dark-tag must fill with dark_ground for >= 4.5:1 AA");
    const s15Lead = swappedIr.slides[14].elements.find(
      (e): e is Extract<typeof e, { type: "text" }> => e.type === "text" && e.text === "Readable sky divider copy"
    );
    const s15Rule = swappedIr.slides[14].elements.find(
      (e): e is Extract<typeof e, { type: "shape" }> => e.type === "shape" && Math.abs(e.w - 96) <= 1 && Math.abs(e.h - 4) <= 1
    );
    assert.equal(s15Lead?.color, "#F8FAFC");
    assert.equal(s15Rule?.fill_color, "#F8FAFC");
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("template manifest supports extensible snake_case style tags, all-light dark_roles, and optional meta", () => {
  const base = JSON.parse(
    fs.readFileSync(path.resolve("templates/clean-minimal/template.json"), "utf-8")
  );
  const customManifest = {
    ...base,
    id: "acme-brand",
    name: "Acme Brand Deck",
    grammar: {
      ...base.grammar,
      card_style: "left_accent_stripe",
      alternating_rhythm: "striped_border",
    },
    chrome: {
      ...base.chrome,
      header_style: "corp_logo_bar",
      title_style: "metric_lead",
      footer_style: "company_disclaimer",
      brand_slot: "top_left",
      dark_roles: [],
      decorative_motif: "diagonal_ribbon",
      sub_section_nav: "left_rail",
      takeaway_banner: "top_ribbon",
    },
    layouts: [{ ...base.layouts[0], category: "case_study" }],
    meta: {
      author: "Acme Brand Team",
      version: "1.0.0",
      source_origin: "Converted from Q3_Brand_Deck.pptx",
      locked_palette: true,
    },
  };

  const parsed = TemplateManifestSchema.parse(customManifest);
  assert.equal(parsed.grammar.card_style, "left_accent_stripe");
  assert.equal(parsed.chrome.header_style, "corp_logo_bar");
  assert.deepEqual(parsed.chrome.dark_roles, []);
  assert.equal(parsed.layouts[0].category, "case_study");
  assert.deepEqual(parsed.meta, customManifest.meta);

  // Strict machine-consumed enums still reject unknown values
  assert.equal(
    TemplateManifestSchema.safeParse({
      ...customManifest,
      grammar: { ...customManifest.grammar, canvas_pattern: "checkerboard" },
    }).success,
    false
  );
  // Descriptive tags still enforce snake_case format
  assert.equal(
    TemplateManifestSchema.safeParse({
      ...customManifest,
      grammar: { ...customManifest.grammar, card_style: "Bad Style!" },
    }).success,
    false
  );
  assert.equal(
    TemplateManifestSchema.safeParse({
      ...customManifest,
      chrome: { ...customManifest.chrome, header_style: "UpperCase" },
    }).success,
    false
  );

  // JSON Schema mirrors open snake_case tags, empty dark_roles, and optional meta
  const templateJsonSchema = JSON.parse(
    fs.readFileSync(path.resolve("schemas/template.schema.json"), "utf-8")
  ) as {
    properties?: {
      meta?: { properties?: { locked_palette?: { type?: string } } };
      grammar?: { properties?: { card_style?: { anyOf?: unknown[] } } };
      chrome?: { properties?: { dark_roles?: { minItems?: number } } };
    };
  };
  assert.ok(Array.isArray(templateJsonSchema.properties?.grammar?.properties?.card_style?.anyOf));
  assert.equal(templateJsonSchema.properties?.chrome?.properties?.dark_roles?.minItems, undefined);
  assert.equal(templateJsonSchema.properties?.meta?.properties?.locked_palette?.type, "boolean");
});

test("layered template registry resolves precedence, isolates broken local drafts, cross-resolves palettes, and rewrites safe asset URIs", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-layered-"));
  try {
    const cliDir = path.join(tmpRoot, "cli-templates");
    const envDirA = path.join(tmpRoot, "env-a");
    const envDirB = path.join(tmpRoot, "env-b");
    const fakeHome = path.join(tmpRoot, "home");
    const fakeCwd = path.join(tmpRoot, "workspace-proj");
    const userDir = getDefaultUserTemplatesDir(fakeHome);
    const workspaceDir = getDefaultWorkspaceTemplatesDir(fakeCwd);

    // Deduplication when cwd === home, AND `--source user` still finds user root when cwd === home
    const dedupedRoots = resolveTemplateRoots({
      cwd: fakeHome,
      userTemplatesDir: userDir,
      env: {},
    });
    assert.deepEqual(
      dedupedRoots.map((r) => r.source),
      ["workspace", "builtin"]
    );
    const homeUserOnlyRoots = resolveTemplateRoots({
      cwd: fakeHome,
      userTemplatesDir: userDir,
      source: "user",
      env: {},
    });
    assert.deepEqual(homeUserOnlyRoots, [{ source: "user", dir: userDir }]);

    // Non-directory SLIDE_GENERATOR_TEMPLATES_DIR pointing to a regular file must not crash discovery or paths
    const bogusEnvFile = path.join(tmpRoot, "not-a-dir.txt");
    fs.writeFileSync(bogusEnvFile, "hello");
    const envFileDiscovery = discoverTemplates({
      cwd: fakeCwd,
      userTemplatesDir: userDir,
      env: { SLIDE_GENERATOR_TEMPLATES_DIR: bogusEnvFile },
    });
    assert.ok(envFileDiscovery.search_paths.some((p) => p.source === "env" && p.exists === false));
    assert.ok(getTemplatePaths({ cwd: fakeCwd, userTemplatesDir: userDir, env: { SLIDE_GENERATOR_TEMPLATES_DIR: bogusEnvFile } }).some((p) => p.source === "env" && p.exists === false && p.template_count === 0));

    // Full precedence ordering: cli > env (multi) > workspace > user > builtin
    const fullRoots = resolveTemplateRoots({
      cliTemplatesDirs: [cliDir],
      cwd: fakeCwd,
      userTemplatesDir: userDir,
      env: { SLIDE_GENERATOR_TEMPLATES_DIR: `${envDirA}${path.delimiter}${envDirB}` },
    });
    assert.deepEqual(
      fullRoots.map((r) => r.source),
      ["cli", "env", "env", "workspace", "user", "builtin"]
    );

    const baseManifest = JSON.parse(
      fs.readFileSync(path.resolve("templates/clean-minimal/template.json"), "utf-8")
    );
    const writeLocalTpl = (
      rootDir: string,
      id: string,
      overrides: Record<string, unknown> = {},
      css = `.slide-container { background-color: var(--sg-ground); color: var(--sg-text-primary); }`
    ) => {
      const dir = path.join(rootDir, id);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        path.join(dir, "template.json"),
        JSON.stringify({ ...baseManifest, id, name: `Custom ${id}`, ...overrides }, null, 2)
      );
      fs.writeFileSync(path.join(dir, "style.css"), css);
      fs.writeFileSync(path.join(dir, "GUIDE.md"), `# ${id}\n`);
      return dir;
    };

    // Create user template with unique brand palette + local asset containing a space in its filename
    const acmeDir = writeLocalTpl(
      userDir,
      "acme-brand",
      {
        default_palette_id: "acme-navy",
        palettes: [
          {
            id: "acme-navy",
            name: "Acme Navy",
            palette: {
              ground: "#F7F9FC",
              surface: "#FFFFFF",
              dark_ground: "#0B1F3A",
              primary: "#124E96",
              accent: "#E5532D",
              text_primary: "#0B1F3A",
              text_muted: "#4A5E7A",
            },
          },
        ],
        meta: { author: "Acme", locked_palette: true },
      },
      `@font-face { font-family: "Acme"; src: url("./assets/fonts/Acme.ttf"); }\n.slide-container { background-color: var(--sg-ground); background-image: url('./assets/Acme Logo.png'); }\n.ext { background-image: url("https://example.com/bg.png"); }`
    );
    fs.mkdirSync(path.join(acmeDir, "assets", "fonts"), { recursive: true });
    fs.writeFileSync(path.join(acmeDir, "assets", "Acme Logo.png"), Buffer.from(TINY_PNG_DATA_URI.split(",")[1], "base64"));
    fs.writeFileSync(path.join(acmeDir, "assets", "fonts", "Acme.ttf"), Buffer.from("fake-ttf"));

    // User template intentionally shadowing built-in clean-minimal
    writeLocalTpl(userDir, "clean-minimal", { name: "User Clean Minimal Override" });

    // Workspace template shadowing user acme-brand
    writeLocalTpl(workspaceDir, "acme-brand", { name: "Workspace Acme Override" });

    // Malformed user draft must NOT crash discovery
    const brokenDir = path.join(userDir, "broken-draft");
    fs.mkdirSync(brokenDir, { recursive: true });
    fs.writeFileSync(path.join(brokenDir, "template.json"), "{ not-valid-json");

    // Malformed higher-precedence draft shadowing built-in field-notes
    const brokenShadowDir = path.join(workspaceDir, "field-notes");
    fs.mkdirSync(brokenShadowDir, { recursive: true });
    fs.writeFileSync(path.join(brokenShadowDir, "template.json"), JSON.stringify({ ...baseManifest, id: "wrong" }));
    fs.writeFileSync(path.join(brokenShadowDir, "style.css"), "/* ok */");
    fs.writeFileSync(path.join(brokenShadowDir, "GUIDE.md"), "# ok");

    const opts = { cwd: fakeCwd, userTemplatesDir: userDir, env: {} };
    const discovery = discoverTemplates(opts);
    assert.ok(discovery.warnings.length >= 2, "Expected warnings for broken-draft and broken field-notes shadow");
    assert.ok(discovery.warnings.some((w) => w.id === "broken-draft" && w.source === "user"));
    assert.ok(discovery.warnings.some((w) => w.id === "field-notes" && w.source === "workspace"));

    const acmeSummary = discovery.templates.find((t) => t.id === "acme-brand");
    assert.ok(acmeSummary);
    assert.equal(acmeSummary.source, "workspace");
    assert.equal(acmeSummary.name, "Workspace Acme Override");
    assert.deepEqual(acmeSummary.overrides, ["user"]);
    assert.equal(acmeSummary.guide_path, path.join(workspaceDir, "acme-brand", "GUIDE.md"));

    const cleanSummary = discovery.templates.find((t) => t.id === "clean-minimal");
    assert.ok(cleanSummary);
    assert.equal(cleanSummary.source, "user");
    assert.deepEqual(cleanSummary.overrides, ["builtin"]);

    // Broken higher-precedence shadow falls back in list() with warning, but throws loudly on explicit loadTemplate()
    const fieldSummary = discovery.templates.find((t) => t.id === "field-notes");
    assert.equal(fieldSummary?.source, "builtin");
    assert.throws(() => loadTemplate("field-notes", opts), /does not match manifest id/);
    assert.throws(() => loadTemplate("missing-custom", opts), /Searched:/);

    // Cross-layer palette lookup: built-in neo-tactile using user palette "acme-navy", and user acme-brand using built-in "strategic-indigo"
    const userOnlyOpts = { cwd: path.join(tmpRoot, "empty-cwd"), userTemplatesDir: userDir, env: {} };
    const neoWithAcmeCss = renderTemplateCss({
      templateId: "neo-tactile",
      palettePresetId: "acme-navy",
      resolveOptions: userOnlyOpts,
    });
    assert.match(neoWithAcmeCss, /--sg-primary: #124E96;/);

    const acmeWithIndigoCss = renderTemplateCss({
      templateId: "acme-brand",
      palettePresetId: "strategic-indigo",
      resolveOptions: userOnlyOpts,
    });
    assert.match(acmeWithIndigoCss, /--sg-primary: #4F46E5;/);
    // Relative ./assets/... URLs rewritten to file:// URIs while https:// stays intact
    assert.match(acmeWithIndigoCss, /url\("file:\/\/\/.*assets\/Acme%20Logo\.png"\)/);
    assert.match(acmeWithIndigoCss, /url\("file:\/\/\/.*assets\/fonts\/Acme\.ttf"\)/);
    assert.match(acmeWithIndigoCss, /url\("https:\/\/example\.com\/bg\.png"\)/);

    // Assets listing, quoted parens, uppercase URL(), comment preservation, and path-traversal protection
    const assets = listTemplateAssets(acmeDir);
    assert.deepEqual(
      assets.map((a) => a.rel_path),
      ["assets/Acme Logo.png", "assets/fonts/Acme.ttf"]
    );
    assert.ok(assets[0].file_uri.startsWith("file:///"));
    const parenAndCommentCss = rewriteTemplateAssetUrls(
      `/* url("./assets/../../commented.png") */\n.a { background: URL("./assets/Company Logo (1).png"); }`,
      acmeDir
    );
    assert.match(parenAndCommentCss, /\/\* url\("\.\/assets\/\.\.\/\.\.\/commented\.png"\) \*\//);
    assert.match(parenAndCommentCss, /url\("file:\/\/\/.*assets\/Company%20Logo%20\(1\)\.png"\)/);
    assert.throws(
      () => rewriteTemplateAssetUrls(`.x { background: url("./assets/../../secret.txt"); }`, acmeDir),
      /escapes template assets directory/
    );

    // Plan validation against local template
    const localPlan = DeckPlanSchema.parse({
      meta: { title: "Acme Pitch", total_slides: 2 },
      design_system: {
        template: "acme-brand",
        palette_preset: "acme-navy",
        fonts: { heading: "Inter", body: "Inter" },
      },
      slides: [
        { index: 1, role: "cover", layout_type: "hero_cover", title: "Acme", key_points: [], speaker_notes: "" },
        { index: 2, role: "content", layout_type: "three_card_grid", title: "Highlights", key_points: ["Fast"], speaker_notes: "" },
      ],
    });
    const planCheck = validatePlanAgainstTemplate(localPlan, userOnlyOpts);
    assert.equal(planCheck.valid, true);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("initLocalTemplate scaffolds atomically with collision guards and checkTemplate catches forbidden CSS, contrast, and asset issues", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-init-check-"));
  try {
    const fakeHome = path.join(tmpRoot, "home");
    const fakeCwd = path.join(tmpRoot, "proj");
    const userDir = getDefaultUserTemplatesDir(fakeHome);
    const workspaceDir = getDefaultWorkspaceTemplatesDir(fakeCwd);
    const resolveOpts = { cwd: fakeCwd, userTemplatesDir: userDir, env: {} };

    // 1. Blank starter in user scope
    const created = initLocalTemplate({
      id: "my-brand",
      name: "My Brand Deck",
      scope: "user",
      resolveOptions: resolveOpts,
    });
    assert.equal(created.status, "ok");
    assert.equal(created.source, "user");
    assert.equal(created.dir, path.join(userDir, "my-brand"));
    assert.ok(fs.existsSync(path.join(created.dir, "template.json")));
    assert.ok(fs.existsSync(path.join(created.dir, "style.css")));
    assert.ok(fs.existsSync(path.join(created.dir, "GUIDE.md")));
    assert.ok(fs.existsSync(path.join(created.dir, "assets")));

    const starterCheck = checkTemplate({ templateId: "my-brand", strict: true, resolveOptions: resolveOpts });
    assert.equal(starterCheck.valid, true, JSON.stringify(starterCheck));
    assert.deepEqual(starterCheck.errors, []);
    assert.deepEqual(starterCheck.warnings, []);

    // 2. Collision guards (existing local, built-in shadowing, and built-in root target)
    assert.throws(
      () => initLocalTemplate({ id: "my-brand", scope: "user", resolveOptions: resolveOpts }),
      /already exists/
    );
    assert.throws(
      () => initLocalTemplate({ id: "clean-minimal", scope: "user", resolveOptions: resolveOpts }),
      /shadows a built-in template/
    );
    assert.throws(
      () => initLocalTemplate({ id: "Bad Name!", scope: "user", resolveOptions: resolveOpts }),
      /Invalid template id/
    );
    assert.throws(
      () => initLocalTemplate({ id: "no-overwrite-builtin", targetRootDir: DEFAULT_TEMPLATES_DIR, force: true }),
      /built-in templates directory/
    );

    // All 5 shipped built-in templates must pass --strict with zero errors and zero warnings
    for (const builtinId of ["clean-minimal", "field-notes", "mission-brief", "neo-tactile", "pastel-pop"]) {
      const builtinCheck = checkTemplate({
        templateId: builtinId,
        strict: true,
        resolveOptions: BUILTIN_ONLY,
      });
      assert.equal(builtinCheck.valid, true, `${builtinId}: ${JSON.stringify(builtinCheck)}`);
      assert.deepEqual(builtinCheck.errors, []);
      assert.deepEqual(builtinCheck.warnings, []);
    }

    // 3. Force overwrite local and clone --from clean-minimal into workspace scope (renames default palette so built-in presets are never shadowed)
    const cloned = initLocalTemplate({
      id: "client-deck",
      from: "clean-minimal",
      scope: "workspace",
      resolveOptions: resolveOpts,
    });
    assert.equal(cloned.source, "workspace");
    assert.equal(cloned.dir, path.join(workspaceDir, "client-deck"));
    assert.equal(cloned.cloned_from, "clean-minimal");
    const clonedLoaded = loadTemplate("client-deck", resolveOpts);
    assert.equal(clonedLoaded.manifest.id, "client-deck");
    assert.equal(clonedLoaded.manifest.default_palette_id, "client-deck-default");
    assert.equal(clonedLoaded.manifest.palettes.length, 1);
    assert.equal(clonedLoaded.manifest.meta?.source_origin, "Cloned from clean-minimal");
    const clonedCheck = checkTemplate({ templateId: "client-deck", strict: true, resolveOptions: resolveOpts });
    assert.equal(clonedCheck.valid, true, JSON.stringify(clonedCheck));
    assert.deepEqual(clonedCheck.warnings, []);

    const overwritten = initLocalTemplate({
      id: "my-brand",
      name: "My Brand V2",
      scope: "user",
      force: true,
      resolveOptions: resolveOpts,
    });
    assert.equal(overwritten.status, "ok");
    assert.equal(loadTemplate("my-brand", resolveOpts).manifest.name, "My Brand V2");

    // 4. checkTemplate catches forbidden PPTX CSS, hardcoded colors, low contrast, missing/unsafe assets, and custom font reminders
    const badCssDir = path.join(userDir, "my-brand");
    fs.writeFileSync(
      path.join(badCssDir, "style.css"),
      [
        `.slide-container {`,
        `  background-color: #FFFFFF;`,
        `  backdrop-filter: blur(8px);`,
        `  clip-path: polygon(0 0, 100% 0, 100% 100%);`,
        `  position: fixed;`,
        `  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);`,
        `  background-image: url("./assets/does-not-exist.png");`,
        `}`,
        `@keyframes spin { from { opacity: 0; } to { opacity: 1; } }`,
      ].join("\n")
    );
    fs.mkdirSync(path.join(badCssDir, "assets", "fonts"), { recursive: true });
    fs.writeFileSync(path.join(badCssDir, "assets", "fonts", "Brand.ttf"), Buffer.from("ttf"));

    // Also lower palette contrast to trigger LOW_CONTRAST warning
    const manifestPath = path.join(badCssDir, "template.json");
    const manifestObj = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
    manifestObj.palettes[0].palette.ground = "#FFFFFF";
    manifestObj.palettes[0].palette.text_primary = "#CCCCCC";
    fs.writeFileSync(manifestPath, JSON.stringify(manifestObj, null, 2));

    const badReport = checkTemplate({ templateDir: badCssDir });
    assert.equal(badReport.valid, false);
    const errorCodes = new Set(badReport.errors.map((e) => e.code));
    const warnCodes = new Set(badReport.warnings.map((w) => w.code));
    assert.ok(errorCodes.has("FORBIDDEN_CSS_BACKDROP_FILTER"));
    assert.ok(errorCodes.has("FORBIDDEN_CSS_CLIP_PATH"));
    assert.ok(errorCodes.has("FORBIDDEN_CSS_POSITION"));
    assert.ok(errorCodes.has("FORBIDDEN_CSS_ANIMATION"));
    assert.ok(errorCodes.has("FORBIDDEN_CSS_BLUR_SHADOW"));
    assert.ok(errorCodes.has("MISSING_ASSET"));
    assert.ok(warnCodes.has("HARDCODED_COLOR"));
    assert.ok(warnCodes.has("LOW_CONTRAST"));
    assert.ok(warnCodes.has("CUSTOM_FONT_ASSET"));

    // Hardcoded color alone passes default check with warning, fails strict check
    fs.writeFileSync(
      path.join(badCssDir, "style.css"),
      `.slide-container { background-color: #F7F9FC; color: var(--sg-text-primary); }\n`
    );
    manifestObj.palettes[0].palette.text_primary = "#0F172A";
    fs.writeFileSync(manifestPath, JSON.stringify(manifestObj, null, 2));
    const nonStrict = checkTemplate({ templateDir: badCssDir, strict: false });
    assert.equal(nonStrict.valid, true);
    assert.ok(nonStrict.warnings.some((w) => w.code === "HARDCODED_COLOR"));
    const strictCheck = checkTemplate({ templateDir: badCssDir, strict: true });
    assert.equal(strictCheck.valid, false);
    assert.ok(strictCheck.errors.some((e) => e.code === "HARDCODED_COLOR"));

    // Color-first box-shadow handling, custom property guards, preview body backdrop, and selector/URL #fragments
    fs.writeFileSync(path.join(badCssDir, "assets", "icons.svg"), "<svg/>");
    fs.writeFileSync(
      path.join(badCssDir, "style.css"),
      [
        `body { background: #1e293b; }`,
        `.slide-container {`,
        `  --card-box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);`,
        `  background-color: var(--sg-ground);`,
        `  color: var(--sg-text-primary);`,
        `  box-shadow: var(--sg-ink) 6px 6px 0 0;`,
        `}`,
        `.custom-var-color { box-shadow: var(--brand-shade) 6px 6px 0 0; }`,
        `#cafe { background-image: url("./assets/icons.svg#fade"); }`,
      ].join("\n")
    );
    const validColorFirst = checkTemplate({ templateDir: badCssDir, strict: true });
    assert.equal(validColorFirst.valid, true, JSON.stringify(validColorFirst));

    fs.writeFileSync(
      path.join(badCssDir, "style.css"),
      `.slide-container { background-color: var(--sg-ground); box-shadow: rgba(0, 0, 0, 0.25) 0 0 12px; }\n`
    );
    const colorFirstBlur = checkTemplate({ templateDir: badCssDir });
    assert.equal(colorFirstBlur.valid, false);
    assert.ok(colorFirstBlur.errors.some((e) => e.code === "FORBIDDEN_CSS_BLUR_SHADOW"));

    // Token-offset shadow with non-zero numeric blur must also be caught
    fs.writeFileSync(
      path.join(badCssDir, "style.css"),
      `.slide-container { background-color: var(--sg-ground); box-shadow: var(--sg-shadow-x) var(--sg-shadow-y) 12px 0 var(--sg-ink); }\n`
    );
    const varOffsetBlur = checkTemplate({ templateDir: badCssDir });
    assert.equal(varOffsetBlur.valid, false);
    assert.ok(varOffsetBlur.errors.some((e) => e.code === "FORBIDDEN_CSS_BLUR_SHADOW"));

    // Broken workspace template reports true source & dir on checkTemplate failure
    const brokenWsDir = path.join(workspaceDir, "broken-ws");
    fs.mkdirSync(brokenWsDir, { recursive: true });
    fs.writeFileSync(path.join(brokenWsDir, "template.json"), "{bad");
    const brokenWsCheck = checkTemplate({ templateId: "broken-ws", resolveOptions: resolveOpts });
    assert.equal(brokenWsCheck.valid, false);
    assert.equal(brokenWsCheck.source, "workspace");
    assert.equal(brokenWsCheck.dir, brokenWsDir);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("inspectPptxFile extracts slide dimensions, colors, fonts, structure, and sanitized media from real PPTX", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-pptx-inspect-"));
  try {
    const logoPath = path.join(tmpRoot, "brand-mark.png");
    fs.writeFileSync(logoPath, Buffer.from(TINY_PNG_DATA_URI.split(",")[1], "base64"));
    const pptxPath = path.join(tmpRoot, "reference.pptx");
    const ir: LayoutIR = LayoutIRSchema.parse({
      canvas: { width_px: 1280, height_px: 720 },
      slides: [
        {
          index: 1,
          background_color: "#0B1F3A",
          elements: [
            {
              id: "s1_box",
              type: "shape",
              z_index: 1,
              x: 40,
              y: 40,
              w: 220,
              h: 36,
              fill_color: "#E5532D",
              border_color: "#124E96",
              border_width_px: 2,
              border_radius_px: 8,
            },
            {
              id: "s1_title",
              type: "text",
              z_index: 2,
              x: 40,
              y: 120,
              w: 900,
              h: 90,
              text: "Quarterly Review",
              font_family: "Inter",
              font_size_px: 44,
              font_weight: 700,
              color: "#F8FAFC",
              align: "LEFT",
              line_height_px: 52,
            },
            {
              id: "s1_logo",
              type: "image",
              z_index: 3,
              x: 1080,
              y: 40,
              w: 140,
              h: 48,
              src: logoPath,
              object_fit: "contain",
            },
          ],
        },
        {
          index: 2,
          background_color: "#F7F9FC",
          elements: [
            {
              id: "s2_tbl",
              type: "table",
              z_index: 1,
              x: 64,
              y: 140,
              w: 800,
              h: 200,
              rows: 2,
              cols: 2,
              cells: [
                {
                  row: 0,
                  col: 0,
                  text: "Metric",
                  fill_color: "#124E96",
                  text_color: "#FFFFFF",
                  font_size_px: 18,
                  bold: true,
                },
                {
                  row: 1,
                  col: 0,
                  text: "ARR",
                  fill_color: "#FFFFFF",
                  text_color: "#0B1F3A",
                  font_size_px: 18,
                  bold: false,
                },
              ],
            },
          ],
        },
      ],
    });

    await compilePptxFromIR(ir, pptxPath);
    const extractedAssetsDir = path.join(tmpRoot, "extracted-assets");
    const report = inspectPptxFile(pptxPath, { outAssetsDir: extractedAssetsDir });

    assert.equal(report.slide_count, 2);
    assert.equal(report.aspect_ratio, "16:9");
    assert.ok(report.slide_size_in && Math.abs(report.slide_size_in.width - 13.33) < 0.05);
    assert.ok(report.top_colors.some((c) => c.hex === "#124E96"));
    assert.ok(report.top_colors.some((c) => c.hex === "#E5532D"));
    assert.ok(report.fonts.some((f) => f.name === "Inter"));
    assert.equal(report.slides.length, 2);
    assert.ok(report.slides[0].text_snippets.includes("Quarterly Review"));
    assert.ok(report.slides[0].image_count >= 1);
    assert.ok(report.slides[1].table_count >= 1);
    assert.ok(report.media.length >= 1);
    assert.ok(report.media[0].extracted_path && fs.existsSync(report.media[0].extracted_path));
    // Verify extracted file is strictly inside extractedAssetsDir and starts with PNG signature
    const pngHead = fs.readFileSync(report.media[0].extracted_path).subarray(0, 4);
    assert.deepEqual(Array.from(pngHead), [0x89, 0x50, 0x4e, 0x47]);

    // Corrupted / non-ZIP file throws a clear error
    const bogusPath = path.join(tmpRoot, "not-a-zip.pptx");
    fs.writeFileSync(bogusPath, "plain text, not a pptx");
    assert.throws(() => inspectPptxFile(bogusPath), /not a valid ZIP/);

    // ZIP-slip media path (ppt/media/../../evil.png) must never escape outAssetsDir
    const makeStoredZip = (files: Array<{ name: string; data: Buffer }>): Buffer => {
      const localParts: Buffer[] = [];
      const cdParts: Buffer[] = [];
      let offset = 0;
      for (const f of files) {
        const nameBuf = Buffer.from(f.name, "utf-8");
        const local = Buffer.alloc(30 + nameBuf.length);
        local.writeUInt32LE(0x04034b50, 0);
        local.writeUInt16LE(20, 4);
        local.writeUInt16LE(0, 8);
        local.writeUInt32LE(f.data.length, 18);
        local.writeUInt32LE(f.data.length, 22);
        local.writeUInt16LE(nameBuf.length, 26);
        nameBuf.copy(local, 30);
        localParts.push(local, f.data);

        const cd = Buffer.alloc(46 + nameBuf.length);
        cd.writeUInt32LE(0x02014b50, 0);
        cd.writeUInt16LE(20, 4);
        cd.writeUInt16LE(20, 6);
        cd.writeUInt16LE(0, 10);
        cd.writeUInt32LE(f.data.length, 20);
        cd.writeUInt32LE(f.data.length, 24);
        cd.writeUInt16LE(nameBuf.length, 28);
        cd.writeUInt32LE(offset, 42);
        nameBuf.copy(cd, 46);
        cdParts.push(cd);
        offset += local.length + f.data.length;
      }
      const cdBuf = Buffer.concat(cdParts);
      const eocd = Buffer.alloc(22);
      eocd.writeUInt32LE(0x06054b50, 0);
      eocd.writeUInt16LE(files.length, 8);
      eocd.writeUInt16LE(files.length, 10);
      eocd.writeUInt32LE(cdBuf.length, 12);
      eocd.writeUInt32LE(offset, 16);
      return Buffer.concat([...localParts, cdBuf, eocd]);
    };

    const slipPptxPath = path.join(tmpRoot, "zipslip.pptx");
    fs.writeFileSync(
      slipPptxPath,
      makeStoredZip([
        { name: "ppt/media/../../evil.png", data: Buffer.from("bad") },
        { name: "ppt/media/safe.png", data: Buffer.from("good") },
      ])
    );
    const slipOutDir = path.join(tmpRoot, "nested", "safe-assets");
    const slipReport = inspectPptxFile(slipPptxPath, { outAssetsDir: slipOutDir });
    assert.deepEqual(
      slipReport.media.map((m) => m.file_name),
      ["safe.png"]
    );
    assert.equal(fs.existsSync(path.join(tmpRoot, "evil.png")), false);
    assert.equal(fs.existsSync(path.join(tmpRoot, "nested", "evil.png")), false);
    assert.equal(fs.existsSync(path.join(slipOutDir, "safe.png")), true);

    // OOXML edge cases: reordered <p:sldIdLst>, empty majorFont without bleeding into minorFont, and single-pass XML entity decoding (&amp;lt;div&amp;gt; -> &lt;div&gt;)
    const ooxmlEdgePptx = path.join(tmpRoot, "edge-order.pptx");
    fs.writeFileSync(
      ooxmlEdgePptx,
      makeStoredZip([
        {
          name: "ppt/presentation.xml",
          data: Buffer.from(
            `<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><p:sldIdLst><p:sldId id="257" r:id="rId2"/><p:sldId id="256" r:id="rId1"/></p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/></p:presentation>`
          ),
        },
        {
          name: "ppt/_rels/presentation.xml.rels",
          data: Buffer.from(
            `<Relationships><Relationship Id="rId1" Target="slides/slide1.xml"/><Relationship Id="rId2" Target="slides/slide2.xml"/></Relationships>`
          ),
        },
        {
          name: "ppt/theme/theme1.xml",
          data: Buffer.from(
            `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:themeElements><a:clrScheme name="T"><a:dk1><a:srgbClr val="112233"/></a:dk1></a:clrScheme><a:fontScheme name="F"><a:majorFont><a:latin typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Roboto"/></a:minorFont></a:fontScheme></a:themeElements></a:theme>`
          ),
        },
        {
          name: "ppt/slides/slide1.xml",
          data: Buffer.from(
            `<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>Second In Deck</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>`
          ),
        },
        {
          name: "ppt/slides/slide2.xml",
          data: Buffer.from(
            `<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>&amp;lt;div&amp;gt; First In Deck</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>`
          ),
        },
      ])
    );
    const edgeReport = inspectPptxFile(ooxmlEdgePptx);
    assert.equal(edgeReport.theme_fonts.major, undefined, "Empty majorFont must not bleed into minorFont");
    assert.equal(edgeReport.theme_fonts.minor, "Roboto");
    assert.equal(edgeReport.slides.length, 2);
    assert.equal(edgeReport.slides[0].path, "ppt/slides/slide2.xml");
    assert.equal(edgeReport.slides[0].title_guess, "&lt;div&gt; First In Deck");
    assert.equal(edgeReport.slides[1].path, "ppt/slides/slide1.xml");
    assert.equal(edgeReport.slides[1].title_guess, "Second In Deck");
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("local custom template E2E: CLI wrappers, local logo asset -> QA -> IR -> PPTX, extract-pptx roundtrip, and installSkill non-interference", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-local-e2e-"));
  try {
    const fakeUserDir = path.join(tmpRoot, "user-home", ".slide-generator", "templates");
    const fakeCwd = path.join(tmpRoot, "client-work");
    fs.mkdirSync(fakeCwd, { recursive: true });
    const resolveOpts = { cwd: fakeCwd, userTemplatesDir: fakeUserDir, env: {} };

    // 1. paths + scaffold + inspect + check via scripts/templates.ts pure wrappers
    const pathsBefore = getTemplatePaths(resolveOpts);
    assert.ok(pathsBefore.some((p) => p.source === "user" && p.dir === fakeUserDir));
    assert.ok(pathsBefore.some((p) => p.source === "builtin" && p.exists === true));

    const initRes = scaffoldLocalTemplate({
      id: "aurora-local",
      name: "Aurora Local",
      scope: "user",
      resolveOptions: resolveOpts,
    });
    assert.equal(initRes.status, "ok");
    assert.equal(initRes.source, "user");

    // Add a local logo PNG under assets/
    const logoFile = path.join(initRes.dir, "assets", "aurora-logo.png");
    fs.writeFileSync(logoFile, Buffer.from(TINY_PNG_DATA_URI.split(",")[1], "base64"));

    const details = inspectTemplateDetails("aurora-local", resolveOpts);
    assert.equal(details.id, "aurora-local");
    assert.equal(details.source, "user");
    assert.equal(details.guide_path, path.join(initRes.dir, "GUIDE.md"));
    assert.equal(details.assets.length, 1);
    assert.equal(details.assets[0].rel_path, "assets/aurora-logo.png");
    assert.ok(details.assets[0].file_uri.startsWith("file:///"));

    const discovery = discoverTemplatesList(resolveOpts);
    assert.ok(discovery.templates.some((t) => t.id === "aurora-local" && t.source === "user"));
    assert.equal(discovery.warnings.length, 0);

    const checkRes = runTemplateCheck({ templateId: "aurora-local", strict: true, resolveOptions: resolveOpts });
    assert.equal(checkRes.valid, true, JSON.stringify(checkRes));

    // 2. Plan validation + CSS emit + 3-slide HTML deck using local template & local logo asset
    const planPath = path.join(tmpRoot, "plan.json");
    const plan = {
      meta: { title: "Aurora Local Deck", language: "en", total_slides: 3 },
      design_system: {
        template: "aurora-local",
        palette_preset: "aurora-local-default",
        fonts: { heading: "Inter", body: "Inter", mono: "JetBrains Mono" },
      },
      slides: [
        { index: 1, role: "cover", layout_type: "hero_cover", title: "Aurora Local Deck", subtitle: "Private Brand Template", key_points: [], speaker_notes: "" },
        { index: 2, role: "content", layout_type: "content_cards", title: "Three Reusable Pillars", key_points: ["Fast", "Editable", "Private"], speaker_notes: "" },
        { index: 3, role: "closing", layout_type: "hero_cover", title: "Thank You", subtitle: "Built locally", key_points: [], speaker_notes: "" },
      ],
    };
    fs.writeFileSync(planPath, JSON.stringify(plan, null, 2));

    const planVal = validatePlanFile(planPath, resolveOpts);
    assert.equal(planVal.valid, true, JSON.stringify(planVal));

    const cssOutPath = path.join(tmpRoot, "template.css");
    const cssBuilt = buildTemplateCssFile({ planPath, outPath: cssOutPath, resolveOptions: resolveOpts });
    assert.ok(fs.existsSync(cssOutPath));

    const deckPath = path.join(tmpRoot, "deck.html");
    const deckHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
${cssBuilt.css}
  </style>
</head>
<body style="margin:0;background:#111;">
  <section class="slide-container lt-slide--dark" data-slide-index="1">
    <img src="${details.assets[0].file_uri}" alt="Aurora Logo" style="width:96px;height:32px;object-fit:contain;margin-bottom:24px;" />
    <p class="lt-kicker">PRIVATE BRAND TEMPLATE</p>
    <h1 class="lt-title">Aurora Local Deck</h1>
    <div class="lt-rule"></div>
    <p class="lt-subtitle">Reusable locally without touching built-in templates</p>
  </section>
  <section class="slide-container" data-slide-index="2">
    <p class="lt-kicker">PILLARS</p>
    <h2 class="lt-title">Three Reusable Pillars</h2>
    <div class="lt-grid-3">
      <div class="lt-card"><h3 class="lt-card-title">Fast</h3><p class="lt-card-body">Scaffold and check locally in seconds.</p></div>
      <div class="lt-card"><h3 class="lt-card-title">Editable</h3><p class="lt-card-body">Native PowerPoint shapes and text.</p></div>
      <div class="lt-card"><h3 class="lt-card-title">Private</h3><p class="lt-card-body">Stored outside git and skill installs.</p></div>
    </div>
  </section>
  <section class="slide-container lt-slide--dark" data-slide-index="3">
    <p class="lt-kicker">CLOSING</p>
    <h2 class="lt-title">Thank You</h2>
    <div class="lt-rule"></div>
    <p class="lt-subtitle">Built with local template aurora-local</p>
  </section>
</body>
</html>`;
    fs.writeFileSync(deckPath, deckHtml, "utf-8");

    // 3. Real pipeline: Playwright QA -> DOM extract -> PPTX compile -> extract-pptx roundtrip
    const qaReport = await runQaScreenshot({ htmlPath: deckPath, outDir: path.join(tmpRoot, "qa") });
    assert.equal(qaReport.total_slides, 3);
    assert.deepEqual(qaReport.overflow_slides, []);

    const irPath = path.join(tmpRoot, "layout_ir.json");
    const ir = await extractDom({ htmlPath: deckPath, outPath: irPath, rasterDir: path.join(tmpRoot, "raster") });
    assert.equal(ir.slides.length, 3);
    assert.ok(ir.slides[0].elements.some((el) => el.type === "image"));

    const pptxPath = path.join(tmpRoot, "aurora.pptx");
    await compilePptx({ irPath, outPath: pptxPath });
    assert.ok(fs.existsSync(pptxPath));

    const roundtripReportPath = path.join(tmpRoot, "pptx-report.json");
    const roundtripAssetsDir = path.join(tmpRoot, "roundtrip-assets");
    const pptxReport = extractPptxTemplateInfo({
      pptxPath,
      outAssetsDir: roundtripAssetsDir,
      outPath: roundtripReportPath,
    });
    assert.equal(pptxReport.slide_count, 3);
    assert.equal(pptxReport.aspect_ratio, "16:9");
    assert.ok(pptxReport.media.length >= 1);
    assert.ok(fs.existsSync(roundtripReportPath));

    // 4. installSkill runs twice without touching local templates and bundles pptx-inspect.ts
    const skillTarget = path.join(tmpRoot, "installed-skill");
    installSkill({ targetDir: skillTarget, installFonts: false });
    installSkill({ targetDir: skillTarget, installFonts: false });
    assert.ok(fs.existsSync(path.join(initRes.dir, "template.json")));
    assert.ok(fs.existsSync(logoFile));
    assert.ok(fs.existsSync(path.join(skillTarget, "scripts", "lib", "pptx-inspect.ts")));

    // 5. .gitignore ignores workspace-local .slide-generator/ directory
    const gitignore = fs.readFileSync(path.resolve(".gitignore"), "utf-8");
    assert.match(gitignore, /^\.slide-generator\/$/m);

    // 6. Real CLI subprocess smoke checks with isolated HOME/USERPROFILE and --templates-dir
    const cliRoot = path.join(tmpRoot, "cli-templates");
    const cliHome = path.join(tmpRoot, "cli-home");
    fs.mkdirSync(cliHome, { recursive: true });
    const tsxImportUrl = import.meta.resolve("tsx");
    const runTemplatesCli = (args: string[]) =>
      spawnSync(process.execPath, ["--import", tsxImportUrl, path.resolve("scripts/templates.ts"), ...args], {
        cwd: fakeCwd,
        env: { ...process.env, HOME: cliHome, USERPROFILE: cliHome, SLIDE_GENERATOR_TEMPLATES_DIR: "" },
        encoding: "utf-8",
      });

    const pathsRun = runTemplatesCli(["paths"]);
    assert.equal(pathsRun.status, 0, pathsRun.stderr);
    const pathsJson = JSON.parse(pathsRun.stdout) as { env_var: string; search_paths: Array<{ source: string }> };
    assert.equal(pathsJson.env_var, "SLIDE_GENERATOR_TEMPLATES_DIR");

    const initRun = runTemplatesCli(["init", "--id", "sub-cli", "--templates-dir", cliRoot]);
    assert.equal(initRun.status, 0, initRun.stderr);

    const checkPassRun = runTemplatesCli(["check", "--template", "sub-cli", "--templates-dir", cliRoot, "--strict"]);
    assert.equal(checkPassRun.status, 0, checkPassRun.stderr);
    assert.equal((JSON.parse(checkPassRun.stdout) as { valid: boolean }).valid, true);

    const extractRun = runTemplatesCli(["extract-pptx", "--pptx", pptxPath]);
    assert.equal(extractRun.status, 0, extractRun.stderr);
    assert.equal((JSON.parse(extractRun.stdout) as { slide_count: number }).slide_count, 3);

    // CLI exits 1 on invalid flags, mutually exclusive --scope + --templates-dir, and failing check
    const badSourceRun = runTemplatesCli(["list", "--source", "bogus"]);
    assert.equal(badSourceRun.status, 1);
    const conflictInitRun = runTemplatesCli(["init", "--id", "x", "--scope", "workspace", "--templates-dir", cliRoot]);
    assert.equal(conflictInitRun.status, 1);
    fs.writeFileSync(path.join(cliRoot, "sub-cli", "style.css"), ".slide-container { backdrop-filter: blur(4px); }\n");
    const checkFailRun = runTemplatesCli(["check", "--dir", path.join(cliRoot, "sub-cli")]);
    assert.equal(checkFailRun.status, 1);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("LineNode contract and compilers emit native editable PPTX lines/arrows/custGeom and Google Slides createLine", async () => {
  // 1. Zod schema validates straight lines, multi-point polylines, dash styles, and arrowheads; rejects <= 0 stroke
  const validStraight = LineNodeSchema.parse({
    id: "s1_l1",
    type: "line",
    z_index: 1,
    x: 100,
    y: 50,
    w: 200,
    h: 0,
    x1: 100,
    y1: 50,
    x2: 300,
    y2: 50,
    stroke_color: "#EE7621",
    stroke_width_px: 2.5,
    dash_style: "dashed",
    end_arrow: "triangle",
  });
  assert.equal(validStraight.type, "line");
  assert.throws(() =>
    LineNodeSchema.parse({
      ...validStraight,
      stroke_width_px: 0,
    })
  );

  // 2. Compile straight arrows (all directions), collinear polyline, and non-collinear elbow polyline to PPTX + Google Slides
  const ir: LayoutIR = LayoutIRSchema.parse({
    canvas: { width_px: 1280, height_px: 720 },
    slides: [
      {
        index: 1,
        background_color: "#FAF9FC",
        elements: [
          // Right-pointing horizontal arrow (no flip)
          {
            id: "s1_right",
            type: "line",
            z_index: 1,
            x: 100,
            y: 100,
            w: 160,
            h: 0,
            x1: 100,
            y1: 100,
            x2: 260,
            y2: 100,
            stroke_color: "#EE7621",
            stroke_width_px: 2.5,
            end_arrow: "triangle",
          },
          // Left-and-up diagonal arrow (flipH + flipV, dashed, begin & end arrows)
          {
            id: "s1_upleft",
            type: "line",
            z_index: 2,
            x: 320,
            y: 80,
            w: 120,
            h: 60,
            x1: 440,
            y1: 140,
            x2: 320,
            y2: 80,
            stroke_color: "#D63324",
            stroke_width_px: 3,
            dash_style: "dashed",
            begin_arrow: "oval",
            end_arrow: "triangle",
          },
          // Multi-point non-collinear elbow connector -> custGeom in PPTX, segmented createLine in Google Slides
          {
            id: "s1_elbow",
            type: "line",
            z_index: 3,
            x: 100,
            y: 200,
            w: 220,
            h: 90,
            x1: 320,
            y1: 290,
            x2: 100,
            y2: 240,
            points: [
              { x: 320, y: 290 },
              { x: 320, y: 200 },
              { x: 100, y: 200 },
              { x: 100, y: 240 },
            ],
            stroke_color: "#2E9E44",
            stroke_width_px: 2.5,
            dash_style: "dotted",
            end_arrow: "triangle",
          },
          // Collinear horizontal polyline -> collapses cleanly to ShapeType.line in PPTX
          {
            id: "s1_flat",
            type: "line",
            z_index: 4,
            x: 100,
            y: 400,
            w: 300,
            h: 0,
            x1: 100,
            y1: 400,
            x2: 400,
            y2: 400,
            points: [
              { x: 100, y: 400 },
              { x: 250, y: 400 },
              { x: 400, y: 400 },
            ],
            stroke_color: "#1B144B",
            stroke_width_px: 4,
          },
        ],
      },
    ],
  });

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-lines-"));
  try {
    const pptxPath = path.join(tmpRoot, "lines.pptx");
    await compilePptxFromIR(ir, pptxPath);
    const zipEntries = readZipEntries(fs.readFileSync(pptxPath));
    const slide1Xml = zipEntries.get("ppt/slides/slide1.xml")!.toString("utf-8");

    // 3 prst="line" shapes (right, upleft, collapsed flat polyline) + 1 custGeom open elbow path
    const prstLines = slide1Xml.match(/<a:prstGeom prst="line">/g) ?? [];
    assert.equal(prstLines.length, 3);
    assert.match(slide1Xml, /flipH="1"\s+flipV="1"/);
    assert.match(slide1Xml, /<a:prstDash val="dash"\/>/);
    assert.match(slide1Xml, /<a:prstDash val="sysDot"\/>/);
    assert.match(slide1Xml, /<a:headEnd type="oval"\/>/);
    assert.match(slide1Xml, /<a:tailEnd type="triangle"\/>/);
    assert.match(slide1Xml, /<a:custGeom>[\s\S]*?<a:moveTo>[\s\S]*?<a:lnTo>[\s\S]*?<\/a:custGeom>/);
    assert.equal(slide1Xml.includes("<a:close"), false, "Open polyline must not emit <a:close/>");

    // Google Slides requests: straight lines + 3 segments for 4-point elbow = 6 createLine calls
    const gRequests = buildPresentationRequests(ir);
    const createLines = gRequests.filter((r) => Boolean(r.createLine));
    assert.equal(createLines.length, 6);
    const updateLines = gRequests.filter((r) => Boolean(r.updateLineProperties));
    assert.equal(updateLines.length, 6);

    // Up-left diagonal line flips scaleX and scaleY negatively and sets arrows + DASH
    const upleftCreate = createLines[1].createLine!;
    assert.equal(upleftCreate.category, "STRAIGHT");
    assert.equal(upleftCreate.elementProperties?.transform?.scaleX, -1);
    assert.equal(upleftCreate.elementProperties?.transform?.scaleY, -1);
    const upleftUpdate = updateLines[1].updateLineProperties!;
    assert.equal(upleftUpdate.lineProperties?.startArrow, "FILL_CIRCLE");
    assert.equal(upleftUpdate.lineProperties?.endArrow, "FILL_ARROW");
    assert.equal(upleftUpdate.lineProperties?.dashStyle, "DASH");

    // Multi-point elbow puts endArrow only on its final segment (segment index 2 -> overall index 4)
    assert.equal(updateLines[2].updateLineProperties?.lineProperties?.endArrow, undefined);
    assert.equal(updateLines[3].updateLineProperties?.lineProperties?.endArrow, undefined);
    assert.equal(updateLines[4].updateLineProperties?.lineProperties?.endArrow, "FILL_ARROW");
    assert.equal(updateLines[4].updateLineProperties?.lineProperties?.dashStyle, "DOT");
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("extractDom decomposes pure connector/chart SVGs to native line nodes while keeping complex/forced SVGs rasterized", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-svg-vec-"));
  try {
    const htmlPath = path.join(tmpRoot, "svg-vectors.html");
    const irPath = path.join(tmpRoot, "ir.json");
    const rasterDir = path.join(tmpRoot, "raster");
    const pptxPath = path.join(tmpRoot, "svg-vectors.pptx");

    fs.writeFileSync(
      htmlPath,
      `<!DOCTYPE html><html><head><style>
        body { margin: 0; font-family: Arial, sans-serif; }
        .slide-container { width: 1280px; height: 720px; position: relative; overflow: hidden; background: #FAF9FC; }
        .stage { position: absolute; left: 60px; top: 80px; width: 900px; height: 400px; }
      </style></head><body>
        <section class="slide-container" data-slide-index="1">
          <!-- Pure connector SVG (even with data-rasterize="true"): lines + polygons + dashed elbow path + marker arrow -->
          <div class="stage">
            <svg data-rasterize="true" width="900" height="400" viewBox="0 0 900 400">
              <defs>
                <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#1B144B" />
                </marker>
              </defs>
              <!-- Right arrow with triangle polygon -->
              <line x1="20" y1="60" x2="180" y2="60" stroke="#EE7621" stroke-width="2.5" />
              <polygon points="176,53 190,60 176,67" fill="#EE7621" />
              <!-- Left arrow with triangle polygon -->
              <line x1="420" y1="60" x2="260" y2="60" stroke="#D63324" stroke-width="2.5" />
              <polygon points="264,53 250,60 264,67" fill="#D63324" />
              <!-- Dashed U-loop elbow path with downward triangle polygon -->
              <path d="M 520 80 L 520 20 L 20 20 L 20 42" fill="none" stroke="#EE7621" stroke-width="2.5" stroke-dasharray="6 4" />
              <polygon points="13,38 20,50 27,38" fill="#EE7621" />
              <!-- Marker-end arrow -->
              <line x1="20" y1="140" x2="200" y2="180" stroke="#1B144B" stroke-width="2" marker-end="url(#arr)" />
            </svg>
          </div>
          <!-- Line-chart SVG: axes + polyline + circle data markers -> native lines + circle shapes -->
          <svg data-rasterize="true" width="300" height="160" viewBox="0 0 300 160" style="position:absolute;left:60px;top:500px;">
            <line x1="0" y1="140" x2="280" y2="140" stroke="#1B144B" stroke-width="2" />
            <polyline fill="none" stroke="#D63324" stroke-width="3" points="20,130 120,30 220,120" />
            <circle cx="120" cy="30" r="6" fill="#D63324" stroke="#1B144B" stroke-width="2" />
          </svg>
        </section>
        <section class="slide-container" data-slide-index="2">
          <!-- Complex curved path SVG -> must fall back to raster PNG -->
          <svg data-rasterize="true" width="200" height="100" viewBox="0 0 200 100" style="position:absolute;left:60px;top:60px;">
            <path d="M 10 80 Q 100 10 190 80" fill="none" stroke="#EE7621" stroke-width="3" />
          </svg>
          <!-- Forced raster pure-line SVG -> must stay raster PNG -->
          <svg data-rasterize="force" width="200" height="60" viewBox="0 0 200 60" style="position:absolute;left:320px;top:60px;">
            <line x1="10" y1="30" x2="180" y2="30" stroke="#1B144B" stroke-width="3" />
          </svg>
          <!-- Translucent stroke SVG -> must stay raster PNG -->
          <svg data-rasterize="true" width="200" height="60" viewBox="0 0 200 60" style="position:absolute;left:580px;top:60px;">
            <line x1="10" y1="30" x2="180" y2="30" stroke="#1B144B" stroke-opacity="0.45" stroke-width="3" />
          </svg>
        </section>
      </body></html>`,
      "utf-8"
    );

    const ir = await extractDom({ htmlPath, outPath: irPath, rasterDir });
    assert.equal(ir.slides.length, 2);

    // Slide 1: ZERO raster images; 6 native lines (4 arrows + 1 axis + 1 polyline) + 1 native circle shape
    const s1Images = ir.slides[0].elements.filter((e) => e.type === "image");
    assert.equal(s1Images.length, 0, "Pure connector and line-chart SVGs should not rasterize");

    const s1Lines = ir.slides[0].elements.filter((e): e is Extract<typeof e, { type: "line" }> => e.type === "line");
    assert.equal(s1Lines.length, 6);

    // Right arrow snapped tip to x=60+190=250
    const rightArrow = s1Lines[0];
    assert.equal(rightArrow.x1, 80);
    assert.equal(rightArrow.y1, 140);
    assert.equal(rightArrow.x2, 250);
    assert.equal(rightArrow.end_arrow, "triangle");
    assert.equal(rightArrow.stroke_color, "#EE7621");

    // Left arrow snapped tip to x=60+250=310
    const leftArrow = s1Lines[1];
    assert.equal(leftArrow.x1, 480);
    assert.equal(leftArrow.x2, 310);
    assert.equal(leftArrow.end_arrow, "triangle");

    // Dashed U-loop elbow path snapped tip to y=80+50=130
    const uLoop = s1Lines[2];
    assert.equal(uLoop.dash_style, "dashed");
    assert.equal(uLoop.end_arrow, "triangle");
    assert.ok(uLoop.points && uLoop.points.length === 4);
    assert.equal(uLoop.y2, 130);

    // Marker-end diagonal arrow
    const markerArrow = s1Lines[3];
    assert.equal(markerArrow.end_arrow, "triangle");
    assert.equal(markerArrow.stroke_color, "#1B144B");

    // Line-chart polyline + circle dot shape
    const chartDot = ir.slides[0].elements.find(
      (e): e is Extract<typeof e, { type: "shape" }> => e.type === "shape" && e.fill_color === "#D63324"
    );
    assert.ok(chartDot, "Chart <circle> marker must emit native circular shape");
    assert.equal(chartDot.w, 12);
    assert.equal(chartDot.h, 12);
    assert.equal(chartDot.border_radius_px, 6);

    // Slide 2: All 3 non-eligible / forced SVGs remain raster PNG image nodes
    const s2Images = ir.slides[1].elements.filter((e) => e.type === "image");
    assert.equal(s2Images.length, 3);
    assert.equal(ir.slides[1].elements.filter((e) => e.type === "line").length, 0);

    // End-to-end compile to valid PPTX with native <a:prstGeom prst="line"> and <a:custGeom>
    await compilePptx({ irPath, outPath: pptxPath });
    const zip = readZipEntries(fs.readFileSync(pptxPath));
    const slide1Xml = zip.get("ppt/slides/slide1.xml")!.toString("utf-8");
    assert.match(slide1Xml, /<a:prstGeom prst="line">/);
    assert.match(slide1Xml, /<a:custGeom>/);
    assert.match(slide1Xml, /<a:tailEnd type="triangle"\/>/);
    assert.match(slide1Xml, /<a:prstGeom prst="ellipse">/);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("all built-in templates and local scaffolds expose default slide numbering and chrome.show_slide_number defaults to true", () => {
  const expectedCssByTemplate: Record<string, string[]> = {
    "clean-minimal": [".cm-slide-num", ".cm-slide-num--dark"],
    "field-notes": [".fn-slide-num", ".fn-slide-num--dark", ".fn-slide-num--left"],
    "mission-brief": [".mb-footer-num", ".mb-slide-num--dark"],
    "neo-tactile": [".nt-slide-num", ".nt-slide-num--dark", ".nt-slide-num--standalone"],
    "pastel-pop": [".pp-slide-num", ".pp-wash--sky .pp-slide-num", ".pp-slide--dark .pp-slide-num"],
  };

  for (const [id, selectors] of Object.entries(expectedCssByTemplate)) {
    const check = checkTemplate({ templateId: id, strict: true, resolveOptions: BUILTIN_ONLY });
    assert.equal(check.valid, true, `${id} failed strict check: ${JSON.stringify(check)}`);
    const loaded = loadTemplate(id, BUILTIN_ONLY);
    assert.notEqual(loaded.manifest.chrome.footer_style, "none", `${id} must declare a footer/counter style`);
    for (const selector of selectors) {
      assert.ok(loaded.css.includes(selector), `${id} style.css missing ${selector}`);
    }
    // Verify no hardcoded hex colors were added inside .slide-container rules
    const cssAfterSlide = loaded.css.slice(loaded.css.indexOf(".slide-container"));
    assert.doesNotMatch(cssAfterSlide, /#[0-9a-fA-F]{3,8}\b/, `${id} slide rules must stay token-driven`);
  }

  // DeckPlanSchema defaults chrome.show_slide_number to true and accepts explicit false opt-out
  const defaultChromePlan = DeckPlanSchema.parse({
    meta: { title: "Numbered Deck", language: "en", total_slides: 1 },
    design_system: {
      template: "clean-minimal",
      palette_preset: "modern-tech-blue",
      fonts: { heading: "Inter", body: "Inter" },
      chrome: {},
    },
    slides: [{ index: 1, role: "cover", layout_type: "hero_cover", title: "Cover" }],
  });
  assert.equal(defaultChromePlan.design_system.chrome?.show_slide_number, true);

  const optOutPlan = DeckPlanSchema.parse({
    meta: { title: "Unnumbered Deck", language: "en", total_slides: 1 },
    design_system: {
      template: "clean-minimal",
      palette_preset: "modern-tech-blue",
      fonts: { heading: "Inter", body: "Inter" },
      chrome: { show_slide_number: false },
    },
    slides: [{ index: 1, role: "cover", layout_type: "hero_cover", title: "Cover" }],
  });
  assert.equal(optOutPlan.design_system.chrome?.show_slide_number, false);

  const planSchema = JSON.parse(fs.readFileSync(path.resolve("schemas/plan.schema.json"), "utf-8")) as {
    properties: { design_system: { properties: { chrome: { properties: { show_slide_number?: { default?: boolean } } } } } };
  };
  assert.equal(planSchema.properties.design_system.properties.chrome.properties.show_slide_number?.default, true);
});

test("compile-html parses nested/div slides, inlines local assets safely, escapes metadata, and runs cleanly via CLI", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-html-unit-"));
  try {
    // 1. Parser handles nested <section>, <div class="slide-container">, quoted '>' in attrs, comments, duplicate indices
    const trickyDeck = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=1280, initial-scale=1.0" />
  <title>Original Deck Title</title>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap" />
  <style>
    body { margin: 0; background: #1e293b; }
    .slide-container { width: 1280px; height: 720px; position: relative; overflow: hidden; background: #ffffff; }
    .bg-local { background-image: url("./assets/tile.png"); }
  </style>
</head>
<body style="margin:0;background:#111;">
  <!-- <section class="slide-container">commented out slide</section> -->
  <section class="slide-container bg-local" data-slide-index="1" title="1 > 0">
    <h1>Cover &amp; Intro</h1>
    <section class="nested-callout"><p>Nested section content</p></section>
    <img src="./assets/logo.png" alt="Relative Logo" />
    <img src="__FILE_URI__" alt="File URI Logo" />
    <img src="https://example.com/remote.jpg" alt="Remote Photo" />
    <svg width="80" height="40" viewBox="0 0 80 40">
      <defs><marker id="arr"><path d="M0,0 L6,3 L0,6 Z" fill="#111" /></marker></defs>
      <line x1="0" y1="20" x2="70" y2="20" stroke="#111" marker-end="url(#arr)" />
    </svg>
  </section>
  <div class="slide-container" data-slide-index="1">
    <h2>Second Slide as Div</h2>
  </div>
</body>
</html>`;

    const assetsDir = path.join(tmpRoot, "assets");
    fs.mkdirSync(assetsDir, { recursive: true });
    const pngBytes = Buffer.from(TINY_PNG_DATA_URI.split(",")[1], "base64");
    const relLogoPath = path.join(assetsDir, "logo.png");
    const tilePath = path.join(assetsDir, "tile.png");
    const fileUriLogoPath = path.join(tmpRoot, "brand-mark.png");
    fs.writeFileSync(relLogoPath, pngBytes);
    fs.writeFileSync(tilePath, pngBytes);
    fs.writeFileSync(fileUriLogoPath, pngBytes);

    const hydratedDeck = trickyDeck.replace("__FILE_URI__", pathToFileURL(fileUriLogoPath).href);
    const extracted = extractSlidesFromDeckHtml(hydratedDeck);
    assert.equal(extracted.lang, "fr");
    assert.equal(extracted.title, "Original Deck Title");
    assert.equal(extracted.slides.length, 2);
    assert.equal(extracted.slides[0].slideIndex, 1);
    assert.equal(extracted.slides[1].slideIndex, 2, "Duplicate data-slide-index must normalize uniquely");
    assert.equal(extracted.slides[0].fallbackTitle, "Cover & Intro");
    assert.equal(extracted.slides[1].fallbackTitle, "Second Slide as Div");
    assert.ok(extracted.slides[0].outerHtml.includes("Nested section content"));
    assert.ok(extracted.slides[0].outerHtml.includes('viewBox="0 0 80 40"'));

    // Rejects HTML with zero .slide-container elements
    assert.throws(
      () => extractSlidesFromDeckHtml("<!DOCTYPE html><html><body><div>No slides</div></body></html>"),
      /No \.slide-container/
    );

    // 2. Build presentation HTML with plan metadata, XSS-safe speaker notes, and inlined local assets
    const plan = DeckPlanSchema.parse({
      meta: { title: "Plan Title </script><script>alert(1)</script>", language: "en", total_slides: 2 },
      design_system: {
        template: "clean-minimal",
        palette_preset: "modern-tech-blue",
        fonts: { heading: "Inter", body: "Inter" },
      },
      slides: [
        {
          index: 1,
          role: "cover",
          layout_type: "hero_cover",
          title: "Slide 1 From Plan",
          speaker_notes: "Watch out for </script> & <b>tags</b> in notes.",
        },
        {
          index: 2,
          role: "content",
          layout_type: "two_col_cards",
          title: "Slide 2 From Plan",
          section: "PART I",
          speaker_notes: "Second slide talking points.",
        },
      ],
    });

    const built = buildPresentationHtml({
      deckHtml: hydratedDeck,
      plan,
      baseDir: tmpRoot,
    });
    assert.equal(built.slides, 2);
    assert.equal(built.title, plan.meta.title);
    assert.equal(built.inlinedAssets, 3, "Relative img, file:// img, and CSS url() should all inline");
    assert.ok(built.html.includes('href="https://fonts.googleapis.com/css2?family=Inter'));
    assert.ok(built.html.includes('src="https://example.com/remote.jpg"'), "Remote https:// URL stays intact");
    assert.ok(built.html.includes("marker-end=\"url(#arr)\""), "SVG fragment url(#arr) stays intact");
    assert.equal(built.html.includes("./assets/logo.png"), false, "Relative local img should be inlined");
    assert.equal(built.html.includes("./assets/tile.png"), false, "Relative local CSS url() should be inlined");
    assert.equal(built.html.includes(pathToFileURL(fileUriLogoPath).href), false, "file:// img should be inlined");
    assert.ok(built.html.includes("data:image/png;base64,"), "Inlined data URI must be present");
    assert.equal(
      built.html.includes("</script><script>alert(1)</script>"),
      false,
      "Embedded JSON & title must escape script-closing sequences"
    );

    // Explicit --title overrides plan.meta.title; inlineLocalAssets: false keeps disk URLs untouched
    const customTitleBuilt = buildPresentationHtml({
      deckHtml: hydratedDeck,
      plan,
      title: "Explicit CLI Title",
      baseDir: tmpRoot,
      inlineLocalAssets: false,
    });
    assert.equal(customTitleBuilt.title, "Explicit CLI Title");
    assert.equal(customTitleBuilt.inlinedAssets, 0);
    assert.ok(customTitleBuilt.html.includes("<title>Explicit CLI Title</title>"));
    assert.ok(customTitleBuilt.html.includes("./assets/logo.png"));

    // 3. compileHtml file I/O + CLI subprocess check
    const deckPath = path.join(tmpRoot, "deck.html");
    const planPath = path.join(tmpRoot, "plan.json");
    const outPath = path.join(tmpRoot, "out", "presentation.html");
    fs.writeFileSync(deckPath, hydratedDeck, "utf-8");
    fs.writeFileSync(planPath, JSON.stringify(plan, null, 2), "utf-8");

    const res = await compileHtml({ htmlPath: deckPath, planPath, outPath });
    assert.equal(res.status, "ok");
    assert.equal(res.slides, 2);
    assert.equal(res.output, outPath);
    assert.ok(fs.existsSync(outPath));

    const tsxImportUrl = import.meta.resolve("tsx");
    const cliOutPath = path.join(tmpRoot, "cli-out", "presentation.html");
    const cliRun = spawnSync(
      process.execPath,
      [
        "--import",
        tsxImportUrl,
        path.resolve("scripts/compile-html.ts"),
        "--html",
        deckPath,
        "--plan",
        planPath,
        "--out",
        cliOutPath,
      ],
      { encoding: "utf-8" }
    );
    assert.equal(cliRun.status, 0, cliRun.stderr);
    const cliJson = JSON.parse(cliRun.stdout) as { status: string; output: string; slides: number };
    assert.equal(cliJson.status, "ok");
    assert.equal(cliJson.slides, 2);
    assert.ok(fs.existsSync(cliOutPath));

    const badCliRun = spawnSync(
      process.execPath,
      ["--import", tsxImportUrl, path.resolve("scripts/compile-html.ts"), "--html", deckPath],
      { encoding: "utf-8" }
    );
    assert.equal(badCliRun.status, 1);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("compile-html E2E in Playwright: responsive 16:9 scaling, navigation, hash, overview grid, speaker notes, blackout, and print", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-html-e2e-"));
  const browser = await chromium.launch();
  try {
    // 1. Sample 3-slide deck with plan.json speaker notes
    const sampleOut = path.join(tmpRoot, "sample-presentation.html");
    const sampleRes = await compileHtml({
      htmlPath: path.resolve("fixtures/sample_deck.html"),
      planPath: path.resolve("fixtures/sample_plan.json"),
      outPath: sampleOut,
    });
    assert.equal(sampleRes.slides, 3);

    const context = await browser.newContext({ viewport: { width: 1024, height: 640 } });
    const page = await context.newPage();
    const runtimeErrors: string[] = [];
    page.on("pageerror", (err) => runtimeErrors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") runtimeErrors.push(`console.error: ${msg.text()}`);
    });

    await page.goto(pathToFileURL(sampleOut).href, { waitUntil: "load" });

    // Slide 1 active, scaled proportionally into 1024x640 viewport while internal slide stays 1280x720
    const initialState = await page.evaluate(() => {
      const slots = Array.from(document.querySelectorAll<HTMLElement>(".sg-pres-slot"));
      const visibleSlots = slots.filter((el) => window.getComputedStyle(el).display !== "none");
      const activeSlide = visibleSlots[0]?.querySelector<HTMLElement>(".slide-container");
      const activeRect = activeSlide?.getBoundingClientRect();
      return {
        totalSlots: slots.length,
        visibleCount: visibleSlots.length,
        activeIndex: visibleSlots[0]?.dataset.sgSlotIndex,
        counter: document.querySelector("[data-sg-counter]")?.textContent?.trim(),
        offsetW: activeSlide?.offsetWidth,
        offsetH: activeSlide?.offsetHeight,
        scaledW: activeRect?.width ?? 0,
        scaledH: activeRect?.height ?? 0,
        ratio: activeRect ? activeRect.width / activeRect.height : 0,
      };
    });
    assert.equal(initialState.totalSlots, 3);
    assert.equal(initialState.visibleCount, 1);
    assert.equal(initialState.activeIndex, "1");
    assert.equal(initialState.counter, "1 / 3");
    assert.equal(initialState.offsetW, 1280);
    assert.equal(initialState.offsetH, 720);
    assert.ok(initialState.scaledW > 400 && initialState.scaledW <= 1024);
    assert.ok(initialState.scaledH > 200 && initialState.scaledH <= 640);
    assert.ok(Math.abs(initialState.ratio - 16 / 9) < 0.02, `Expected 16:9 ratio, got ${initialState.ratio}`);

    // Keyboard navigation: ArrowRight -> slide 2, End -> slide 3, Home -> slide 1, digit "2" + Enter -> slide 2
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.locator("[data-sg-counter]").textContent(), "2 / 3");
    assert.equal(await page.evaluate(() => window.location.hash), "#slide-2");

    await page.keyboard.press("End");
    assert.equal(await page.locator("[data-sg-counter]").textContent(), "3 / 3");

    await page.keyboard.press("Home");
    assert.equal(await page.locator("[data-sg-counter]").textContent(), "1 / 3");

    await page.keyboard.press("2");
    await page.keyboard.press("Enter");
    assert.equal(await page.locator("[data-sg-counter]").textContent(), "2 / 3");

    // Speaker notes drawer (N) shows plan.json speaker_notes and tracks active slide changes
    await page.keyboard.press("n");
    const notesSlide2 = await page.locator("[data-sg-notes-body]").textContent();
    assert.ok(notesSlide2?.includes("SVGs rasterize cleanly"), `Unexpected slide 2 notes: ${notesSlide2}`);
    await page.keyboard.press("ArrowRight");
    const notesSlide3 = await page.locator("[data-sg-notes-body]").textContent();
    assert.ok(notesSlide3?.includes("offline default"), `Unexpected slide 3 notes: ${notesSlide3}`);
    await page.keyboard.press("n"); // close notes

    // Overview grid (G) shows all 3 slides without duplicating DOM/SVG IDs; clicking slide 1 returns to stage mode
    await page.keyboard.press("g");
    const gridInfo = await page.evaluate(() => {
      const slots = Array.from(document.querySelectorAll<HTMLElement>(".sg-pres-slot"));
      const visibleCount = slots.filter((el) => window.getComputedStyle(el).display !== "none").length;
      const inGridMode = document.body.classList.contains("sg-pres-mode-grid");
      return { visibleCount, inGridMode };
    });
    assert.equal(gridInfo.inGridMode, true);
    assert.equal(gridInfo.visibleCount, 3);
    await page.locator('.sg-pres-slot[data-sg-slot-index="1"]').click();
    assert.equal(await page.evaluate(() => document.body.classList.contains("sg-pres-mode-stage")), true);
    assert.equal(await page.locator("[data-sg-counter]").textContent(), "1 / 3");

    // Blackout (B) and Help (?) modals toggle and close cleanly with Escape
    await page.keyboard.press("b");
    assert.equal(await page.locator("[data-sg-blackout]").isVisible(), true);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("[data-sg-blackout]").isVisible(), false);

    await page.keyboard.press("?");
    assert.equal(await page.locator("[data-sg-help]").isVisible(), true);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("[data-sg-help]").isVisible(), false);

    // URL hash deep link (#slide-3) opens directly on slide 3
    await page.goto(`${pathToFileURL(sampleOut).href}#slide-3`, { waitUntil: "load" });
    assert.equal(await page.locator("[data-sg-counter]").textContent(), "3 / 3");

    // Print media emulation shows all 3 slides at exact 1280x720 and hides HUD chrome
    await page.emulateMedia({ media: "print" });
    const printState = await page.evaluate(() => {
      const slots = Array.from(document.querySelectorAll<HTMLElement>(".sg-pres-slot"));
      const visibleSlides = slots.filter((el) => window.getComputedStyle(el).display !== "none");
      const hudDisplay = window.getComputedStyle(document.querySelector<HTMLElement>(".sg-pres-hud")!).display;
      const dims = visibleSlides.map((s) => {
        const sc = s.querySelector<HTMLElement>(".slide-container")!;
        return { w: sc.offsetWidth, h: sc.offsetHeight };
      });
      return { visibleCount: visibleSlides.length, hudDisplay, dims };
    });
    assert.equal(printState.visibleCount, 3);
    assert.equal(printState.hudDisplay, "none");
    for (const d of printState.dims) {
      assert.deepEqual(d, { w: 1280, h: 720 });
    }
    await page.emulateMedia({ media: "screen" });

    // 2. Verify split-row template layout fidelity (field-notes flex-direction: row preserved untouched)
    const fnOut = path.join(tmpRoot, "field-notes-presentation.html");
    await compileHtml({
      htmlPath: path.resolve("fixtures/field_notes_showcase.html"),
      planPath: path.resolve("fixtures/field_notes_plan.json"),
      outPath: fnOut,
    });
    await page.goto(`${pathToFileURL(fnOut).href}#slide-3`, { waitUntil: "load" });
    const splitDirection = await page.evaluate(() => {
      const activeSlide = document.querySelector<HTMLElement>(".sg-pres-slot.sg-pres-active .slide-container");
      return activeSlide ? window.getComputedStyle(activeSlide).flexDirection : null;
    });
    assert.equal(splitDirection, "row", "Template flex-direction: row on split slides must stay preserved");

    assert.deepEqual(runtimeErrors, [], `Unexpected browser runtime errors: ${runtimeErrors.join("; ")}`);
    await context.close();
  } finally {
    await browser.close();
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("Group 1.1: speaker_notes and deck metadata flow from plan.json into LayoutIR, PPTX notesSlides, and Google Slides notesPage", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-notes-"));
  try {
    const sampleHtml = path.resolve("fixtures/sample_deck.html");
    const samplePlanPath = path.resolve("fixtures/sample_plan.json");
    const samplePlan = DeckPlanSchema.parse(JSON.parse(fs.readFileSync(samplePlanPath, "utf-8")));
    const irPath = path.join(tmpRoot, "layout_ir.json");
    const pptxPath = path.join(tmpRoot, "notes.pptx");
    const fallbackPptxPath = path.join(tmpRoot, "fallback_notes.pptx");

    // 1. extractDom with --plan attaches meta and per-slide speaker_notes
    const ir = await extractDom({
      htmlPath: sampleHtml,
      planPath: samplePlanPath,
      outPath: irPath,
      rasterDir: path.join(tmpRoot, "raster"),
    });
    assert.equal(ir.meta?.title, "Compile 16:9 HTML into Editable Slides");
    assert.equal(ir.meta?.language, "en");
    assert.equal(ir.slides[0].speaker_notes, samplePlan.slides[0].speaker_notes);
    assert.equal(ir.slides[1].speaker_notes, samplePlan.slides[1].speaker_notes);
    assert.equal(ir.slides[2].speaker_notes, samplePlan.slides[2].speaker_notes);

    // 2. compilePptx emits ppt/notesSlides/notesSlideN.xml and docProps/core.xml title
    const pptxResult = await compilePptx({ irPath, outPath: pptxPath });
    assert.equal(pptxResult.status, "ok");
    assert.equal(pptxResult.notes_count, 3);
    const zipEntries = readZipEntries(fs.readFileSync(pptxPath));
    const coreXml = zipEntries.get("docProps/core.xml")?.toString("utf-8") ?? "";
    assert.ok(
      coreXml.includes("Compile 16:9 HTML into Editable Slides"),
      "PPTX docProps/core.xml must preserve presentation title"
    );
    const notes1Xml = zipEntries.get("ppt/notesSlides/notesSlide1.xml")?.toString("utf-8") ?? "";
    const notes2Xml = zipEntries.get("ppt/notesSlides/notesSlide2.xml")?.toString("utf-8") ?? "";
    const notes3Xml = zipEntries.get("ppt/notesSlides/notesSlide3.xml")?.toString("utf-8") ?? "";
    assert.ok(notes1Xml.includes("Introduce the slide-generator architecture and pipeline goals."));
    assert.ok(notes2Xml.includes("Explain how SVGs rasterize cleanly while text labels stay in HTML."));
    assert.ok(notes3Xml.includes("Compare both compilation targets and explain the offline default."));

    // 3. compilePptxFromIR falls back to explicit plan when IR lacks embedded speaker_notes
    const irWithoutNotes: LayoutIR = {
      canvas: ir.canvas,
      slides: ir.slides.map(({ speaker_notes: _drop, ...rest }) => rest),
    };
    const fallbackResult = await compilePptxFromIR(irWithoutNotes, fallbackPptxPath, {
      plan: samplePlan,
    });
    assert.equal(fallbackResult.notes_count, 3);
    const fallbackZip = readZipEntries(fs.readFileSync(fallbackPptxPath));
    assert.ok(
      (fallbackZip.get("ppt/notesSlides/notesSlide1.xml")?.toString("utf-8") ?? "").includes(
        "Introduce the slide-generator architecture"
      )
    );

    // 4. Google Slides buildSpeakerNotesRequests & compileGslides second-pass notesPage insertText
    const noteTargets = [
      { objectId: "slide_001", slideProperties: { notesPage: { notesProperties: { speakerNotesObjectId: "notes_body_1" } } } },
      { objectId: "slide_002", slideProperties: { notesPage: { notesProperties: { speakerNotesObjectId: "notes_body_2" } } } },
      { objectId: "slide_003", slideProperties: { notesPage: { notesProperties: { speakerNotesObjectId: "notes_body_3" } } } },
    ];
    const directNotesReqs = buildSpeakerNotesRequests(ir, noteTargets);
    assert.equal(directNotesReqs.length, 3);
    assert.equal(directNotesReqs[0].insertText?.objectId, "notes_body_1");
    assert.equal(directNotesReqs[0].insertText?.text, samplePlan.slides[0].speaker_notes);

    let getCalled = false;
    const batchCalls: Array<{ requests: unknown[] }> = [];
    const slidesApi: SlidesApiSubset = {
      presentations: {
        async create() {
          return { data: { presentationId: "pres_notes_1", slides: [{ objectId: "init_blank" }] } };
        },
        async get(params) {
          getCalled = true;
          assert.equal(params.presentationId, "pres_notes_1");
          return { data: { slides: noteTargets } };
        },
        async batchUpdate(params) {
          batchCalls.push({ requests: params.requestBody.requests });
          return {};
        },
      },
    };
    const driveApi: DriveApiSubset = {
      files: {
        async create() {
          return { data: { id: "drv_temp_1" } };
        },
        async delete() {
          return {};
        },
      },
      permissions: {
        async create() {
          return {};
        },
      },
    };

    const gslidesResult = await compileGslides({
      irPath,
      title: samplePlan.meta.title,
      clients: { slidesApi, driveApi },
    });
    assert.equal(gslidesResult.status, "ok");
    assert.equal(gslidesResult.notes_count, 3);
    assert.equal(getCalled, true);
    const allBatchReqs = batchCalls.flatMap((b) => b.requests) as Array<{
      insertText?: { objectId?: string; text?: string };
    }>;
    assert.ok(
      allBatchReqs.some(
        (r) =>
          r.insertText?.objectId === "notes_body_2" &&
          r.insertText?.text === samplePlan.slides[1].speaker_notes
      )
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("Group 1.2: Stage 1 plan validator checks density/Vietnamese fonts and Stage 4 QA gate catches deep overflow, chrome overlap, broken images, SVG text, and forbidden CSS", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-qa-gate-"));
  try {
    // 1. Stage 1 plan validator: TITLE_TOO_LONG, CONTENT_TOO_DENSE, UNSUPPORTED_VIETNAMESE_FONT
    const denseViPlan = DeckPlanSchema.parse({
      meta: { title: "Vietnamese Strategy Deck", language: "vi", total_slides: 2 },
      design_system: {
        template: "clean-minimal",
        palette_preset: "modern-tech-blue",
        fonts: { heading: "Poppins", body: "Be Vietnam Pro", mono: "JetBrains Mono" },
      },
      slides: [
        {
          index: 1,
          role: "cover",
          layout_type: "hero_cover",
          title: "Short Cover Title",
          key_points: [],
          speaker_notes: "",
        },
        {
          index: 2,
          role: "content",
          layout_type: "three_card_grid",
          title: "This slide title intentionally contains far more than ten words to trigger warning",
          key_points: [
            "Alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon",
            "One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty",
            "First second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth",
          ],
          speaker_notes: "",
        },
      ],
    });
    const validation = validatePlanAgainstTemplate(denseViPlan, BUILTIN_ONLY);
    assert.equal(validation.valid, true, "Density and font checks should warn without blocking valid plans");
    assert.ok(validation.warnings.some((w) => w.code === "UNSUPPORTED_VIETNAMESE_FONT"));
    assert.ok(validation.warnings.some((w) => w.code === "TITLE_TOO_LONG" && w.slide_index === 2));
    assert.ok(validation.warnings.some((w) => w.code === "CONTENT_TOO_DENSE" && w.slide_index === 2));

    // Safe Vietnamese font produces no UNSUPPORTED_VIETNAMESE_FONT warning
    const okViValidation = validatePlanAgainstTemplate(
      {
        ...denseViPlan,
        design_system: {
          ...denseViPlan.design_system,
          fonts: { heading: "Be Vietnam Pro", body: "Inter", mono: "JetBrains Mono" },
        },
      },
      BUILTIN_ONLY
    );
    assert.ok(!okViValidation.warnings.some((w) => w.code === "UNSUPPORTED_VIETNAMESE_FONT"));

    // 2. Stage 4 QA gate on targeted defect slides
    const defectHtmlPath = path.join(tmpRoot, "defects.html");
    fs.writeFileSync(
      defectHtmlPath,
      `<!DOCTYPE html><html><head><style>
        body { margin: 0; }
        .slide-container { width: 1280px; height: 720px; position: relative; overflow: hidden; box-sizing: border-box; padding: 48px; background: #F8FAFC; font-family: Arial, sans-serif; }
        .outer-body { display: flex; gap: 20px; }
        .nested-grid { flex: 1; }
        .nested-card { height: 70px; overflow: hidden; padding: 12px; background: #FFFFFF; border: 1px solid #CBD5E1; }
        .cm-slide-num { position: absolute; right: 48px; bottom: 20px; font-size: 14px; color: #475569; }
        .colliding-note { position: absolute; right: 36px; bottom: 16px; width: 260px; font-size: 18px; margin: 0; }
        .bad-css { backdrop-filter: blur(6px); box-shadow: 0 4px 14px rgba(0,0,0,0.25); padding: 16px; background: #FFFFFF; }
        .bad-pseudo::before { content: "BULLET "; }
      </style></head><body>
        <!-- Slide 1: Deep nested card overflow (3 levels below .slide-container) -->
        <section class="slide-container" data-slide-index="1">
          <div class="outer-body">
            <div class="nested-grid">
              <div class="nested-card">
                <p style="margin:0; font-size:20px; line-height:1.6;">Line 1 inside nested card.<br/>Line 2 inside nested card.<br/>Line 3 overflows hidden card.<br/>Line 4 definitely clipped.</p>
              </div>
            </div>
          </div>
        </section>
        <!-- Slide 2: Chrome overlap with slide number -->
        <section class="slide-container" data-slide-index="2">
          <p class="colliding-note">Bottom caption colliding with counter</p>
          <div class="cm-slide-num"><span>2 / 5</span></div>
        </section>
        <!-- Slide 3: Broken image + forbidden SVG <text> -->
        <section class="slide-container" data-slide-index="3">
          <img src="file:///nonexistent_slide_gen_qa_asset_404.png" width="200" height="120" />
          <svg width="240" height="60" viewBox="0 0 240 60">
            <rect x="0" y="0" width="240" height="60" fill="#2563EB" />
            <text x="20" y="36" fill="#FFFFFF" font-size="20">Baked Text</text>
          </svg>
        </section>
        <!-- Slide 4: Forbidden deck CSS + pseudo-element text -->
        <section class="slide-container" data-slide-index="4">
          <div class="bad-css"><p class="bad-pseudo">Pseudo item</p></div>
        </section>
        <!-- Slide 5: Clean spacious slide -->
        <section class="slide-container" data-slide-index="5">
          <h2 style="margin:0; font-size:36px;">Clean spacious heading</h2>
          <div class="cm-slide-num"><span>5 / 5</span></div>
        </section>
      </body></html>`,
      "utf-8"
    );

    const qaReport = await runQaScreenshot({
      htmlPath: defectHtmlPath,
      outDir: path.join(tmpRoot, "qa"),
    });
    assert.equal(qaReport.total_slides, 5);
    assert.deepEqual(qaReport.overflow_slides, [1], "Deep nested clipped card on slide 1 must be flagged");
    assert.ok(
      qaReport.details?.[0].overflow_details?.some((d) => d.includes("nested-card")),
      "overflow_details should name the clipped nested card"
    );
    assert.ok(
      qaReport.issues?.some((iss) => iss.code === "CHROME_OVERLAP" && iss.slide_index === 2),
      "Slide 2 chrome overlap with .cm-slide-num must be reported"
    );
    assert.ok(
      qaReport.issues?.some((iss) => iss.code === "BROKEN_IMAGE" && iss.slide_index === 3),
      "Slide 3 broken image must be reported"
    );
    assert.ok(
      qaReport.issues?.some((iss) => iss.code === "FORBIDDEN_SVG_TEXT" && iss.slide_index === 3),
      "Slide 3 forbidden <svg><text> must be reported"
    );
    assert.equal(qaReport.details?.[2].svg_text_count, 1);
    assert.ok(
      qaReport.warnings?.some((w) => w.code === "FORBIDDEN_CSS_BACKDROP_FILTER" && w.slide_index === 4)
    );
    assert.ok(
      qaReport.warnings?.some((w) => w.code === "FORBIDDEN_CSS_SHADOW" && w.slide_index === 4)
    );
    assert.ok(
      qaReport.warnings?.some((w) => w.code === "PSEUDO_ELEMENT_TEXT" && w.slide_index === 4)
    );
    assert.ok(
      (qaReport.details?.[4].estimated_whitespace_pct ?? 0) >= 60,
      `Clean slide 5 should have high whitespace, got ${qaReport.details?.[4].estimated_whitespace_pct}`
    );
    assert.ok(
      !qaReport.issues?.some((iss) => iss.slide_index === 5),
      "Clean slide 5 must have zero hard QA issues"
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("Group 1.3: HTML-to-slide fidelity preserves line_height, rgba/opacity alpha, merged table spans/alignment, and clickable hyperlinks in IR, PPTX, and Google Slides", async () => {
  // Unit test alpha color helper
  const rgbaParsed = cssColorToHexWithAlpha("rgba(37, 99, 235, 0.25)");
  assert.deepEqual(rgbaParsed, { hex: "#2563EB", alpha: 0.25 });
  const multParsed = cssColorToHexWithAlpha("#FFFFFF", 0.5);
  assert.deepEqual(multParsed, { hex: "#FFFFFF", alpha: 0.5 });

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-fidelity-"));
  try {
    const htmlPath = path.join(tmpRoot, "fidelity.html");
    const irPath = path.join(tmpRoot, "layout_ir.json");
    const pptxPath = path.join(tmpRoot, "fidelity.pptx");

    fs.writeFileSync(
      htmlPath,
      `<!DOCTYPE html><html><head><style>
        body { margin: 0; }
        .slide-container { width: 1280px; height: 720px; position: relative; overflow: hidden; box-sizing: border-box; padding: 48px; background: #0F172A; font-family: Inter, Arial, sans-serif; color: #F8FAFC; }
        .glass-card { width: 460px; padding: 20px; background-color: rgba(37, 99, 235, 0.25); border: 2px solid rgba(248, 250, 252, 0.5); border-radius: 12px; }
        .spaced-copy { margin: 0 0 12px 0; font-size: 20px; line-height: 36px; color: #F8FAFC; }
        .faded-box { margin-top: 12px; opacity: 0.4; background-color: #10B981; padding: 10px 14px; border-radius: 8px; }
        .links-row { margin-top: 14px; font-size: 18px; line-height: 28px; }
        .links-row a { color: #38BDF8; }
        .standalone-link { display: inline-block; margin-top: 8px; font-size: 16px; color: #A5B4FC; }
        table.merged { width: 620px; border-collapse: collapse; margin-top: 20px; table-layout: fixed; }
        table.merged th, table.merged td { padding: 10px 12px; border: 1px solid #334155; font-size: 16px; color: #F8FAFC; }
        table.merged th { background-color: rgba(37, 99, 235, 0.6); text-align: center; }
        table.merged td.num { text-align: right; }
      </style></head><body>
        <section class="slide-container" data-slide-index="1">
          <div class="glass-card">
            <p class="spaced-copy">Line height fidelity check across two lines of crisp body copy.</p>
          </div>
          <div class="faded-box"><span>Muted container</span></div>
          <p class="links-row">Read <a href="https://example.com/docs">the docs</a> or <a href="javascript:alert(1)">unsafe</a>.</p>
          <a class="standalone-link" href="mailto:team@example.com">Contact team</a>
          <table class="merged">
            <thead>
              <tr><th colspan="2">Summary Metrics</th><th>Delta</th></tr>
            </thead>
            <tbody>
              <tr><td rowspan="2">Core API</td><td class="num">42 ms</td><td class="num">-18%</td></tr>
              <tr><td class="num">99.98%</td><td class="num">+0.2%</td></tr>
            </tbody>
          </table>
        </section>
      </body></html>`,
      "utf-8"
    );

    const ir = await extractDom({
      htmlPath,
      outPath: irPath,
      rasterDir: path.join(tmpRoot, "raster"),
    });
    const elems = ir.slides[0].elements;

    // 1. Alpha transparency on RGBA card & opacity container
    const glassShape = elems.find(
      (e) => e.type === "shape" && e.fill_color === "#2563EB"
    );
    assert.ok(glassShape && glassShape.type === "shape");
    assert.equal(glassShape.fill_alpha, 0.25);
    assert.equal(glassShape.border_alpha, 0.5);

    const fadedShape = elems.find(
      (e) => e.type === "shape" && e.fill_color === "#10B981"
    );
    assert.ok(fadedShape && fadedShape.type === "shape");
    assert.equal(fadedShape.fill_alpha, 0.4);

    // 2. Hyperlinks (inline safe link + standalone mailto + ignored javascript:)
    const inlineLinkText = elems.find(
      (e) => e.type === "text" && e.text.includes("the docs")
    );
    assert.ok(inlineLinkText && inlineLinkText.type === "text" && inlineLinkText.runs);
    assert.ok(
      inlineLinkText.runs.some(
        (r) => r.text === "the docs" && r.href === "https://example.com/docs"
      )
    );
    assert.ok(
      !inlineLinkText.runs.some((r) => r.href?.startsWith("javascript:")),
      "Unsafe javascript: href must be stripped"
    );

    const standaloneLink = elems.find(
      (e) => e.type === "text" && e.text === "Contact team"
    );
    assert.ok(standaloneLink && standaloneLink.type === "text");
    assert.equal(standaloneLink.href, "mailto:team@example.com");

    // 3. Table col_span, row_span, row-2 shifted col index, header fill_alpha, and cell align
    const table = elems.find((e) => e.type === "table");
    assert.ok(table && table.type === "table");
    assert.equal(table.rows, 3);
    assert.equal(table.cols, 3);
    const headerSpanCell = table.cells.find((c) => c.row === 0 && c.col === 0);
    assert.equal(headerSpanCell?.col_span, 2);
    assert.equal(headerSpanCell?.align, "CENTER");
    assert.equal(headerSpanCell?.fill_alpha, 0.6);
    const rowSpanCell = table.cells.find((c) => c.row === 1 && c.col === 0);
    assert.equal(rowSpanCell?.row_span, 2);
    const shiftedRow2Cell = table.cells.find((c) => c.row === 2 && c.text === "99.98%");
    assert.equal(shiftedRow2Cell?.col, 1, "Cell after rowspan=2 must shift to col 1, not col 0");
    assert.equal(shiftedRow2Cell?.align, "RIGHT");

    // 4. Verify PPTX OOXML output
    await compilePptx({ irPath, outPath: pptxPath });
    const zipEntries = readZipEntries(fs.readFileSync(pptxPath));
    const slide1Xml = zipEntries.get("ppt/slides/slide1.xml")!.toString("utf-8");
    const slide1Rels = zipEntries.get("ppt/slides/_rels/slide1.xml.rels")!.toString("utf-8");
    assert.ok(slide1Xml.includes('<a:spcPts val="2700"/>'), "36px line-height should compile to 27pt (<a:spcPts val=\"2700\"/>)");
    assert.ok(slide1Xml.includes('<a:alpha val="25000"/>'), "0.25 fill_alpha should compile to 25% alpha in OOXML");
    assert.ok(slide1Xml.includes('gridSpan="2"'), "col_span=2 should compile to gridSpan=\"2\"");
    assert.ok(slide1Xml.includes('rowSpan="2"'), "row_span=2 should compile to rowSpan=\"2\"");
    assert.ok(slide1Xml.includes('hMerge="1"') && slide1Xml.includes('vMerge="1"'), "Merged table must emit hMerge and vMerge placeholders");
    assert.ok(slide1Xml.includes('algn="r"'), "RIGHT-aligned table cell must emit algn=\"r\"");
    assert.ok(slide1Xml.includes("<a:hlinkClick"), "Hyperlinks must emit <a:hlinkClick> in PPTX");
    assert.ok(slide1Rels.includes("https://example.com/docs"));
    assert.ok(slide1Rels.includes("mailto:team@example.com"));

    // 5. Verify Google Slides API request output
    const gReqs = buildPresentationRequests(ir);
    assert.ok(
      gReqs.some(
        (r) =>
          r.updateShapeProperties?.shapeProperties?.shapeBackgroundFill?.solidFill?.alpha === 0.25 &&
          String(r.updateShapeProperties.fields).split(",").includes("shapeBackgroundFill.solidFill.alpha")
      ),
      "Google Slides shape must preserve fill_alpha"
    );
    assert.ok(
      gReqs.some(
        (r) =>
          r.updateParagraphStyle?.style?.lineSpacing === 150 &&
          String(r.updateParagraphStyle.fields).split(",").includes("lineSpacing")
      ),
      "36px line-height on 20px font should emit lineSpacing 150% in Google Slides"
    );
    assert.ok(
      gReqs.some(
        (r) =>
          r.updateTextStyle?.style?.link?.url === "https://example.com/docs" &&
          String(r.updateTextStyle.fields).split(",").includes("link")
      ),
      "Inline link must emit TextStyle.link in Google Slides"
    );
    assert.ok(
      gReqs.some(
        (r) =>
          r.updateTextStyle?.style?.link?.url === "mailto:team@example.com" &&
          String(r.updateTextStyle.fields).split(",").includes("link")
      ),
      "Standalone link must emit TextStyle.link in Google Slides"
    );
    assert.ok(
      gReqs.some(
        (r) =>
          r.mergeTableCells?.tableRange?.location?.rowIndex === 0 &&
          r.mergeTableCells.tableRange.columnSpan === 2
      ),
      "col_span=2 must emit mergeTableCells in Google Slides"
    );
    assert.ok(
      gReqs.some(
        (r) =>
          r.mergeTableCells?.tableRange?.location?.rowIndex === 1 &&
          r.mergeTableCells.tableRange.rowSpan === 2
      ),
      "row_span=2 must emit mergeTableCells in Google Slides"
    );
    assert.ok(
      gReqs.some(
        (r) =>
          r.updateParagraphStyle?.cellLocation?.rowIndex === 2 &&
          r.updateParagraphStyle.cellLocation.columnIndex === 1 &&
          r.updateParagraphStyle.style?.alignment === "END"
      ),
      "RIGHT-aligned table cell must emit cellLocation alignment END in Google Slides"
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("Group 1.4: assets/fonts bundles Montserrat and JetBrains Mono and installSkill registers Windows TrueType entries cleanly", () => {
  const requiredNewFonts = [
    "assets/fonts/montserrat/Montserrat[wght].ttf",
    "assets/fonts/montserrat/Montserrat-Italic[wght].ttf",
    "assets/fonts/jetbrainsmono/JetBrainsMono[wght].ttf",
    "assets/fonts/jetbrainsmono/JetBrainsMono-Italic[wght].ttf",
  ];
  for (const rel of requiredNewFonts) {
    const abs = path.resolve(rel);
    assert.ok(fs.existsSync(abs), `Missing bundled font: ${rel}`);
    assert.ok(fs.statSync(abs).size > 100_000, `Bundled font unexpectedly small: ${rel}`);
  }

  // Zero-dependency OpenType name-table parsing reads real TrueType full font names
  const montEntry = buildWindowsFontRegistryEntry(
    path.resolve("assets/fonts/montserrat/Montserrat[wght].ttf")
  );
  assert.match(montEntry.valueName, /Montserrat.*\(TrueType\)$/);
  const jbEntry = buildWindowsFontRegistryEntry(
    path.resolve("assets/fonts/jetbrainsmono/JetBrainsMono[wght].ttf")
  );
  assert.match(jbEntry.valueName, /JetBrains Mono.*\(TrueType\)$/);
  assert.equal(readFontFullName(Buffer.from("not-a-font"), "MyCustom-Bold.ttf"), "My Custom Bold");

  // installSkill copies all bundled fonts and invokes Windows registry hook with unique TrueType entries
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-fonts-"));
  try {
    const targetDir = path.join(tmpRoot, "skill");
    const fontsDir = path.join(tmpRoot, "fonts");
    const registered: WindowsFontRegistryEntry[] = [];
    const res = installSkill({
      targetDir,
      installFonts: true,
      fontsTargetDir: fontsDir,
      registerWindowsFont: (entry) => registered.push(entry),
    });
    assert.equal(res.status, "ok");
    assert.ok(res.fonts_installed >= 43, `Expected >= 43 bundled fonts, got ${res.fonts_installed}`);
    assert.equal(res.fonts_registered, res.fonts_installed);
    assert.equal(registered.length, res.fonts_installed);
    assert.equal(
      new Set(registered.map((r) => r.valueName.toLowerCase())).size,
      registered.length,
      "All registered Windows font value names must be unique"
    );
    assert.ok(registered.some((r) => /Montserrat/i.test(r.valueName)));
    assert.ok(registered.some((r) => /JetBrains Mono/i.test(r.valueName)));
    assert.ok(
      registered.every((r) => r.filePath.startsWith(fontsDir) && /\((TrueType|OpenType)\)$/.test(r.valueName))
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

function countPdfPages(pdfBuffer: Buffer): number {
  const text = pdfBuffer.toString("latin1");
  const matches = text.match(/\/Type\s*\/Page\b(?!s)/g);
  return matches ? matches.length : 0;
}

test("Group 2.1: partial QA (--slides), unified single-browser buildDeck (pptx+html+pdf), and fail-fast QA gate", async () => {
  // Pure flag parsers
  assert.deepEqual(parseSlideFilter("3, 1-2, 5, 2"), [1, 2, 3, 5]);
  assert.throws(() => parseSlideFilter(""), CliUsageError);
  assert.throws(() => parseSlideFilter("0"), CliUsageError);
  assert.throws(() => parseSlideFilter("5-2"), CliUsageError);
  assert.throws(() => parseSlideFilter("abc"), CliUsageError);

  assert.deepEqual(parseFormatsFlag("pdf, pptx, html, pdf"), ["pdf", "pptx", "html"]);
  assert.throws(() => parseFormatsFlag(""), CliUsageError);
  assert.throws(() => parseFormatsFlag("docx"), CliUsageError);

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-build-"));
  try {
    // 1. Partial QA checks only slide 2 out of 3
    const partialQaDir = path.join(tmpRoot, "partial-qa");
    const partialReport = await runQaScreenshot({
      htmlPath: path.resolve("fixtures/sample_deck.html"),
      planPath: path.resolve("fixtures/sample_plan.json"),
      outDir: partialQaDir,
      slides: [2],
    });
    assert.equal(partialReport.total_slides, 3);
    assert.deepEqual(partialReport.checked_slides, [2]);
    assert.equal(partialReport.screenshots.length, 1);
    assert.equal(partialReport.details?.length, 1);
    assert.equal(partialReport.details?.[0].slide_index, 2);
    assert.ok(fs.existsSync(path.join(partialQaDir, "slide_02.png")));
    assert.ok(!fs.existsSync(path.join(partialQaDir, "slide_01.png")));
    assert.ok(!fs.existsSync(path.join(partialQaDir, "slide_03.png")));

    // 2. Unified buildDeck runs QA + PDF + Extract + PPTX + HTML in one workspace
    const wsDir = path.join(tmpRoot, "ws-ok");
    fs.mkdirSync(wsDir, { recursive: true });
    fs.copyFileSync(path.resolve("fixtures/sample_deck.html"), path.join(wsDir, "deck.html"));
    fs.copyFileSync(path.resolve("fixtures/sample_plan.json"), path.join(wsDir, "plan.json"));

    const buildRes = await buildDeck({
      workspaceDir: wsDir,
      formats: ["pptx", "html", "pdf"],
    });
    assert.equal(buildRes.status, "ok");
    assert.equal(buildRes.slides, 3);
    assert.deepEqual(buildRes.qa?.overflow_slides, []);
    assert.equal(buildRes.qa?.issue_count, 0);
    assert.ok(buildRes.outputs.ir && fs.existsSync(path.join(wsDir, "layout_ir.json")));
    assert.ok(buildRes.outputs.pptx && fs.existsSync(path.join(wsDir, "presentation.pptx")));
    assert.ok(buildRes.outputs.html && fs.existsSync(path.join(wsDir, "presentation.html")));
    assert.ok(buildRes.outputs.pdf && fs.existsSync(path.join(wsDir, "presentation.pdf")));

    const pptxZip = readZipEntries(fs.readFileSync(path.join(wsDir, "presentation.pptx")));
    assert.ok(pptxZip.has("ppt/notesSlides/notesSlide1.xml"), "buildDeck must preserve speaker notes in PPTX");
    const pdfBuf = fs.readFileSync(path.join(wsDir, "presentation.pdf"));
    assert.ok(pdfBuf.subarray(0, 5).toString("ascii") === "%PDF-");
    assert.equal(countPdfPages(pdfBuf), 3);

    // 3. Fail-fast QA gate blocks compilation on overflow_deck.html unless allowQaIssues is true
    const failDir = path.join(tmpRoot, "ws-fail");
    const failRes = await buildDeck({
      htmlPath: path.resolve("fixtures/overflow_deck.html"),
      outDir: failDir,
      formats: ["pptx", "html"],
    });
    assert.equal(failRes.status, "qa_failed");
    assert.deepEqual(failRes.qa?.overflow_slides, [1]);
    assert.equal(failRes.outputs.pptx, undefined);
    assert.ok(!fs.existsSync(path.join(failDir, "presentation.pptx")));

    const overrideRes = await buildDeck({
      htmlPath: path.resolve("fixtures/overflow_deck.html"),
      outDir: failDir,
      formats: ["pptx"],
      allowQaIssues: true,
    });
    assert.equal(overrideRes.status, "ok");
    assert.ok(fs.existsSync(path.join(failDir, "presentation.pptx")));

    // 4. Real CLI subprocess check for scripts/build.ts (exit 0 on clean, exit 1 on qa_failed)
    const tsxImportUrl = import.meta.resolve("tsx");
    const cliOkDir = path.join(tmpRoot, "ws-cli-ok");
    const cliOk = spawnSync(
      process.execPath,
      [
        "--import",
        tsxImportUrl,
        path.resolve("scripts/build.ts"),
        "--html",
        path.resolve("fixtures/sample_deck.html"),
        "--plan",
        path.resolve("fixtures/sample_plan.json"),
        "--out-dir",
        cliOkDir,
        "--formats",
        "html,pdf",
      ],
      { encoding: "utf-8" }
    );
    assert.equal(cliOk.status, 0, cliOk.stderr);
    const cliOkJson = JSON.parse(cliOk.stdout) as { status: string; outputs: { html?: string; pdf?: string; ir?: string } };
    assert.equal(cliOkJson.status, "ok");
    assert.ok(cliOkJson.outputs.html && cliOkJson.outputs.pdf);
    assert.equal(cliOkJson.outputs.ir, undefined, "html,pdf build should skip unnecessary DOM extraction");

    const cliFail = spawnSync(
      process.execPath,
      [
        "--import",
        tsxImportUrl,
        path.resolve("scripts/build.ts"),
        "--html",
        path.resolve("fixtures/overflow_deck.html"),
        "--out-dir",
        path.join(tmpRoot, "ws-cli-fail"),
      ],
      { encoding: "utf-8" }
    );
    assert.equal(cliFail.status, 1);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("Group 2.2: fetchAssets supports local_path, offline --download cache, Pexels, keyless Wikimedia Commons, and auto cascade", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-assets-v2-"));
  try {
    const tinyPngBuf = Buffer.from(TINY_PNG_DATA_URI.split(",")[1], "base64");
    const localImgPath = path.join(tmpRoot, "product_shot.png");
    fs.writeFileSync(localImgPath, tinyPngBuf);

    // Plan combining local_path (omitting query), missing local_path, and a remote query slot
    const mixedPlan = DeckPlanSchema.parse({
      meta: { title: "Offline Assets Test", language: "en", total_slides: 3 },
      design_system: {
        template: "clean-minimal",
        palette_preset: "modern-tech-blue",
        fonts: { heading: "Inter", body: "Inter" },
      },
      slides: [
        {
          index: 1,
          role: "cover",
          layout_type: "hero_cover",
          title: "Cover",
          image_need: {
            slot_id: "local_ok",
            local_path: "product_shot.png",
          },
          key_points: [],
          speaker_notes: "",
        },
        {
          index: 2,
          role: "content",
          layout_type: "split_image_text",
          title: "Missing local",
          image_need: {
            slot_id: "local_missing",
            local_path: "does_not_exist.png",
          },
          key_points: [],
          speaker_notes: "",
        },
        {
          index: 3,
          role: "content",
          layout_type: "three_card_grid",
          title: "Remote slot",
          image_need: {
            slot_id: "remote_slot",
            query: "minimal architecture studio",
            aspect_ratio: "16:9",
            style: "photo",
          },
          key_points: [],
          speaker_notes: "",
        },
      ],
    });

    // 1. Auto cascade with zero API keys falls back to keyless Wikimedia Commons and downloads offline cache
    const cacheDir = path.join(tmpRoot, "cache-assets");
    const wikimediaMockFetch: typeof fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.startsWith("https://commons.wikimedia.org/w/api.php")) {
        return new Response(
          JSON.stringify({
            query: {
              pages: {
                "101": {
                  title: "File:Studio.png",
                  imageinfo: [
                    {
                      thumburl: "https://upload.wikimedia.org/thumb/studio.png",
                      mime: "image/png",
                      width: 1600,
                      height: 900,
                      extmetadata: {
                        Artist: { value: "<a href='#'>Jane Photo</a>" },
                        LicenseShortName: { value: "CC BY-SA 4.0" },
                        ImageDescription: { value: "Minimalist studio interior" },
                      },
                    },
                  ],
                },
              },
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (url === "https://upload.wikimedia.org/thumb/studio.png" && init?.method === "HEAD") {
        return new Response(null, { status: 200 });
      }
      if (url === "https://upload.wikimedia.org/thumb/studio.png") {
        return new Response(tinyPngBuf, { status: 200, headers: { "content-type": "image/png" } });
      }
      return new Response(null, { status: 404 });
    };

    const autoManifest = await fetchAssetsForPlan(mixedPlan, {
      provider: "auto",
      unsplashAccessKey: "",
      pexelsApiKey: "",
      baseDir: tmpRoot,
      assetsDir: cacheDir,
      fetchImpl: wikimediaMockFetch,
    });
    assert.equal(autoManifest.provider, "mixed");

    const localOk = autoManifest.assets.find((a) => a.slot_id === "local_ok");
    assert.ok(localOk && localOk.status === "ok");
    assert.equal(localOk.provider, "local");
    assert.ok(localOk.url.startsWith("file://"));
    assert.ok(localOk.local_path && fs.existsSync(path.resolve(localOk.local_path)));

    const localMissing = autoManifest.assets.find((a) => a.slot_id === "local_missing");
    assert.ok(localMissing && localMissing.status === "failed");
    assert.match(localMissing.reason, /Local image file not found/);

    const remoteOk = autoManifest.assets.find((a) => a.slot_id === "remote_slot");
    assert.ok(remoteOk && remoteOk.status === "ok");
    assert.equal(remoteOk.provider, "wikimedia");
    assert.equal(remoteOk.credit, "Image by Jane Photo (CC BY-SA 4.0)");
    assert.ok(remoteOk.local_path && fs.existsSync(path.resolve(remoteOk.local_path)));

    // 2. Auto cascade falls back from failing Unsplash (503) to Pexels when PEXELS_API_KEY is present
    const pexelsCacheDir = path.join(tmpRoot, "pexels-cache");
    const cascadeMockFetch: typeof fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.startsWith("https://api.unsplash.com/")) {
        return new Response(null, { status: 503 });
      }
      if (url.startsWith("https://api.pexels.com/v1/search")) {
        assert.equal((init?.headers as Record<string, string>)?.Authorization, "px-secret");
        return new Response(
          JSON.stringify({
            photos: [
              {
                alt: "Clean workspace",
                photographer: "Alex Rivera",
                src: { large2x: "https://images.pexels.com/photos/1/work.png" },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (url === "https://images.pexels.com/photos/1/work.png" && init?.method === "HEAD") {
        return new Response(null, { status: 200 });
      }
      if (url === "https://images.pexels.com/photos/1/work.png") {
        return new Response(tinyPngBuf, { status: 200, headers: { "content-type": "image/png" } });
      }
      return new Response(null, { status: 404 });
    };

    const singleRemotePlan = DeckPlanSchema.parse({
      ...mixedPlan,
      meta: { ...mixedPlan.meta, total_slides: 1 },
      slides: [{ ...mixedPlan.slides[2], index: 1 }],
    });
    const pexelsManifest = await fetchAssetsForPlan(singleRemotePlan, {
      provider: "auto",
      unsplashAccessKey: "bad-unsplash",
      pexelsApiKey: "px-secret",
      assetsDir: pexelsCacheDir,
      fetchImpl: cascadeMockFetch,
    });
    assert.equal(pexelsManifest.provider, "pexels");
    const pexelsEntry = pexelsManifest.assets[0];
    assert.ok(pexelsEntry.status === "ok");
    assert.equal(pexelsEntry.provider, "pexels");
    assert.equal(pexelsEntry.credit, "Photo by Alex Rivera on Pexels");
    assert.ok(pexelsEntry.local_path && fs.existsSync(path.resolve(pexelsEntry.local_path)));

    // 3. Offline cached local_path compiles cleanly into inline presentation.html AND offline PPTX
    const offlineHtmlPath = path.join(tmpRoot, "offline_deck.html");
    const relCachedImg = path.relative(tmpRoot, path.resolve(pexelsEntry.local_path)).replace(/\\/g, "/");
    fs.writeFileSync(
      offlineHtmlPath,
      `<!DOCTYPE html><html><head><style>
        body { margin: 0; }
        .slide-container { width: 1280px; height: 720px; position: relative; overflow: hidden; background: #F8FAFC; padding: 48px; box-sizing: border-box; }
      </style></head><body>
        <section class="slide-container" data-slide-index="1">
          <h2 style="margin:0 0 16px 0;">Offline Cached Asset</h2>
          <img src="${relCachedImg}" width="320" height="180" style="object-fit: cover;" />
        </section>
      </body></html>`,
      "utf-8"
    );

    const presHtmlPath = path.join(tmpRoot, "presentation.html");
    await compileHtml({ htmlPath: offlineHtmlPath, outPath: presHtmlPath });
    const builtHtml = fs.readFileSync(presHtmlPath, "utf-8");
    assert.ok(builtHtml.includes("data:image/png;base64,"), "Cached local image must inline as base64 data URI");
    assert.ok(!builtHtml.includes("https://images.pexels.com"), "Offline presentation.html must not depend on remote hotlink");

    const irPath = path.join(tmpRoot, "offline_ir.json");
    const pptxPath = path.join(tmpRoot, "offline.pptx");
    await extractDom({ htmlPath: offlineHtmlPath, outPath: irPath, rasterDir: path.join(tmpRoot, "raster") });
    await compilePptx({ irPath, outPath: pptxPath });
    const zipEntries = readZipEntries(fs.readFileSync(pptxPath));
    assert.ok(Array.from(zipEntries.keys()).some((k) => k.startsWith("ppt/media/image")));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("Group 2.3: compilePdf exports exact 16:9 (960x540pt) vector PDF with exact page count and restores DOM on wrapped decks", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "slide-gen-pdf-"));
  try {
    // 1. Sample 3-slide deck -> exact 3-page 960x540pt PDF
    const samplePdfPath = path.join(tmpRoot, "sample.pdf");
    const sampleRes = await compilePdf({
      htmlPath: path.resolve("fixtures/sample_deck.html"),
      outPath: samplePdfPath,
      title: "Sample Vector PDF",
    });
    assert.equal(sampleRes.status, "ok");
    assert.equal(sampleRes.slides, 3);
    assert.ok(sampleRes.bytes > 2000);
    const samplePdfBuf = fs.readFileSync(samplePdfPath);
    assert.equal(samplePdfBuf.subarray(0, 5).toString("ascii"), "%PDF-");
    assert.equal(countPdfPages(samplePdfBuf), 3, "3-slide deck must produce exactly 3 PDF pages (no blank trailing page)");
    assert.match(samplePdfBuf.toString("latin1"), /\/MediaBox\s*\[\s*0\s+0\s+960(?:\.0+)?\s+540(?:\.0+)?\s*\]/);

    // 2. Deck with padded flex wrapper + unrelated header noise -> exact 2 pages and clean DOM restoration
    const wrappedHtmlPath = path.join(tmpRoot, "wrapped.html");
    const wrappedPdfPath = path.join(tmpRoot, "wrapped.pdf");
    fs.writeFileSync(
      wrappedHtmlPath,
      `<!DOCTYPE html><html><head><style>
        body { margin: 0; padding: 32px; background: #1e293b; }
        .preview-banner { height: 48px; color: #fff; }
        .deck-wrap { display: flex; flex-direction: column; gap: 36px; padding: 24px; }
        .slide-container { width: 1280px; height: 720px; position: relative; overflow: hidden; box-sizing: border-box; padding: 48px; background: #FFFFFF; }
      </style></head><body>
        <div class="preview-banner">Preview Header Noise</div>
        <main class="deck-wrap">
          <section class="slide-container" data-slide-index="1"><h1>Slide One</h1></section>
          <section class="slide-container" data-slide-index="2"><h1>Slide Two</h1></section>
        </main>
      </body></html>`,
      "utf-8"
    );

    const domClean = await withSlidesPage(wrappedHtmlPath, async (page) => {
      const pdfRes = await compilePdfOnPage(page, { outPath: wrappedPdfPath });
      assert.equal(pdfRes.slides, 2);
      return page.evaluate(() => ({
        leftoverStyles: document.querySelectorAll("[data-sg-pdf-print]").length,
        leftoverAttrs: document.querySelectorAll("[data-sg-pdf-slide], [data-sg-pdf-wrapper], [data-sg-pdf-hide]").length,
      }));
    });
    assert.deepEqual(domClean, { leftoverStyles: 0, leftoverAttrs: 0 });
    assert.equal(countPdfPages(fs.readFileSync(wrappedPdfPath)), 2);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
