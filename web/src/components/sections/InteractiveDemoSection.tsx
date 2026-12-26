"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type RefObject,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Info,
  Loader2,
  Presentation,
  RotateCcw,
  Sparkles,
  Square,
} from "lucide-react";
import { MockSlideGenerationProvider } from "@/lib/generation/mock-provider";
import type { SlideGenerationProvider } from "@/lib/generation/provider";
import {
  INITIAL_GENERATION_STATE,
  generationReducer,
} from "@/lib/generation/reducer";
import {
  GENERATION_STAGES,
  inferPresentationTypeFromPrompt,
  validateGenerationRequest,
  type GenerationRequest,
  type PresentationType,
  type SlideCountOption,
  type VisualStyleId,
} from "@/lib/generation/types";
import { CopyButton } from "@/components/ui/CopyButton";
import { RevealSection } from "@/components/ui/MotionPrimitives";
import { SlideFrame16x9 } from "@/components/ui/SlideFrame16x9";

export interface DemoIncomingTrigger {
  readonly id: number;
  readonly prompt: string;
  readonly presentationType?: PresentationType;
  readonly visualStyle?: VisualStyleId;
  readonly autoRun?: boolean;
}

interface InteractiveDemoSectionProps {
  readonly provider?: SlideGenerationProvider;
  readonly incomingTrigger?: DemoIncomingTrigger | null;
  readonly topicInputRef?: RefObject<HTMLTextAreaElement | null>;
}

const TYPE_OPTIONS: readonly {
  readonly id: PresentationType;
  readonly label: string;
}[] = [
  { id: "pitch-deck", label: "Pitch deck" },
  { id: "business-report", label: "Business report" },
  { id: "marketing-strategy", label: "Marketing strategy" },
  { id: "educational", label: "Educational deck" },
  { id: "product-launch", label: "Product launch" },
];

const STYLE_OPTIONS: readonly {
  readonly id: VisualStyleId;
  readonly label: string;
  readonly hint: string;
}[] = [
  { id: "clean-minimal", label: "Clean Minimal", hint: "Hairline corporate" },
  { id: "neo-tactile", label: "Neo-Tactile", hint: "Dot grid & bold cards" },
  { id: "field-notes", label: "Field Notes", hint: "Editorial warm paper" },
  { id: "mission-brief", label: "Mission Brief", hint: "Swiss technical" },
  { id: "pastel-pop", label: "Pastel Pop", hint: "Warm color blocks" },
];

const SLIDE_COUNT_OPTIONS: readonly SlideCountOption[] = [6, 8, 10, 12];

export function InteractiveDemoSection({
  provider,
  incomingTrigger,
  topicInputRef,
}: InteractiveDemoSectionProps) {
  const activeProvider = useMemo(
    () => provider ?? new MockSlideGenerationProvider({ stageDelayMs: 520 }),
    [provider]
  );
  const isSimulationProvider = activeProvider.mode === "simulation";

  const [topic, setTopic] = useState(
    "Series A pitch deck for an AI workflow assistant that automates quarterly board reporting"
  );
  const [presentationType, setPresentationType] =
    useState<PresentationType>("pitch-deck");
  const [visualStyle, setVisualStyle] =
    useState<VisualStyleId>("clean-minimal");
  const [slideCount, setSlideCount] = useState<SlideCountOption>(10);

  const [state, dispatch] = useReducer(
    generationReducer,
    INITIAL_GENERATION_STATE
  );
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [previewTab, setPreviewTab] = useState<"slides" | "plan">("slides");

  const runCounterRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastTriggerIdRef = useRef<number | null>(null);

  const runGeneration = useCallback(
    async (request: GenerationRequest) => {
      const validation = validateGenerationRequest(request);
      if (!validation.ok) {
        abortControllerRef.current?.abort();
        dispatch({ type: "VALIDATION_FAILED", message: validation.message });
        return;
      }

      // Abort any prior in-flight run before starting the next
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const runId = ++runCounterRef.current;
      setActiveSlideIdx(0);
      setPreviewTab("slides");
      dispatch({ type: "START_RUN", runId, request });

      try {
        const deck = await activeProvider.generate(request, {
          signal: controller.signal,
          onStage: (update) => {
            dispatch({
              type: "STAGE_PROGRESS",
              runId,
              stageIndex: update.index,
              detail: update.detail,
            });
          },
        });
        dispatch({ type: "RUN_SUCCEEDED", runId, deck });
      } catch (err: unknown) {
        if (
          controller.signal.aborted ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          dispatch({ type: "CANCEL_RUN", runId });
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : "Something went wrong while preparing the preview.";
        dispatch({ type: "RUN_FAILED", runId, message });
      }
    },
    [activeProvider]
  );

  // Clean up any active run if component unmounts
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // Respond cleanly to triggers sent from Hero or Showcase
  useEffect(() => {
    if (!incomingTrigger || incomingTrigger.id === lastTriggerIdRef.current) {
      return;
    }
    lastTriggerIdRef.current = incomingTrigger.id;
    const inferredType =
      incomingTrigger.presentationType ??
      inferPresentationTypeFromPrompt(incomingTrigger.prompt);
    const nextStyle = incomingTrigger.visualStyle ?? visualStyle;

    setTopic(incomingTrigger.prompt);
    setPresentationType(inferredType);
    setVisualStyle(nextStyle);

    if (incomingTrigger.autoRun) {
      void runGeneration({
        topic: incomingTrigger.prompt,
        presentationType: inferredType,
        visualStyle: nextStyle,
        slideCount,
      });
    }
  }, [incomingTrigger, runGeneration, slideCount, visualStyle]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runGeneration({
      topic,
      presentationType,
      visualStyle,
      slideCount,
    });
  };

  const handleCancel = () => {
    abortControllerRef.current?.abort();
  };

  return (
    <section
      id="demo"
      className="scroll-mt-20 border-t border-ink/[0.07] bg-canvas py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1176px] px-5 sm:px-6 lg:px-8">
        <RevealSection className="mx-auto max-w-[680px] text-center">
          <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.12em] text-accent">
            INTERACTIVE WORKFLOW SIMULATOR
          </p>
          <h2 className="mt-3 font-display text-[2rem] leading-[1.08] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.75rem]">
            Inspect how slide-generator builds a validated plan.json.
          </h2>
          <p className="mt-4 text-[16px] leading-[1.6] text-ink-secondary sm:text-[17px]">
            Choose a topic, presentation type, shipped structural template, and slide count to walk through the stages and inspect a real DeckPlanSchema-valid plan.json.
          </p>
        </RevealSection>

        {/* Honest Simulation Disclosure Strip (only shown when provider runs in simulation mode) */}
        {isSimulationProvider ? (
          <div className="mx-auto mt-8 flex max-w-[920px] items-start gap-3 rounded-2xl border border-accent/20 bg-accent-soft/55 px-4 py-3 text-[13px] leading-[1.55] text-ink-secondary">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-accent"
              aria-hidden="true"
            />
            <p>
              <strong className="font-semibold text-ink">
                Front-end preview simulation:
              </strong>{" "}
              This browser preview simulates the slide-generator workflow with local mock data and does not run a server LLM or compile .pptx here. It produces valid Stage 1{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11.5px] text-ink">
                plan.json
              </code>{" "}
              output and wires through{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11.5px] text-ink">
                SlideGenerationProvider
              </code>{" "}
              so a live skill API can attach directly.
            </p>
          </div>
        ) : null}

        {/* Interactive Demo Workspace */}
        <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Panel: Configuration Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-[24px] border border-ink/[0.08] bg-white p-5 shadow-card sm:p-6 lg:col-span-5"
          >
            <div className="space-y-5">
              {/* Topic Input */}
              <div>
                <label
                  htmlFor="demo-topic-input"
                  className="block text-[13px] font-semibold text-ink"
                >
                  Presentation topic
                </label>
                <textarea
                  ref={topicInputRef}
                  id="demo-topic-input"
                  rows={3}
                  value={topic}
                  onChange={(e) => {
                    setTopic(e.target.value);
                    if (state.status === "validation_error") {
                      dispatch({ type: "CLEAR_ERROR" });
                    }
                  }}
                  placeholder="Describe your topic, audience, or presentation goal..."
                  className="mt-2 w-full resize-none rounded-xl border border-ink/[0.12] bg-canvas px-3.5 py-2.5 text-[14px] leading-[1.55] text-ink placeholder:text-ink-muted focus:border-accent focus:bg-white focus:outline-none"
                />
                {state.status === "validation_error" ? (
                  <p
                    role="alert"
                    className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-red-600"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{state.message}</span>
                  </p>
                ) : null}
              </div>

              {/* Presentation Type */}
              <div>
                <span className="block text-[13px] font-semibold text-ink">
                  Presentation type
                </span>
                <div
                  role="group"
                  aria-label="Presentation type"
                  className="mt-2 flex flex-wrap gap-1.5"
                >
                  {TYPE_OPTIONS.map((opt) => {
                    const active = opt.id === presentationType;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setPresentationType(opt.id)}
                        className={`rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                          active
                            ? "border-accent bg-accent-soft text-accent-hover"
                            : "border-ink/[0.1] bg-white text-ink-secondary hover:border-ink/25 hover:text-ink"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Visual Style */}
              <div>
                <span className="block text-[13px] font-semibold text-ink">
                  Visual style
                </span>
                <div
                  role="group"
                  aria-label="Visual style"
                  className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2"
                >
                  {STYLE_OPTIONS.map((opt) => {
                    const active = opt.id === visualStyle;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setVisualStyle(opt.id)}
                        className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                          active
                            ? "border-accent bg-accent-soft/60"
                            : "border-ink/[0.09] bg-canvas/60 hover:border-ink/20 hover:bg-white"
                        }`}
                      >
                        <p className="text-[12.5px] font-semibold text-ink">
                          {opt.label}
                        </p>
                        <p className="text-[11px] text-ink-muted">{opt.hint}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Approximate Slide Count */}
              <div>
                <span className="block text-[13px] font-semibold text-ink">
                  Approximate slide count
                </span>
                <div
                  role="group"
                  aria-label="Approximate slide count"
                  className="mt-2 grid grid-cols-4 gap-2"
                >
                  {SLIDE_COUNT_OPTIONS.map((count) => {
                    const active = count === slideCount;
                    return (
                      <button
                        key={count}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSlideCount(count)}
                        className={`rounded-xl border py-2 font-mono text-[13px] font-semibold transition-colors ${
                          active
                            ? "border-ink bg-ink text-white"
                            : "border-ink/[0.1] bg-white text-ink-secondary hover:border-ink/25 hover:text-ink"
                        }`}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Action Controls */}
              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="submit"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-[14.5px] font-semibold text-white shadow-[0_1px_2px_rgba(79,70,229,0.28)] transition-colors hover:bg-accent-hover"
                >
                  {state.status === "running" ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span>
                        {isSimulationProvider
                          ? "Generating preview…"
                          : "Generating deck…"}
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <span>Generate</span>
                    </>
                  )}
                </button>

                {state.status === "running" ? (
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-ink/[0.14] bg-white px-3.5 py-3 text-[13.5px] font-medium text-ink transition-colors hover:bg-surface-subtle"
                  >
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Cancel</span>
                  </button>
                ) : null}
              </div>
            </div>
          </form>

          {/* Right Panel: Generation Pipeline & Sample Deck Preview */}
          <div className="rounded-[24px] border border-ink/[0.08] bg-white p-5 shadow-studio sm:p-6 lg:col-span-7">
            <AnimatePresence mode="wait">
              {state.status === "idle" || state.status === "validation_error" ? (
                <motion.div
                  key="demo-idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="flex min-h-[420px] flex-col justify-between rounded-2xl border border-dashed border-ink/[0.14] bg-canvas/70 p-6 sm:p-8"
                >
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-mono text-[11px] font-semibold text-ink-secondary ring-1 ring-ink/[0.08]">
                      <Presentation className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      <span>
                        {isSimulationProvider
                          ? "Ready to simulate"
                          : "Ready to generate"}
                      </span>
                    </span>
                    <h3 className="mt-4 font-display text-[22px] font-bold tracking-[-0.025em] text-ink">
                      Configure your brief and press Generate
                    </h3>
                    <p className="mt-2 max-w-[460px] text-[14.5px] leading-[1.6] text-ink-secondary">
                      Watch slide-generator walk through all four workflow stages and assemble a navigable 16:9{" "}
                      {isSimulationProvider ? "sample presentation" : "presentation"}{" "}
                      plus its real Stage 1{" "}
                      <code className="font-mono text-[12.5px] text-ink">
                        plan.json
                      </code>
                      .
                    </p>
                  </div>

                  <ol className="mt-8 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {GENERATION_STAGES.map((stage) => (
                      <li
                        key={stage.id}
                        className="rounded-xl border border-ink/[0.07] bg-white px-3.5 py-3"
                      >
                        <span className="font-mono text-[11px] font-bold text-accent">
                          0{stage.index + 1}
                        </span>
                        <p className="mt-0.5 text-[13px] font-semibold text-ink">
                          {stage.label}
                        </p>
                      </li>
                    ))}
                  </ol>
                </motion.div>
              ) : null}

              {state.status === "running" ? (
                <motion.div
                  key={`demo-running-${state.runId}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.15 }}
                  className="flex min-h-[420px] flex-col justify-between rounded-2xl bg-canvas p-6 sm:p-7"
                  aria-live="polite"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 font-mono text-[11.5px] font-semibold text-accent">
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                        <span>
                          {isSimulationProvider
                            ? "Simulated preview running"
                            : "Generating presentation"}
                        </span>
                      </span>
                      <span className="font-mono text-[12px] font-semibold text-ink">
                        Stage {state.activeStageIndex + 1} /{" "}
                        {GENERATION_STAGES.length}
                      </span>
                    </div>

                    {/* Progress bar */}
                    <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-ink/[0.08]">
                      <motion.div
                        className="h-full rounded-full bg-accent"
                        initial={{ width: "10%" }}
                        animate={{
                          width: `${((state.activeStageIndex + 1) / GENERATION_STAGES.length) * 100}%`,
                        }}
                        transition={{ duration: 0.35 }}
                      />
                    </div>

                    {/* Stage list */}
                    <ol className="mt-6 space-y-3">
                      {GENERATION_STAGES.map((stage) => {
                        const completed = stage.index < state.activeStageIndex;
                        const active = stage.index === state.activeStageIndex;
                        return (
                          <li
                            key={stage.id}
                            className={`flex items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                              active
                                ? "border-accent/35 bg-white shadow-[0_6px_18px_-8px_rgba(79,70,229,0.2)]"
                                : completed
                                  ? "border-emerald-200/80 bg-emerald-50/50"
                                  : "border-ink/[0.07] bg-white/50 opacity-60"
                            }`}
                          >
                            <div className="mt-0.5 shrink-0">
                              {completed ? (
                                <CheckCircle2
                                  className="h-4.5 w-4.5 text-emerald-600"
                                  aria-hidden="true"
                                />
                              ) : active ? (
                                <Loader2
                                  className="h-4.5 w-4.5 animate-spin text-accent"
                                  aria-hidden="true"
                                />
                              ) : (
                                <span className="inline-block h-4 w-4 rounded-full border border-ink/20" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-[14px] font-semibold text-ink">
                                {stage.label}
                              </p>
                              <p className="mt-0.5 text-[12.5px] text-ink-secondary">
                                {active ? state.stageDetail : stage.defaultDetail}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </div>

                  {isSimulationProvider ? (
                    <p className="mt-5 font-mono text-[11.5px] text-ink-muted">
                      Preview mode · No external API calls are executed during this browser simulation.
                    </p>
                  ) : null}
                </motion.div>
              ) : null}

              {state.status === "cancelled" ? (
                <motion.div
                  key="demo-cancelled"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="flex min-h-[420px] flex-col items-start justify-center rounded-2xl border border-ink/[0.09] bg-canvas p-8"
                >
                  <span className="rounded-full bg-surface-muted px-3 py-1 font-mono text-[11px] font-semibold text-ink-secondary">
                    {isSimulationProvider
                      ? "Simulation cancelled"
                      : "Generation cancelled"}
                  </span>
                  <h3 className="mt-3 font-display text-[20px] font-bold text-ink">
                    {isSimulationProvider
                      ? "Preview run stopped cleanly"
                      : "Generation stopped cleanly"}
                  </h3>
                  <p className="mt-2 max-w-[440px] text-[14.5px] leading-[1.6] text-ink-secondary">
                    Adjust your topic, presentation type, or visual style on the left, then click Generate whenever you are ready.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      void runGeneration({
                        topic,
                        presentationType,
                        visualStyle,
                        slideCount,
                      })
                    }
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-accent"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {isSimulationProvider
                        ? "Run simulation again"
                        : "Generate again"}
                    </span>
                  </button>
                </motion.div>
              ) : null}

              {state.status === "error" ? (
                <motion.div
                  key="demo-error"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  role="alert"
                  className="flex min-h-[420px] flex-col items-start justify-center rounded-2xl border border-red-200 bg-red-50/50 p-8"
                >
                  <AlertCircle className="h-6 w-6 text-red-600" aria-hidden="true" />
                  <h3 className="mt-3 font-display text-[20px] font-bold text-ink">
                    {isSimulationProvider
                      ? "Could not prepare preview"
                      : "Could not generate presentation"}
                  </h3>
                  <p className="mt-1.5 text-[14px] text-ink-secondary">
                    {state.message}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      void runGeneration({
                        topic,
                        presentationType,
                        visualStyle,
                        slideCount,
                      })
                    }
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-accent"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Try again</span>
                  </button>
                </motion.div>
              ) : null}

              {state.status === "ready" ? (
                <motion.div
                  key={`demo-ready-${state.deck.id}-${state.runId}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.15 }}
                  className="space-y-4"
                >
                  {/* Top Bar: Simulation badge + Slides/Plan switch */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/[0.08] pb-3.5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {state.deck.mode === "simulation" ? (
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-amber-800 ring-1 ring-amber-200/90">
                            Simulated Preview
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-emerald-700 ring-1 ring-emerald-200/90">
                            Generated Deck
                          </span>
                        )}
                        <span className="font-mono text-[11px] text-ink-muted">
                          Showing {state.deck.slides.length} key slides of{" "}
                          {state.deck.requestedSlideCount}-slide outline
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-display text-[17px] font-bold tracking-[-0.02em] text-ink">
                        {state.deck.title}
                      </h3>
                    </div>

                    <div
                      role="group"
                      aria-label="Preview display mode"
                      className="inline-flex rounded-full bg-surface-subtle p-1"
                    >
                      <button
                        type="button"
                        onClick={() => setPreviewTab("slides")}
                        aria-pressed={previewTab === "slides"}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                          previewTab === "slides"
                            ? "bg-white text-ink shadow-[0_1px_2px_rgba(20,21,25,0.08)]"
                            : "text-ink-secondary hover:text-ink"
                        }`}
                      >
                        <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Slides</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewTab("plan")}
                        aria-pressed={previewTab === "plan"}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                          previewTab === "plan"
                            ? "bg-white text-ink shadow-[0_1px_2px_rgba(20,21,25,0.08)]"
                            : "text-ink-secondary hover:text-ink"
                        }`}
                      >
                        <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>plan.json</span>
                      </button>
                    </div>
                  </div>

                  {previewTab === "slides" ? (
                    <div
                      role="region"
                      tabIndex={0}
                      aria-label="Generated presentation preview. Use Left and Right arrow keys to switch slides."
                      onKeyDown={(e) => {
                        if (e.key === "ArrowRight") {
                          e.preventDefault();
                          setActiveSlideIdx(
                            (prev) => (prev + 1) % state.deck.slides.length
                          );
                        } else if (e.key === "ArrowLeft") {
                          e.preventDefault();
                          setActiveSlideIdx((prev) =>
                            prev === 0
                              ? state.deck.slides.length - 1
                              : prev - 1
                          );
                        }
                      }}
                      className="space-y-4 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                    >
                      <div className="overflow-hidden rounded-xl shadow-[0_12px_30px_-12px_rgba(20,21,25,0.18),0_0_0_1px_rgba(20,21,25,0.08)]">
                        <SlideFrame16x9
                          slide={
                            state.deck.slides[activeSlideIdx] ??
                            state.deck.slides[0]
                          }
                          visualStyle={state.deck.visualStyle}
                          palettePreset={state.deck.palettePreset}
                          totalSlides={state.deck.slides.length}
                          size="stage"
                        />
                      </div>

                      {/* Navigation + Notes */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setActiveSlideIdx((prev) =>
                                prev === 0
                                  ? state.deck.slides.length - 1
                                  : prev - 1
                              )
                            }
                            aria-label="Previous generated slide"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-ink/[0.1] bg-white text-ink transition-colors hover:bg-surface-subtle"
                          >
                            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <span className="font-mono text-[12px] font-medium text-ink-secondary">
                            Slide {activeSlideIdx + 1} /{" "}
                            {state.deck.slides.length}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setActiveSlideIdx(
                                (prev) => (prev + 1) % state.deck.slides.length
                              )
                            }
                            aria-label="Next generated slide"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-ink/[0.1] bg-white text-ink transition-colors hover:bg-surface-subtle"
                          >
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>

                        <span className="font-mono text-[11px] text-ink-muted">
                          layout:{" "}
                          {state.deck.planPreview.slides[activeSlideIdx]
                            ?.layout_type ?? "hero_cover"}
                        </span>
                      </div>

                      {/* Thumbnail Filmstrip */}
                      <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
                        {state.deck.slides.map((slide, idx) => {
                          const isCurrent = idx === activeSlideIdx;
                          return (
                            <button
                              key={`${state.deck.id}-slide-${slide.index}`}
                              type="button"
                              onClick={() => setActiveSlideIdx(idx)}
                              aria-label={`Select preview slide ${idx + 1}`}
                              aria-current={isCurrent ? "true" : undefined}
                              className={`overflow-hidden rounded-md transition-all ${
                                isCurrent
                                  ? "ring-2 ring-accent ring-offset-1"
                                  : "opacity-75 ring-1 ring-ink/10 hover:opacity-100"
                              }`}
                            >
                              <SlideFrame16x9
                                slide={slide}
                                visualStyle={state.deck.visualStyle}
                                palettePreset={state.deck.palettePreset}
                                size="thumb"
                                decorative
                              />
                            </button>
                          );
                        })}
                      </div>

                      {state.deck.mode === "simulation" &&
                      state.deck.simulationNotice ? (
                        <p className="rounded-xl bg-surface-subtle/75 px-3.5 py-2.5 text-[12px] leading-[1.55] text-ink-secondary">
                          <strong className="font-semibold text-ink">
                            Simulation notice:
                          </strong>{" "}
                          {state.deck.simulationNotice}
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[13px] text-ink-secondary">
                          Valid Stage 1 contract accepted by{" "}
                          <code className="font-mono text-[12px] text-ink">
                            npx tsx scripts/templates.ts validate
                          </code>
                          .
                        </p>
                        <CopyButton
                          text={JSON.stringify(state.deck.planPreview, null, 2)}
                          label="Copy plan.json"
                          ariaLabel="Copy generated plan.json"
                        />
                      </div>
                      <pre className="max-h-[340px] overflow-auto rounded-xl bg-[#141519] p-4 font-mono text-[11.5px] leading-[1.6] text-[#E4E4E7]">
                        {JSON.stringify(state.deck.planPreview, null, 2)}
                      </pre>
                    </div>
                  )}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
