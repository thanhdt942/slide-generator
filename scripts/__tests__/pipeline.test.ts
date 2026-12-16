import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import zlib from "node:zlib";
import { cleanHex, cssColorToHex, hexToRgbFloat, mixHex, parseCssColor } from "../lib/colors.js";
import { CliUsageError, getFlag, requireFlag } from "../lib/cli.js";
import { DeckPlanSchema, LayoutIRSchema, type LayoutIR } from "../lib/schemas.js";
import { fetchAssets, fetchAssetsForPlan } from "../fetch-assets.js";
import {
  listTemplates,
  loadTemplate,
  renderTemplateCss,
  resolvePalette,
  validatePlanAgainstTemplate,
} from "../lib/templates.js";
import { buildTemplateCssFile, getTemplatesList, inspectTemplate, validatePlanFile } from "../templates.js";
import { runQaScreenshot } from "../qa-screenshot.js";
import { extractDom } from "../extract-dom.js";
import { PX_TO_IN, PX_TO_PT, compilePptx, compilePptxFromIR } from "../compile-pptx.js";
import {
  MAX_BATCH_REQUESTS,
  buildPresentationRequests,
  chunkRequests,
  compileGslides,
  pxToEmu,
  pxToPt,
  type DriveApiSubset,
  type SlidesApiSubset,
} from "../compile-gslides.js";

/** Minimal pure-Node ZIP entry reader (central directory + deflate) to verify real OOXML .pptx entries. */
function readZipEntries(zipBuffer: Buffer): Map<string, Buffer> {
  const entries = new Map<string, Buffer>();
  let eocdOffset = -1;
  for (let i = zipBuffer.length - 22; i >= Math.max(0, zipBuffer.length - 65557); i--) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  assert.notEqual(eocdOffset, -1, "PPTX is not a valid ZIP archive (EOCD signature missing)");

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  let cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);

  for (let i = 0; i < totalEntries; i++) {
    assert.equal(zipBuffer.readUInt32LE(cdOffset), 0x02014b50, "Invalid central directory signature");
    const method = zipBuffer.readUInt16LE(cdOffset + 10);
    const compressedSize = zipBuffer.readUInt32LE(cdOffset + 20);
    const nameLen = zipBuffer.readUInt16LE(cdOffset + 28);
    const extraLen = zipBuffer.readUInt16LE(cdOffset + 30);
    const commentLen = zipBuffer.readUInt16LE(cdOffset + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(cdOffset + 42);
    const name = zipBuffer.subarray(cdOffset + 46, cdOffset + 46 + nameLen).toString("utf-8");

    const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const rawData = zipBuffer.subarray(dataStart, dataStart + compressedSize);
    const content = method === 8 ? zlib.inflateRawSync(rawData) : rawData;
    entries.set(name, content);

    cdOffset += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

const TINY_PNG_DATA_URI =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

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

test("all 6 CLI scripts export pure/reusable functions for MCP integration", () => {
  assert.equal(typeof fetchAssets, "function");
  assert.equal(typeof runQaScreenshot, "function");
  assert.equal(typeof extractDom, "function");
  assert.equal(typeof compilePptx, "function");
  assert.equal(typeof compilePptxFromIR, "function");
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
        .headline { font-size: 28px; font-weight: 700; color: #1B144B; margin: 0; }
        .accent { color: #EE7621; font-style: italic; }
        .note { font-size: 16px; font-style: italic; color: #554F73; margin: 0; }
        .svg-box { position: relative; width: 160px; height: 80px; background: #FFFFFF; }
        .overlay-label { position: absolute; left: 20px; top: 20px; font-size: 28px; font-weight: 900; color: #00FF00; }
      </style></head><body>
        <section class="slide-container dots" data-slide-index="1">
          <div class="card"></div>
          <div class="pill"></div>
          <div class="circle"></div>
          <div class="zone"></div>
          <p class="headline">Make it <span class="accent">bounded</span> now</p>
          <p class="note">Source citation</p>
          <div class="svg-box">
            <svg data-rasterize="true" width="160" height="80" viewBox="0 0 160 80">
              <rect x="0" y="0" width="160" height="80" fill="#1B144B" />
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

    // 3. Dashed border extracted
    const zone = s1Shapes.find((s) => s.border_color === "#D63324");
    assert.ok(zone);
    assert.equal(zone.border_style, "dashed");

    // 4. Inline styled runs & italic extracted and strictly match text
    const s1Texts = ir.slides[0].elements.filter((el) => el.type === "text");
    const headline = s1Texts.find((t) => t.text === "Make it bounded now");
    assert.ok(headline && headline.runs);
    assert.equal(headline.runs.length, 3);
    assert.equal(headline.runs.map((r) => r.text).join(""), headline.text);
    assert.equal(headline.runs[1].color, "#EE7621");
    assert.equal(headline.runs[1].italic, true);
    const note = s1Texts.find((t) => t.text === "Source citation");
    assert.ok(note);
    assert.equal(note.italic, true);

    // 5. Overlap-safe SVG isolation: overlaid green HTML text must not change the solid-indigo SVG raster
    const svg1 = ir.slides[0].elements.find((el) => el.type === "image");
    const svg2 = ir.slides[1].elements.find((el) => el.type === "image");
    assert.ok(svg1 && svg1.type === "image" && svg2 && svg2.type === "image");
    assert.deepEqual(fs.readFileSync(svg1.src), fs.readFileSync(svg2.src));
    assert.ok(s1Texts.some((t) => t.text === "OVERLAY"), "Overlaid HTML label remains editable TextNode");

    // 6. PPTX compilation: background blipFill, ellipse, exact pill adj=50000, prstDash, italic & colored run
    await compilePptx({ irPath, outPath: pptxPath });
    const zipEntries = readZipEntries(fs.readFileSync(pptxPath));
    const slide1Xml = zipEntries.get("ppt/slides/slide1.xml")!.toString("utf-8");
    assert.match(slide1Xml, /<p:bg><p:bgPr><a:blipFill/);
    assert.ok(slide1Xml.includes('prst="ellipse"'), "Circle div must emit OOXML ellipse");
    assert.ok(slide1Xml.includes('fmla="val 50000"'), "Full pill must emit OOXML adj=50000");
    assert.ok(slide1Xml.includes('val="dash"'), "Dashed border must emit OOXML dashType");
    assert.ok(slide1Xml.includes('i="1"'), "Italic text/run must emit OOXML italic flag");
    assert.ok(slide1Xml.includes("bounded") && slide1Xml.includes("EE7621"));

    // 7. Google Slides compilation: background_image uploaded once & cleaned up, stretchedPictureFill, ELLIPSE, DASH, FIXED_RANGE
    const uploaded: string[] = [];
    const deleted: string[] = [];
    const batches: unknown[][] = [];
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
              batches.push(requestBody.requests);
              return {};
            },
          },
        },
      },
    });
    // 1 shared bg_pattern + 2 SVG raster files = 3 uploads total
    assert.equal(uploaded.length, 3);
    assert.equal(deleted.length, 3);
    const flatReqs = JSON.stringify(batches);
    assert.ok(flatReqs.includes("stretchedPictureFill"));
    assert.ok(flatReqs.includes('"ELLIPSE"'));
    assert.ok(flatReqs.includes('"DASH"'));
    assert.ok(flatReqs.includes('"FIXED_RANGE"'));
    assert.ok(flatReqs.includes('"startIndex":8') && flatReqs.includes('"endIndex":15'));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("templates registry decouples layout style from palette, derives extended roles, and enforces reveal_group", () => {
  const summaries = listTemplates();
  const ids = summaries.map((t) => t.id);
  assert.deepEqual(ids, ["clean-minimal", "neo-tactile"]);

  const clean = loadTemplate("clean-minimal");
  const tactile = loadTemplate("neo-tactile");
  assert.equal(clean.manifest.layouts.length, 10);
  assert.equal(tactile.manifest.layouts.length, 27);
  assert.notEqual(clean.manifest.grammar.card_style, tactile.manifest.grammar.card_style);
  assert.notEqual(clean.manifest.grammar.canvas_pattern, tactile.manifest.grammar.canvas_pattern);
  assert.notEqual(clean.manifest.chrome.footer_style, tactile.manifest.chrome.footer_style);

  // Any 7-role palette resolves deterministically to all 22 tokens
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
    palettePresetId: "executive-teal-slate",
  });
  assert.ok(crossCss.includes("--sg-primary: #0F766E;"));
  assert.ok(crossCss.includes("--sg-accent: #F59E0B;"));
  assert.ok(crossCss.includes(".nt-card"));

  // Existing sample_plan.json defaults to clean-minimal and validates cleanly
  const samplePlan = DeckPlanSchema.parse(
    JSON.parse(fs.readFileSync(path.resolve("fixtures/sample_plan.json"), "utf-8"))
  );
  assert.equal(samplePlan.design_system.template, "clean-minimal");
  assert.equal(validatePlanAgainstTemplate(samplePlan).valid, true);

  // Unknown template, consecutive duplicates, and reveal_group exception
  assert.equal(
    validatePlanAgainstTemplate({
      ...samplePlan,
      design_system: { ...samplePlan.design_system, template: "does-not-exist" },
    }).errors[0]?.code,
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
  assert.equal(validatePlanAgainstTemplate(dupPlan).valid, true);

  const ungroupedDup = {
    ...dupPlan,
    slides: dupPlan.slides.map((s) => ({ ...s, reveal_group: undefined })),
  };
  assert.ok(
    validatePlanAgainstTemplate(ungroupedDup).errors.some(
      (e) => e.code === "CONSECUTIVE_DUPLICATE_LAYOUT"
    )
  );
});

test("neo-tactile 14-slide showcase passes validation, QA, cached-bg extraction, and multi-run newline PPTX compilation", async () => {
  const planPath = path.resolve("fixtures/neo_tactile_plan.json");
  const htmlPath = path.resolve("fixtures/neo_tactile_showcase.html");
  const validation = validatePlanFile(planPath);
  assert.equal(validation.valid, true, JSON.stringify(validation.errors));
  assert.equal(validation.template_id, "neo-tactile");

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
