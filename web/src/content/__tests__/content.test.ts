import assert from "node:assert/strict";
import test from "node:test";
import {
  FINAL_CTA_CONTENT,
  FOOTER_CONTENT,
  HERO_CONTENT,
  HERO_QUICK_PROMPTS,
  NAV_ITEMS,
  SITE_BRAND,
} from "../site";
import { WORKFLOW_STEPS } from "../workflow";
import {
  BRAND_THEME_OPTIONS,
  CAPABILITY_CHAPTERS,
  DATA_VIZ_SCENARIOS,
  LAYOUT_SWITCHER_VARIANTS,
} from "../capabilities";
import { SHOWCASE_CATEGORIES, SHOWCASE_DECKS } from "../showcase";
import { FAQ_ITEMS } from "../faq";

test("all required landing sections and categories are populated completely", () => {
  assert.equal(SITE_BRAND.name, "SlideFlow AI");
  assert.deepEqual(
    NAV_ITEMS.map((item) => item.label),
    ["Product", "How it works", "Templates", "FAQ"]
  );
  assert.equal(HERO_CONTENT.headline, "Turn your ideas into stunning slides.");
  assert.deepEqual(
    HERO_QUICK_PROMPTS.map((item) => item.label),
    [
      "Startup pitch deck",
      "Marketing strategy",
      "Business report",
      "Educational presentation",
    ]
  );
  assert.deepEqual(
    WORKFLOW_STEPS.map((step) => `${step.number} ${step.title}`),
    [
      "01 Describe your idea",
      "02 Build the story",
      "03 Design every slide",
      "04 Refine and export",
    ]
  );
  assert.equal(CAPABILITY_CHAPTERS.length, 4);
  assert.ok(LAYOUT_SWITCHER_VARIANTS.length >= 4);
  assert.ok(DATA_VIZ_SCENARIOS.length >= 2);
  assert.ok(BRAND_THEME_OPTIONS.length >= 4);

  const expectedCategories = [
    "Pitch decks",
    "Business presentations",
    "Marketing strategies",
    "Educational slides",
    "Reports",
    "Product launches",
  ];
  for (const category of expectedCategories) {
    assert.equal(SHOWCASE_CATEGORIES.includes(category as never), true);
    assert.ok(
      SHOWCASE_DECKS.some((deck) => deck.category === category),
      `Missing showcase deck for category: ${category}`
    );
  }

  assert.deepEqual(
    FAQ_ITEMS.map((item) => item.question),
    [
      "How does AI Slide Generator work?",
      "Can I upload my own documents?",
      "Can I edit the generated slides?",
      "What presentation formats are supported?",
      "Can I use my own brand style?",
    ]
  );
  assert.equal(
    FINAL_CTA_CONTENT.headline,
    "Your next great presentation starts here."
  );
  assert.ok(FOOTER_CONTENT.navigation.length >= 4);
});

test("marketing copy contains zero lorem ipsum, zero fake testimonials/pricing, and zero unsupported format claims", () => {
  const serialized = JSON.stringify({
    SITE_BRAND,
    NAV_ITEMS,
    HERO_CONTENT,
    HERO_QUICK_PROMPTS,
    WORKFLOW_STEPS,
    CAPABILITY_CHAPTERS,
    SHOWCASE_DECKS,
    FAQ_ITEMS,
    FINAL_CTA_CONTENT,
    FOOTER_CONTENT,
  });

  // Zero lorem ipsum
  assert.equal(/lorem\s+ipsum|dolor\s+sit\s+amet/i.test(serialized), false);
  // Zero pricing tiers or dollar-per-month claims
  assert.equal(/\$\d+\s*\/\s*mo|free\s+trial|enterprise\s+plan|pricing\s+tier/i.test(serialized), false);
  // Zero fabricated social proof vanity claims
  assert.equal(/trusted\s+by\s+\d+|10,000\+|1\s+million\s+slides|4\.9\s*\/\s*5|myclaw/i.test(serialized), false);
  // Truthful export formats in FAQ (PowerPoint .pptx and Google Slides; no fake Keynote .key claim)
  const formatFaq = FAQ_ITEMS.find((item) => item.id === "supported-formats");
  assert.ok(formatFaq);
  assert.match(formatFaq.answer, /\.pptx/i);
  assert.match(formatFaq.answer, /Google Slides/i);
  assert.equal(/\.key|keynote|figma/i.test(formatFaq.answer), false);
});
