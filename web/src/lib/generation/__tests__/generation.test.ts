import assert from "node:assert/strict";
import test from "node:test";
import {
  GENERATION_STAGES,
  inferPresentationTypeFromPrompt,
  validateGenerationRequest,
  type GenerationRequest,
} from "../types";
import {
  INITIAL_GENERATION_STATE,
  generationReducer,
} from "../reducer";
import { MockSlideGenerationProvider } from "../mock-provider";

test("validateGenerationRequest rejects empty or whitespace topics and normalizes valid briefs", () => {
  const emptyResult = validateGenerationRequest({
    topic: "   \n\t  ",
    presentationType: "pitch-deck",
    visualStyle: "clean-minimal",
    slideCount: 10,
  });
  assert.equal(emptyResult.ok, false);
  if (!emptyResult.ok) {
    assert.match(emptyResult.message, /topic/i);
  }

  const tooShortResult = validateGenerationRequest({
    topic: "AI",
    presentationType: "pitch-deck",
    visualStyle: "clean-minimal",
    slideCount: 10,
  });
  assert.equal(tooShortResult.ok, false);

  const longTopic = `  ${"Autonomous supply-chain forecasting platform ".repeat(8)}  `;
  const validResult = validateGenerationRequest({
    topic: longTopic,
    presentationType: "business-report",
    visualStyle: "mission-brief",
    slideCount: 8,
  });
  assert.equal(validResult.ok, true);
  if (validResult.ok) {
    assert.equal(validResult.value.topic.startsWith("Autonomous"), true);
    assert.ok(validResult.value.displayTitle.length <= 72);
    assert.equal(validResult.value.slideCount, 8);
  }
});

test("GENERATION_STAGES defines the four ordered user-facing generation stages", () => {
  assert.deepEqual(
    GENERATION_STAGES.map((stage) => stage.label),
    [
      "Understanding your brief",
      "Creating the outline",
      "Designing slides",
      "Preparing your presentation",
    ]
  );
});

test("generationReducer enforces runId isolation, cancellation, and error recovery", () => {
  const req: GenerationRequest = {
    topic: "Q3 Enterprise Expansion Strategy",
    presentationType: "business-report",
    visualStyle: "clean-minimal",
    slideCount: 8,
  };

  let state = generationReducer(INITIAL_GENERATION_STATE, {
    type: "VALIDATION_FAILED",
    message: "Please enter a presentation topic.",
  });
  assert.equal(state.status, "validation_error");

  state = generationReducer(state, {
    type: "START_RUN",
    runId: 1,
    request: req,
  });
  assert.equal(state.status, "running");
  assert.equal(state.runId, 1);
  assert.equal(state.activeStageIndex, 0);

  // Advance stage for active run
  state = generationReducer(state, {
    type: "STAGE_PROGRESS",
    runId: 1,
    stageIndex: 2,
    detail: "Assigning distinct slide layouts",
  });
  assert.equal(state.status, "running");
  assert.equal(state.activeStageIndex, 2);

  // Start a newer run (runId: 2) while run 1 is active
  state = generationReducer(state, {
    type: "START_RUN",
    runId: 2,
    request: { ...req, topic: "Series A Investor Narrative" },
  });
  assert.equal(state.status, "running");
  assert.equal(state.runId, 2);
  assert.equal(state.activeStageIndex, 0);

  // Stale events from runId 1 MUST be ignored
  const afterStaleStage = generationReducer(state, {
    type: "STAGE_PROGRESS",
    runId: 1,
    stageIndex: 3,
    detail: "Stale progress",
  });
  assert.deepEqual(afterStaleStage, state);

  const afterStaleError = generationReducer(state, {
    type: "RUN_FAILED",
    runId: 1,
    message: "Stale error",
  });
  assert.deepEqual(afterStaleError, state);

  // Cancel active run
  const cancelled = generationReducer(state, { type: "CANCEL_RUN", runId: 2 });
  assert.equal(cancelled.status, "cancelled");
  assert.equal(cancelled.request.topic, "Series A Investor Narrative");

  // Error -> Reset recovery
  const failed = generationReducer(state, {
    type: "RUN_FAILED",
    runId: 2,
    message: "Backend timeout",
  });
  assert.equal(failed.status, "error");
  assert.equal(failed.message, "Backend timeout");

  const cleared = generationReducer(failed, { type: "CLEAR_ERROR" });
  assert.equal(cleared.status, "idle");
});

test("MockSlideGenerationProvider emits all 4 stages, marks mode as simulation, and avoids consecutive duplicate layouts", async () => {
  const provider = new MockSlideGenerationProvider({ stageDelayMs: 5 });
  const observedStages: string[] = [];

  const deck = await provider.generate(
    {
      topic: "Launch plan for an AI clinical documentation assistant",
      presentationType: "product-launch",
      visualStyle: "mission-brief",
      slideCount: 10,
    },
    {
      onStage: (update) => {
        observedStages.push(update.label);
      },
    }
  );

  assert.deepEqual(observedStages, [
    "Understanding your brief",
    "Creating the outline",
    "Designing slides",
    "Preparing your presentation",
  ]);
  assert.equal(deck.mode, "simulation");
  assert.match(deck.simulationNotice, /simulat/i);
  assert.equal(deck.requestedSlideCount, 10);
  assert.equal(deck.visualStyle, "mission-brief");
  assert.equal(deck.presentationType, "product-launch");
  assert.ok(deck.slides.length >= 6 && deck.slides.length <= 10);

  // Enforce the real Slide Generator skill rule: never repeat layoutType consecutively
  for (let i = 1; i < deck.slides.length; i++) {
    assert.notEqual(
      deck.slides[i].layoutType,
      deck.slides[i - 1].layoutType,
      `Slides ${i} and ${i + 1} repeated layoutType "${deck.slides[i].layoutType}"`
    );
  }

  // Skill-compatible plan.json preview contract
  assert.equal(deck.planPreview.design_system.template, "mission-brief");
  assert.equal(deck.planPreview.slides.length, deck.slides.length);
  assert.equal(deck.planPreview.export_targets.includes("pptx"), true);
  assert.equal(deck.planPreview.export_targets.includes("google-slides"), true);
});

test("MockSlideGenerationProvider honors AbortSignal cancellation cleanly", async () => {
  const provider = new MockSlideGenerationProvider({ stageDelayMs: 40 });
  const controller = new AbortController();

  const promise = provider.generate(
    {
      topic: "Quarterly SaaS Retention Review",
      presentationType: "business-report",
      visualStyle: "neo-tactile",
      slideCount: 8,
    },
    {
      signal: controller.signal,
      onStage: (update) => {
        if (update.index === 1) {
          controller.abort();
        }
      },
    }
  );

  await assert.rejects(promise, (err: unknown) => {
    return err instanceof Error && err.name === "AbortError";
  });
});

test("inferPresentationTypeFromPrompt classifies quick prompts accurately", () => {
  assert.equal(
    inferPresentationTypeFromPrompt("Create a 10-slide pitch deck for my AI startup"),
    "pitch-deck"
  );
  assert.equal(
    inferPresentationTypeFromPrompt("Q4 B2B marketing strategy and channel roadmap"),
    "marketing-strategy"
  );
  assert.equal(
    inferPresentationTypeFromPrompt("Quarterly business report with ARR and net retention"),
    "business-report"
  );
  assert.equal(
    inferPresentationTypeFromPrompt("University lecture on distributed consensus algorithms"),
    "educational"
  );
  assert.equal(
    inferPresentationTypeFromPrompt("Product launch briefing for our new developer platform"),
    "product-launch"
  );
});
