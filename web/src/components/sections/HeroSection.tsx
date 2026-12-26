"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Palette,
  Sparkles,
} from "lucide-react";
import { HERO_CONTENT, HERO_QUICK_PROMPTS } from "@/content/site";
import {
  DEFAULT_PALETTE_FOR_STYLE,
  type PalettePresetId,
  type PresentationType,
  type VisualStyleId,
} from "@/lib/generation/types";
import { SlideFrame16x9 } from "@/components/ui/SlideFrame16x9";

interface HeroSectionProps {
  readonly onSubmitPrompt: (payload: {
    readonly prompt: string;
    readonly presentationType?: PresentationType;
    readonly visualStyle?: VisualStyleId;
  }) => void;
}

const STUDIO_STYLE_OPTIONS: readonly {
  readonly id: VisualStyleId;
  readonly label: string;
}[] = [
  { id: "clean-minimal", label: "Clean Minimal" },
  { id: "neo-tactile", label: "Neo-Tactile" },
  { id: "mission-brief", label: "Mission Brief" },
  { id: "field-notes", label: "Field Notes" },
  { id: "pastel-pop", label: "Pastel Pop" },
];

const STUDIO_PALETTE_OPTIONS: readonly {
  readonly id: PalettePresetId;
  readonly label: string;
  readonly swatch: string;
}[] = [
  { id: "strategic-indigo", label: "Strategic Indigo", swatch: "#4F46E5" },
  { id: "midnight-signal", label: "Midnight Signal", swatch: "#E84B1C" },
  { id: "indigo-orange", label: "Indigo Orange", swatch: "#EE7621" },
  { id: "acid-lime", label: "Acid Lime", swatch: "#1A1E19" },
  { id: "pastel-confetti", label: "Pastel Studio", swatch: "#266DA8" },
];

const PIPELINE_STEPS = [
  "Brief & audience parsed",
  "Narrative arc sequenced",
  "16:9 layouts composed",
  "Visual overflow QA passed",
] as const;

export function HeroSection({ onSubmitPrompt }: HeroSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [prompt, setPrompt] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  const [activePresetId, setActivePresetId] = useState<string>(
    HERO_QUICK_PROMPTS[0].id
  );
  const activePreset =
    HERO_QUICK_PROMPTS.find((item) => item.id === activePresetId) ??
    HERO_QUICK_PROMPTS[0];

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [studioStyle, setStudioStyle] = useState<VisualStyleId>(
    HERO_QUICK_PROMPTS[0].visualStyle
  );
  const [studioPalette, setStudioPalette] = useState<PalettePresetId>(
    HERO_QUICK_PROMPTS[0].palettePreset
  );
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Subtle cycling placeholder when input is empty, unfocused, and motion is allowed
  useEffect(() => {
    if (prefersReducedMotion || isFocused || prompt.trim().length > 0) {
      return;
    }
    const id = window.setInterval(() => {
      setPlaceholderIndex(
        (prev) => (prev + 1) % HERO_CONTENT.cyclingPlaceholders.length
      );
    }, 3600);
    return () => window.clearInterval(id);
  }, [prefersReducedMotion, isFocused, prompt]);

  const currentSlide =
    activePreset.slides[activeSlideIndex] ?? activePreset.slides[0];

  const handleQuickPromptClick = (presetId: string) => {
    const preset = HERO_QUICK_PROMPTS.find((item) => item.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setPrompt(preset.prompt);
    setActiveSlideIndex(0);
    setStudioStyle(preset.visualStyle);
    setStudioPalette(preset.palettePreset);
  };

  const submitCurrentPrompt = () => {
    const trimmed = prompt.trim();
    const resolvedPrompt = trimmed.length > 0 ? trimmed : activePreset.prompt;
    onSubmitPrompt({
      prompt: resolvedPrompt,
      presentationType:
        trimmed.length > 0 ? undefined : activePreset.presentationType,
      visualStyle: studioStyle,
    });
  };

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitCurrentPrompt();
  };

  const handleThumbKeyDown = (event: React.KeyboardEvent, idx: number) => {
    const count = activePreset.slides.length;
    let nextIdx: number | null = null;
    if (event.key === "ArrowRight") {
      nextIdx = (idx + 1) % count;
    } else if (event.key === "ArrowLeft") {
      nextIdx = (idx - 1 + count) % count;
    } else if (event.key === "Home") {
      nextIdx = 0;
    } else if (event.key === "End") {
      nextIdx = count - 1;
    }
    if (nextIdx !== null) {
      event.preventDefault();
      setActiveSlideIndex(nextIdx);
      thumbRefs.current[nextIdx]?.focus();
    }
  };

  const handleStyleChange = (styleId: VisualStyleId) => {
    setStudioStyle(styleId);
    setStudioPalette(DEFAULT_PALETTE_FOR_STYLE[styleId]);
  };

  return (
    <section
      id="top"
      className="relative overflow-x-clip pt-12 pb-20 sm:pt-18 sm:pb-28"
    >
      {/* Subtle architectural radial top light — restrained, single-accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[440px] bg-[radial-gradient(ellipse_65%_55%_at_50%_0%,rgba(79,70,229,0.08),transparent_72%)]"
      />

      <div className="mx-auto max-w-[1176px] px-5 sm:px-6 lg:px-8">
        {/* Centered Editorial Headline + Composer */}
        <div className="mx-auto max-w-[780px] text-center">
          <h1 className="font-display text-[2.45rem] leading-[1.04] font-extrabold tracking-[-0.038em] text-ink sm:text-[3.65rem] lg:text-[4.35rem]">
            Turn your ideas into{" "}
            <span className="text-accent">stunning slides.</span>
          </h1>

          <p className="mx-auto mt-5 max-w-[560px] text-[16px] leading-[1.6] text-ink-secondary sm:text-[18px]">
            {HERO_CONTENT.subheadline}
          </p>

          {/* Interactive Prompt Composer */}
          <form
            onSubmit={handleFormSubmit}
            className="mx-auto mt-8 max-w-[680px] text-left sm:mt-10"
          >
            <div
              className={`rounded-2xl bg-white p-3 transition-shadow sm:p-3.5 ${
                isFocused
                  ? "shadow-composer ring-2 ring-accent/25"
                  : "shadow-composer"
              }`}
            >
              <label htmlFor="hero-prompt-input" className="sr-only">
                Describe the presentation you want to create
              </label>
              <textarea
                id="hero-prompt-input"
                rows={2}
                value={prompt}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    e.preventDefault();
                    submitCurrentPrompt();
                  }
                }}
                placeholder={
                  HERO_CONTENT.cyclingPlaceholders[placeholderIndex] ??
                  HERO_CONTENT.primaryPlaceholder
                }
                className="w-full resize-none bg-transparent px-2.5 pt-1.5 pb-2 text-[15px] leading-[1.55] text-ink placeholder:text-ink-muted/85 focus:outline-none sm:text-[16px]"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/[0.06] px-2 pt-2.5">
                <div className="flex items-center gap-2 text-[12px] font-medium text-ink-muted">
                  <Sparkles
                    className="h-3.5 w-3.5 text-accent"
                    aria-hidden="true"
                  />
                  <span>Structured story · 16:9 visual QA · Editable export</span>
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-accent px-4.5 py-2.5 text-[14px] font-semibold text-white shadow-[0_1px_2px_rgba(79,70,229,0.28)] transition-all hover:bg-accent-hover active:scale-[0.99]"
                >
                  <span>{HERO_CONTENT.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </form>

          {/* Animated Quick Prompt Suggestions */}
          <div
            role="group"
            aria-label="Quick presentation prompt suggestions"
            className="mt-4 flex flex-wrap items-center justify-center gap-2"
          >
            {HERO_QUICK_PROMPTS.map((suggestion, index) => {
              const selected = suggestion.id === activePresetId;
              return (
                <motion.button
                  key={suggestion.id}
                  type="button"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.35,
                    delay: 0.06 * index,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onClick={() => handleQuickPromptClick(suggestion.id)}
                  aria-pressed={selected}
                  className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-all ${
                    selected
                      ? "border-accent/40 bg-accent-soft text-accent-hover shadow-[0_1px_2px_rgba(79,70,229,0.12)]"
                      : "border-ink/[0.09] bg-white text-ink-secondary hover:border-ink/20 hover:text-ink"
                  }`}
                >
                  {suggestion.label}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Realistic Interactive Product Preview Window */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="mt-12 sm:mt-16"
        >
          <div className="overflow-hidden rounded-[24px] bg-white shadow-studio">
            {/* Application Chrome Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/[0.08] bg-surface-subtle/70 px-4 py-3 sm:px-5">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-ink/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-ink/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-ink/15" />
                </div>
                <span className="h-4 w-px bg-ink/10" aria-hidden="true" />
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold text-ink">
                    {activePreset.deckTitle}
                  </span>
                  <span className="hidden rounded-md bg-white px-2 py-0.5 font-mono text-[11px] text-ink-muted ring-1 ring-ink/[0.08] sm:inline-block">
                    1280×720
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-medium text-emerald-700 ring-1 ring-emerald-200/80">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Visual QA · 0 overflows</span>
                </span>
                <span className="hidden rounded-full bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-ink-secondary ring-1 ring-ink/[0.09] md:inline-block">
                  .pptx · Google Slides
                </span>
              </div>
            </div>

            {/* 3-Pane Application Workspace */}
            <div className="grid grid-cols-1 divide-y divide-ink/[0.07] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
              {/* Left Pane: AI Generation & Progress Panel */}
              <div className="flex flex-col justify-between gap-5 bg-surface-subtle/35 p-4 sm:p-5 lg:col-span-3">
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                      AI Workflow
                    </span>
                    <span className="rounded-full bg-accent-soft px-2 py-0.5 font-mono text-[10.5px] font-semibold text-accent">
                      Sample workspace
                    </span>
                  </div>

                  <div className="rounded-xl border border-ink/[0.07] bg-white p-3 text-[12.5px] leading-[1.5] text-ink-secondary">
                    <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                      Brief
                    </p>
                    <p className="line-clamp-3 text-ink">{activePreset.prompt}</p>
                  </div>

                  <div className="rounded-xl border border-accent/15 bg-accent-soft/45 p-3 text-[12.5px] leading-[1.5] text-ink-secondary">
                    <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-accent">
                      SlideFlow Outline Note
                    </p>
                    <p>{activePreset.agentSummary}</p>
                  </div>
                </div>

                {/* Progress Indicators */}
                <div className="space-y-2 border-t border-ink/[0.07] pt-4">
                  <div className="flex items-center justify-between text-[11.5px] font-medium text-ink-muted">
                    <span>Pipeline checks</span>
                    <span className="font-mono text-ink">4 / 4</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink/[0.07]">
                    <div className="h-full w-full rounded-full bg-accent" />
                  </div>
                  <ul className="space-y-1.5 pt-1">
                    {PIPELINE_STEPS.map((step) => (
                      <li
                        key={step}
                        className="flex items-center gap-2 text-[12px] text-ink-secondary"
                      >
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                          aria-hidden="true"
                        />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Center Pane: Main Slide Canvas + Thumbnails */}
              <div className="flex flex-col justify-between gap-4 bg-[#F5F4F1] p-4 sm:p-6 lg:col-span-6">
                <div className="flex items-center justify-between text-[12px] text-ink-muted">
                  <span className="font-mono">
                    Slide {String(activeSlideIndex + 1).padStart(2, "0")} /{" "}
                    {String(activePreset.slides.length).padStart(2, "0")} ·{" "}
                    {currentSlide.layoutType}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlideIndex((prev) =>
                          prev === 0 ? activePreset.slides.length - 1 : prev - 1
                        )
                      }
                      aria-label="Previous preview slide"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink/[0.09] bg-white text-ink-secondary transition-colors hover:border-ink/20 hover:text-ink"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlideIndex(
                          (prev) => (prev + 1) % activePreset.slides.length
                        )
                      }
                      aria-label="Next preview slide"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink/[0.09] bg-white text-ink-secondary transition-colors hover:border-ink/20 hover:text-ink"
                    >
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Main 16:9 Canvas */}
                <div className="overflow-hidden rounded-xl shadow-[0_12px_32px_-12px_rgba(20,21,25,0.18),0_0_0_1px_rgba(20,21,25,0.08)]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${activePreset.id}-${activeSlideIndex}-${studioStyle}-${studioPalette}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22 }}
                    >
                      <SlideFrame16x9
                        slide={currentSlide}
                        visualStyle={studioStyle}
                        palettePreset={studioPalette}
                        totalSlides={activePreset.slides.length}
                        size="stage"
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Slide Thumbnail Strip */}
                <div
                  role="tablist"
                  aria-label="Preview deck slides"
                  className="grid grid-cols-4 gap-2 sm:gap-2.5"
                >
                  {activePreset.slides.map((slide, idx) => {
                    const isActive = idx === activeSlideIndex;
                    return (
                      <button
                        key={`${activePreset.id}-thumb-${slide.index}`}
                        ref={(el) => {
                          thumbRefs.current[idx] = el;
                        }}
                        type="button"
                        role="tab"
                        tabIndex={isActive ? 0 : -1}
                        aria-selected={isActive}
                        aria-label={`View slide ${idx + 1}: ${slide.title}`}
                        onClick={() => setActiveSlideIndex(idx)}
                        onKeyDown={(e) => handleThumbKeyDown(e, idx)}
                        className={`group overflow-hidden rounded-lg transition-all ${
                          isActive
                            ? "ring-2 ring-accent ring-offset-2 ring-offset-[#F5F4F1]"
                            : "opacity-80 ring-1 ring-ink/10 hover:opacity-100"
                        }`}
                      >
                        <SlideFrame16x9
                          slide={slide}
                          visualStyle={studioStyle}
                          palettePreset={studioPalette}
                          size="thumb"
                          decorative
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Pane: Interactive Design Controls */}
              <div className="flex flex-col justify-between gap-5 bg-white p-4 sm:p-5 lg:col-span-3">
                <div className="space-y-5">
                  <div>
                    <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                      <Layers className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      <span>Structural Style</span>
                    </div>
                    <div
                      role="group"
                      aria-label="Structural Style"
                      className="grid grid-cols-2 gap-1.5 lg:grid-cols-1"
                    >
                      {STUDIO_STYLE_OPTIONS.map((option) => {
                        const active = option.id === studioStyle;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => handleStyleChange(option.id)}
                            className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-[12.5px] font-medium transition-colors ${
                              active
                                ? "border-accent/40 bg-accent-soft text-accent-hover"
                                : "border-ink/[0.08] bg-white text-ink-secondary hover:border-ink/20 hover:text-ink"
                            }`}
                          >
                            <span>{option.label}</span>
                            {active ? (
                              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                      <Palette className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      <span>Color Palette</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {STUDIO_PALETTE_OPTIONS.map((palette) => {
                        const active = palette.id === studioPalette;
                        return (
                          <button
                            key={palette.id}
                            type="button"
                            onClick={() => setStudioPalette(palette.id)}
                            title={palette.label}
                            aria-label={`Apply ${palette.label} palette`}
                            aria-pressed={active}
                            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-all ${
                              active
                                ? "border-ink bg-ink text-white"
                                : "border-ink/[0.1] bg-surface-subtle/70 text-ink-secondary hover:border-ink/25"
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full ring-1 ring-black/10"
                              style={{ backgroundColor: palette.swatch }}
                            />
                            <span className="hidden xl:inline">
                              {palette.label.split(" ")[0]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-ink/[0.07] bg-surface-subtle/60 p-3 text-[11.5px] leading-[1.5] text-ink-secondary">
                  <p className="font-semibold text-ink">Decoupled design tokens</p>
                  <p className="mt-0.5">
                    Swap layout grammar or palette independently — contrast ink updates automatically.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
