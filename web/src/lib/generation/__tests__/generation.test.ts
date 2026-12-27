import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  GENERATION_STAGES,
  TEMPLATE_LAYOUT_MAP,
  inferPresentationTypeFromPrompt,
  validateGenerationRequest,
  type GenerationRequest,
  type PresentationType,
  type SlideCountOption,
  type VisualStyleId,
} from "../types";
import {
  INITIAL_GENERATION_STATE,
  generationReducer,
} from "../reducer";
import { MockSlideGenerationProvider } from "../mock-provider";

test("validateGenerationRequest rejects empty, short, and invalid slideCount inputs while normalizing valid briefs", () => {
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

  const invalidCount = validateGenerationRequest({
    topic: "Valid presentation topic",
    presentationType: "pitch-deck",
    visualStyle: "clean-minimal",
    slideCount: 99 as unknown as SlideCountOption,
  });
  assert.equal(invalidCount.ok, false);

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

test("generationReducer enforces runId isolation, terminal cancellation, stale-success rejection, and reset recovery", () => {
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

  state = generationReducer(state, {
    type: "STAGE_PROGRESS",
    runId: 1,
    stageIndex: 2,
    detail: "Assigning distinct slide layouts",
  });
  assert.equal(state.status, "running");
  assert.equal(state.activeStageIndex, 2);

  // Start newer run (runId: 2)
  state = generationReducer(state, {
    type: "START_RUN",
    runId: 2,
    request: { ...req, topic: "Series A Investor Narrative" },
  });
  assert.equal(state.status, "running");
  assert.equal(state.runId, 2);

  // Stale events from runId 1 MUST be ignored
  assert.deepEqual(
    generationReducer(state, {
      type: "STAGE_PROGRESS",
      runId: 1,
      stageIndex: 3,
      detail: "Stale progress",
    }),
    state
  );
  assert.deepEqual(
    generationReducer(state, {
      type: "RUN_FAILED",
      runId: 1,
      message: "Stale error",
    }),
    state
  );
  assert.deepEqual(
    generationReducer(state, {
      type: "RUN_SUCCEEDED",
      runId: 1,
      deck: {} as never,
    }),
    state
  );

  // Cancel active run -> late RUN_FAILED for same runId MUST NOT overwrite cancelled state
  const cancelled = generationReducer(state, { type: "CANCEL_RUN", runId: 2 });
  assert.equal(cancelled.status, "cancelled");
  const lateFailureAfterCancel = generationReducer(cancelled, {
    type: "RUN_FAILED",
    runId: 2,
    message: "Late network abort error",
  });
  assert.deepEqual(lateFailureAfterCancel, cancelled);

  // Active run failure -> CLEAR_ERROR and RESET
  const activeRun3 = generationReducer(cancelled, {
    type: "START_RUN",
    runId: 3,
    request: req,
  });
  const failed = generationReducer(activeRun3, {
    type: "RUN_FAILED",
    runId: 3,
    message: "Backend timeout",
  });
  assert.equal(failed.status, "error");
  assert.equal(failed.message, "Backend timeout");

  assert.equal(generationReducer(failed, { type: "CLEAR_ERROR" }).status, "idle");
  assert.equal(generationReducer(activeRun3, { type: "RESET" }).status, "idle");
});

test("MockSlideGenerationProvider produces valid DeckPlanSchema layouts across all presentation types, styles, and slide counts", async () => {
  const provider = new MockSlideGenerationProvider({ stageDelayMs: 0 });
  const types: readonly PresentationType[] = [
    "pitch-deck",
    "business-report",
    "marketing-strategy",
    "educational",
    "product-launch",
  ];
  const styles: readonly VisualStyleId[] = [
    "clean-minimal",
    "neo-tactile",
    "field-notes",
    "mission-brief",
    "pastel-pop",
  ];
  const counts: readonly SlideCountOption[] = [6, 8, 10, 12];

  // Verify mapped layout IDs exist verbatim in root repo templates/<id>/template.json with role parity
  const repoRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../../../../.."
  );
  const templateRolesByStyle = new Map<
    VisualStyleId,
    Map<string, readonly string[] | undefined>
  >();
  for (const style of styles) {
    const manifestPath = path.join(repoRoot, "templates", style, "template.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as {
      layouts: { id: string; roles?: string[] }[];
    };
    const roleMap = new Map(manifest.layouts.map((layout) => [layout.id, layout.roles]));
    templateRolesByStyle.set(style, roleMap);
    for (const mappedId of Object.values(TEMPLATE_LAYOUT_MAP[style])) {
      assert.equal(
        roleMap.has(mappedId),
        true,
        `Mapped layout "${mappedId}" missing from templates/${style}/template.json`
      );
    }
  }

  for (const presentationType of types) {
    for (const slideCount of counts) {
      const style = styles[(types.indexOf(presentationType) + counts.indexOf(slideCount)) % styles.length];
      const observedStages: string[] = [];
      const deck = await provider.generate(
        {
          topic: `Structured deck for ${presentationType} (${slideCount})`,
          presentationType,
          visualStyle: style,
          slideCount,
        },
        {
          onStage: (update) => observedStages.push(update.label),
        }
      );

      assert.deepEqual(observedStages, [
        "Understanding your brief",
        "Creating the outline",
        "Designing slides",
        "Preparing your presentation",
      ]);
      assert.equal(deck.mode, "simulation");
      assert.match(deck.simulationNotice ?? "", /simulat/i);
      assert.equal(deck.planPreview.meta.total_slides, deck.slides.length);
      assert.equal(deck.planPreview.design_system.template, style);

      // Verify sequential numbering, role-layout alignment, and non-consecutive duplicate layout_type
      const roleMap = templateRolesByStyle.get(style)!;
      for (let i = 0; i < deck.slides.length; i++) {
        assert.equal(deck.slides[i].index, i + 1);
        assert.equal(deck.planPreview.slides[i].index, i + 1);
        assert.equal(deck.planPreview.slides[i].role, deck.slides[i].role);
        const allowedRoles = roleMap.get(deck.planPreview.slides[i].layout_type);
        if (allowedRoles && allowedRoles.length > 0) {
          assert.equal(
            allowedRoles.includes(deck.planPreview.slides[i].role),
            true,
            `${style}: layout "${deck.planPreview.slides[i].layout_type}" does not support role "${deck.planPreview.slides[i].role}"`
          );
        }
        if (i > 0) {
          assert.notEqual(
            deck.slides[i].layoutType,
            deck.slides[i - 1].layoutType,
            `${presentationType}/${slideCount}: repeated layoutType`
          );
          assert.notEqual(
            deck.planPreview.slides[i].layout_type,
            deck.planPreview.slides[i - 1].layout_type,
            `${presentationType}/${slideCount}: repeated template layout_type`
          );
          // Content & closing eyebrows must be sequentially numbered (01, 02, ...)
          assert.equal(
            deck.slides[i].eyebrow.startsWith(`${String(i).padStart(2, "0")} · `),
            true,
            `Expected sequential eyebrow prefix on slide ${i + 1}, got "${deck.slides[i].eyebrow}"`
          );
        }
      }
    }
  }
});

test("MockSlideGenerationProvider rejects invalid requests, pre-aborted signals, and mid-flight aborts", async () => {
  const provider = new MockSlideGenerationProvider({ stageDelayMs: 30 });

  await assert.rejects(
    provider.generate({
      topic: "   ",
      presentationType: "pitch-deck",
      visualStyle: "clean-minimal",
      slideCount: 10,
    }),
    /topic/i
  );

  const preAborted = new AbortController();
  preAborted.abort();
  await assert.rejects(
    provider.generate(
      {
        topic: "Pre-aborted brief",
        presentationType: "pitch-deck",
        visualStyle: "clean-minimal",
        slideCount: 8,
      },
      { signal: preAborted.signal }
    ),
    (err: unknown) => err instanceof Error && err.name === "AbortError"
  );

  const midController = new AbortController();
  await assert.rejects(
    provider.generate(
      {
        topic: "Quarterly SaaS Retention Review",
        presentationType: "business-report",
        visualStyle: "neo-tactile",
        slideCount: 8,
      },
      {
        signal: midController.signal,
        onStage: (update) => {
          if (update.index === 1) midController.abort();
        },
      }
    ),
    (err: unknown) => err instanceof Error && err.name === "AbortError"
  );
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
