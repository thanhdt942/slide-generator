import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  FINAL_CTA_CONTENT,
  FOOTER_CONTENT,
  HERO_CONTENT,
  HERO_SKILL_PRESETS,
  NAV_ITEMS,
  SITE_BRAND,
} from "../site";
import {
  HOW_IT_WORKS_HEADER,
  WORKFLOW_MOCKUP_DATA,
  WORKFLOW_STEPS,
} from "../workflow";
import {
  BRAND_PREVIEW_SLIDE,
  BRAND_THEME_OPTIONS,
  CAPABILITIES_HEADER,
  CAPABILITY_CHAPTERS,
  LAYOUT_SWITCHER_VARIANTS,
  NATIVE_EXTRACTION_DEMO,
  REAL_DATA_SLIDE_SHOWCASES,
} from "../capabilities";
import {
  SHOWCASE_CATEGORIES,
  SHOWCASE_DECKS,
  SHOWCASE_HEADER,
} from "../showcase";
import {
  INSTALL_HEADER,
  INSTALL_STEPS,
  OPTIONAL_ENV_VARS,
} from "../install";
import { FAQ_HEADER, FAQ_ITEMS } from "../faq";

const here = path.dirname(fileURLToPath(import.meta.url));
const webPublicDir = path.resolve(here, "../../../public");
const repoRoot = path.resolve(here, "../../../..");

function readTemplateManifest(templateId: string): {
  layouts: { id: string }[];
  palettes: { id: string }[];
} {
  const manifestPath = path.join(
    repoRoot,
    "templates",
    templateId,
    "template.json"
  );
  return JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as {
    layouts: { id: string }[];
    palettes: { id: string }[];
  };
}

test("all slide-generator landing sections, templates, and real PNG assets match disk with zero orphans", () => {
  assert.equal(SITE_BRAND.name, "Slide Generator");
  assert.equal(SITE_BRAND.skillSlug, "slide-generator");
  assert.match(SITE_BRAND.quickInstallCommand, /npx playwright install chromium/);
  assert.ok(
    fs.existsSync(path.join(webPublicDir, SITE_BRAND.logoSrc)),
    `Missing logo asset: ${SITE_BRAND.logoSrc}`
  );

  assert.ok(NAV_ITEMS.some((item) => item.href === "#install"));
  assert.equal(HERO_SKILL_PRESETS.length, 4);
  assert.equal(WORKFLOW_STEPS.length, 4);
  assert.equal(CAPABILITY_CHAPTERS.length, 4);
  assert.equal(INSTALL_STEPS.length, 3);
  assert.equal(OPTIONAL_ENV_VARS.length, 3);
  assert.equal(FAQ_ITEMS.length, 5);

  const referencedImages = new Set<string>([
    WORKFLOW_MOCKUP_DATA.qa.screenshotSrc,
    NATIVE_EXTRACTION_DEMO.previewSrc,
    ...REAL_DATA_SLIDE_SHOWCASES.map((item) => item.src),
    ...HERO_SKILL_PRESETS.flatMap((preset) => preset.slides.map((s) => s.src)),
    ...SHOWCASE_DECKS.flatMap((deck) => deck.slides.map((s) => s.src)),
  ]);

  for (const relPath of referencedImages) {
    assert.ok(relPath.startsWith("/slides/"), `Unexpected asset path: ${relPath}`);
    assert.equal(
      fs.existsSync(path.join(webPublicDir, relPath)),
      true,
      `Missing real slide PNG in web/public: ${relPath}`
    );
  }

  // Reverse check: every PNG inside web/public/slides/ is referenced by the landing page
  const diskSlides = fs
    .readdirSync(path.join(webPublicDir, "slides"))
    .filter((file) => file.endsWith(".png"))
    .map((file) => `/slides/${file}`);
  for (const diskFile of diskSlides) {
    assert.equal(
      referencedImages.has(diskFile),
      true,
      `Orphaned slide PNG in web/public/slides: ${diskFile}`
    );
  }

  for (const cat of [
    "Neo-Tactile",
    "Field Notes",
    "Mission Brief",
    "Pastel Pop",
    "Clean Minimal",
  ] as const) {
    assert.equal(SHOWCASE_CATEGORIES.includes(cat), true);
    assert.ok(
      SHOWCASE_DECKS.some((deck) => deck.category === cat),
      `Missing showcase deck for template category: ${cat}`
    );
  }
});

test("all advertised template layout IDs, palette presets, CLI commands, and qa_report JSON match real repo contracts", () => {
  const templateIds = [
    "clean-minimal",
    "neo-tactile",
    "field-notes",
    "mission-brief",
    "pastel-pop",
  ] as const;

  const layoutsByTemplate = new Map<string, Set<string>>();
  const allPalettePresets = new Set<string>();

  for (const id of templateIds) {
    const manifest = readTemplateManifest(id);
    layoutsByTemplate.set(id, new Set(manifest.layouts.map((l) => l.id)));
    for (const preset of manifest.palettes) {
      allPalettePresets.add(preset.id);
    }
  }

  // Hero layoutTag checks
  for (const preset of HERO_SKILL_PRESETS) {
    const validLayouts = layoutsByTemplate.get(preset.templateId)!;
    assert.equal(allPalettePresets.has(preset.palettePreset), true);
    for (const slide of preset.slides) {
      assert.equal(
        validLayouts.has(slide.layoutTag),
        true,
        `Hero layoutTag "${slide.layoutTag}" missing in ${preset.templateId}`
      );
    }
  }

  // Workflow Step 1 outline (mission-brief) & QA JSON & extract-dom flags
  const mbLayouts = layoutsByTemplate.get("mission-brief")!;
  for (const row of WORKFLOW_MOCKUP_DATA.plan.outline) {
    assert.equal(
      mbLayouts.has(row.layout),
      true,
      `Workflow outline layout "${row.layout}" missing in mission-brief`
    );
  }

  const parsedQa = JSON.parse(WORKFLOW_MOCKUP_DATA.qa.reportJson) as Record<
    string,
    unknown
  >;
  assert.equal(typeof parsedQa.total_slides, "number");
  assert.equal(Array.isArray(parsedQa.overflow_slides), true);
  assert.equal(Array.isArray(parsedQa.screenshots), true);
  assert.equal("scale" in parsedQa, false);
  assert.equal("viewport" in parsedQa, false);

  assert.match(WORKFLOW_MOCKUP_DATA.compile.command, /--html\s+\S+/);
  assert.match(WORKFLOW_MOCKUP_DATA.compile.command, /--out\s+\S+/);
  assert.match(WORKFLOW_MOCKUP_DATA.compile.command, /--raster-dir\s+\S+/);

  // Capabilities layout switcher renders with clean-minimal
  const cleanLayouts = layoutsByTemplate.get("clean-minimal")!;
  for (const variant of LAYOUT_SWITCHER_VARIANTS) {
    assert.equal(
      cleanLayouts.has(variant.label),
      true,
      `Layout switcher label "${variant.label}" missing in clean-minimal`
    );
  }

  // Showcase decks palettePreset checks
  for (const deck of SHOWCASE_DECKS) {
    assert.equal(
      allPalettePresets.has(deck.palettePreset),
      true,
      `Showcase palettePreset "${deck.palettePreset}" not found in templates/*/template.json`
    );
  }
});

test("all exported skill landing copy contains zero placeholder brand leaks, lorem ipsum, or fake claims", () => {
  const serialized = JSON.stringify({
    SITE_BRAND,
    NAV_ITEMS,
    HERO_CONTENT,
    HERO_SKILL_PRESETS,
    HOW_IT_WORKS_HEADER,
    WORKFLOW_STEPS,
    WORKFLOW_MOCKUP_DATA,
    CAPABILITIES_HEADER,
    CAPABILITY_CHAPTERS,
    NATIVE_EXTRACTION_DEMO,
    LAYOUT_SWITCHER_VARIANTS,
    REAL_DATA_SLIDE_SHOWCASES,
    BRAND_THEME_OPTIONS,
    BRAND_PREVIEW_SLIDE,
    SHOWCASE_HEADER,
    SHOWCASE_DECKS,
    INSTALL_HEADER,
    INSTALL_STEPS,
    OPTIONAL_ENV_VARS,
    FAQ_HEADER,
    FAQ_ITEMS,
    FINAL_CTA_CONTENT,
    FOOTER_CONTENT,
  });

  // Zero placeholder SaaS brand or fake email leaks
  assert.equal(/slideflow|slideflow-ai\.example/i.test(serialized), false);
  // Zero lorem ipsum
  assert.equal(/lorem\s+ipsum|dolor\s+sit\s+amet/i.test(serialized), false);
  // Zero pricing tiers or dollar-per-month claims
  assert.equal(
    /\$\d+\s*\/\s*mo|free\s+trial|enterprise\s+plan|pricing\s+tier/i.test(serialized),
    false
  );
  // Zero fabricated social proof vanity claims or reference brand leakage
  assert.equal(
    /trusted\s+by\s+\d+|10,000\+|1\s+million\s+slides|4\.9\s*\/\s*5|myclaw/i.test(
      serialized
    ),
    false
  );
  // Truthful export formats in FAQ (.pptx offline + Google Slides; no unsupported Keynote/Figma)
  const formatFaq = FAQ_ITEMS.find((item) => item.id === "supported-formats");
  assert.ok(formatFaq);
  assert.match(formatFaq.answer, /\.pptx/i);
  assert.match(formatFaq.answer, /Google Slides/i);
  assert.equal(/\.key|keynote|figma/i.test(formatFaq.answer), false);
});
