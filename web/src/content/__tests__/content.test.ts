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
import {
  HOW_IT_WORKS_HEADER,
  WORKFLOW_MOCKUP_DATA,
  WORKFLOW_STEPS,
  WORKFLOW_STEP_3_SAMPLE_SLIDE,
} from "../workflow";
import {
  BRAND_PREVIEW_SLIDE,
  BRAND_THEME_OPTIONS,
  CAPABILITIES_HEADER,
  CAPABILITY_CHAPTERS,
  DATA_VIZ_SCENARIOS,
  LAYOUT_SWITCHER_VARIANTS,
  RESEARCH_SYNTHESIS_DEMO,
} from "../capabilities";
import {
  SHOWCASE_CATEGORIES,
  SHOWCASE_DECKS,
  SHOWCASE_HEADER,
} from "../showcase";
import { FAQ_HEADER, FAQ_ITEMS } from "../faq";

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
    const matching = SHOWCASE_DECKS.filter((deck) => deck.category === category);
    assert.ok(matching.length >= 1, `Missing showcase deck for category: ${category}`);
    for (const deck of matching) {
      assert.ok(deck.demoPrompt.length > 15, `Missing demoPrompt on ${deck.id}`);
      assert.equal(/presentations presentation|reports presentation/i.test(deck.demoPrompt), false);
    }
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

test("all exported marketing and mockup copy contains zero lorem ipsum, fake claims, or unsupported formats", () => {
  const serialized = JSON.stringify({
    SITE_BRAND,
    NAV_ITEMS,
    HERO_CONTENT,
    HERO_QUICK_PROMPTS,
    HOW_IT_WORKS_HEADER,
    WORKFLOW_STEPS,
    WORKFLOW_MOCKUP_DATA,
    WORKFLOW_STEP_3_SAMPLE_SLIDE,
    CAPABILITIES_HEADER,
    CAPABILITY_CHAPTERS,
    RESEARCH_SYNTHESIS_DEMO,
    LAYOUT_SWITCHER_VARIANTS,
    DATA_VIZ_SCENARIOS,
    BRAND_THEME_OPTIONS,
    BRAND_PREVIEW_SLIDE,
    SHOWCASE_HEADER,
    SHOWCASE_DECKS,
    FAQ_HEADER,
    FAQ_ITEMS,
    FINAL_CTA_CONTENT,
    FOOTER_CONTENT,
  });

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
  // Truthful export formats in FAQ (PowerPoint .pptx and Google Slides; no unsupported Keynote/Figma)
  const formatFaq = FAQ_ITEMS.find((item) => item.id === "supported-formats");
  assert.ok(formatFaq);
  assert.match(formatFaq.answer, /\.pptx/i);
  assert.match(formatFaq.answer, /Google Slides/i);
  assert.equal(/\.key|keynote|figma/i.test(formatFaq.answer), false);
});
