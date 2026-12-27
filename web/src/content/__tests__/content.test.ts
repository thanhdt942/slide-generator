import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  FINAL_CTA_CONTENT,
  FOOTER_CONTENT,
  HERO_CONTENT,
  HERO_TEMPLATE_OVERVIEW,
  NAV_ITEMS,
  SITE_BRAND,
} from "../site";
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
  INSTALL_METHODS,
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

test("all slide-generator landing sections, 5-template hero overview, multi-agent install guides, and PNGs match disk with zero orphans", () => {
  assert.equal(SITE_BRAND.name, "Slide Generator");
  assert.equal(SITE_BRAND.skillSlug, "slide-generator");
  assert.ok(
    fs.existsSync(path.join(webPublicDir, SITE_BRAND.logoSrc)),
    `Missing logo asset: ${SITE_BRAND.logoSrc}`
  );

  // Pipeline section removed from navigation and footer
  assert.equal(
    NAV_ITEMS.some((item) => item.href === "#how-it-works"),
    false
  );
  assert.equal(
    FOOTER_CONTENT.navigation.some((item) => item.href === "#how-it-works"),
    false
  );
  assert.ok(NAV_ITEMS.some((item) => item.href === "#install"));

  // Hero overview covers all 5 shipped templates
  assert.deepEqual(
    HERO_TEMPLATE_OVERVIEW.map((tpl) => tpl.id),
    ["mission-brief", "neo-tactile", "field-notes", "pastel-pop", "clean-minimal"]
  );

  // Install guides include Auto-Agent prompt (with repo URL), Claude Code, and Codex — runnable with target npm install & Chromium
  assert.deepEqual(
    INSTALL_METHODS.map((m) => m.id),
    ["agent-prompt", "claude-code", "codex"]
  );
  for (const method of INSTALL_METHODS) {
    const snippets = method.scopes
      ? method.scopes.map((scope) => scope.code)
      : [method.primaryCode];
    for (const code of snippets) {
      assert.match(code, /thanhdt942\/slide-generator/);
      assert.match(code, /npx playwright install chromium/);
      assert.match(code, /npm install/);
      assert.equal(
        /\/path\/to\/your-project/.test(code),
        false,
        `Copyable install snippet must not contain placeholder path: ${method.id}`
      );
    }
  }
  const claude = INSTALL_METHODS.find((m) => m.id === "claude-code")!;
  assert.equal(claude.scopes?.length, 2);
  assert.match(claude.scopes![0].code, /\$HOME\/\.claude\/skills\/slide-generator/);
  assert.match(claude.scopes![1].code, /\$PWD\/\.claude\/skills\/slide-generator/);
  const codex = INSTALL_METHODS.find((m) => m.id === "codex")!;
  assert.equal(codex.scopes?.length, 2);
  assert.match(codex.scopes![0].code, /\$HOME\/\.agents\/skills\/slide-generator/);
  assert.match(codex.scopes![1].code, /\$PWD\/\.agents\/skills\/slide-generator/);

  assert.equal(CAPABILITY_CHAPTERS.length, 4);
  assert.equal(OPTIONAL_ENV_VARS.length, 3);
  assert.equal(FAQ_ITEMS.length, 5);

  const referencedImages = new Set<string>([
    NATIVE_EXTRACTION_DEMO.previewSrc,
    ...REAL_DATA_SLIDE_SHOWCASES.map((item) => item.src),
    ...HERO_TEMPLATE_OVERVIEW.flatMap((tpl) => [
      tpl.coverSrc,
      ...tpl.previewSlides.map((s) => s.src),
    ]),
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

  // Reverse check: every PNG inside web/public/slides/ is referenced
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

test("all advertised template layout IDs, layout counts, and palette presets match real repo manifests", () => {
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

  for (const tpl of HERO_TEMPLATE_OVERVIEW) {
    assert.equal(
      tpl.layoutCount,
      layoutsByTemplate.get(tpl.id)!.size,
      `Hero layoutCount mismatch for ${tpl.id}`
    );
    assert.equal(allPalettePresets.has(tpl.palettePreset), true);
  }

  const cleanLayouts = layoutsByTemplate.get("clean-minimal")!;
  for (const variant of LAYOUT_SWITCHER_VARIANTS) {
    assert.equal(
      cleanLayouts.has(variant.label),
      true,
      `Layout switcher label "${variant.label}" missing in clean-minimal`
    );
  }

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
    HERO_TEMPLATE_OVERVIEW,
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
    INSTALL_METHODS,
    OPTIONAL_ENV_VARS,
    FAQ_HEADER,
    FAQ_ITEMS,
    FINAL_CTA_CONTENT,
    FOOTER_CONTENT,
  });

  assert.equal(/slideflow|slideflow-ai\.example/i.test(serialized), false);
  assert.equal(/lorem\s+ipsum|dolor\s+sit\s+amet/i.test(serialized), false);
  assert.equal(
    /\$\d+\s*\/\s*mo|free\s+trial|enterprise\s+plan|pricing\s+tier/i.test(serialized),
    false
  );
  assert.equal(
    /trusted\s+by\s+\d+|10,000\+|1\s+million\s+slides|4\.9\s*\/\s*5|myclaw/i.test(
      serialized
    ),
    false
  );
  const formatFaq = FAQ_ITEMS.find((item) => item.id === "supported-formats");
  assert.ok(formatFaq);
  assert.match(formatFaq.answer, /\.pptx/i);
  assert.match(formatFaq.answer, /Google Slides/i);
  assert.equal(/\.key|keynote|figma/i.test(formatFaq.answer), false);
});
