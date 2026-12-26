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

const webPublicDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../public"
);

test("all slide-generator landing sections, templates, and real PNG asset paths resolve on disk", () => {
  assert.equal(SITE_BRAND.name, "Slide Generator");
  assert.equal(SITE_BRAND.skillSlug, "slide-generator");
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

  // Every real PNG referenced across Hero, Workflow QA, Capabilities, and Showcase must exist in web/public
  const referencedImages: string[] = [
    WORKFLOW_MOCKUP_DATA.qa.screenshotSrc,
    NATIVE_EXTRACTION_DEMO.previewSrc,
    ...REAL_DATA_SLIDE_SHOWCASES.map((item) => item.src),
    ...HERO_SKILL_PRESETS.flatMap((preset) => preset.slides.map((s) => s.src)),
    ...SHOWCASE_DECKS.flatMap((deck) => deck.slides.map((s) => s.src)),
  ];

  assert.ok(referencedImages.length >= 40);
  for (const relPath of referencedImages) {
    assert.ok(relPath.startsWith("/slides/"), `Unexpected asset path: ${relPath}`);
    const fullPath = path.join(webPublicDir, relPath);
    assert.equal(
      fs.existsSync(fullPath),
      true,
      `Missing real slide PNG in web/public: ${relPath}`
    );
  }

  // All 5 built-in templates represented in showcase categories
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
