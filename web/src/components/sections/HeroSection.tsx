"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Terminal,
} from "lucide-react";
import { HERO_CONTENT, HERO_SKILL_PRESETS, SITE_BRAND } from "@/content/site";
import type { PresentationType, VisualStyleId } from "@/lib/generation/types";
import { CopyButton } from "@/components/ui/CopyButton";

interface HeroSectionProps {
  readonly onSubmitPrompt: (payload: {
    readonly prompt: string;
    readonly presentationType?: PresentationType;
    readonly visualStyle?: VisualStyleId;
  }) => void;
}

const PIPELINE_STAGES = [
  "Stage 1 · plan.json validated",
  "Stage 3 · 1280×720 deck.html",
  "Stage 4 · Playwright 2× QA (0 overflow)",
  "Stage 6 · Native .pptx & Slides",
] as const;

export function HeroSection({ onSubmitPrompt }: HeroSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [prompt, setPrompt] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  const [activePresetId, setActivePresetId] = useState<string>(
    HERO_SKILL_PRESETS[0].id
  );
  const activePreset =
    HERO_SKILL_PRESETS.find((item) => item.id === activePresetId) ??
    HERO_SKILL_PRESETS[0];

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);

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

  const handlePresetSelect = (presetId: string, fillPrompt = true) => {
    const preset = HERO_SKILL_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    if (fillPrompt) {
      setPrompt(preset.prompt);
    }
    setActiveSlideIndex(0);
  };

  const submitCurrentPrompt = () => {
    const trimmed = prompt.trim();
    const resolvedPrompt = trimmed.length > 0 ? trimmed : activePreset.prompt;
    onSubmitPrompt({
      prompt: resolvedPrompt,
      presentationType:
        trimmed.length > 0 ? undefined : activePreset.presentationType,
      visualStyle: activePreset.templateId,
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

  return (
    <section
      id="top"
      className="relative overflow-x-clip pt-12 pb-20 sm:pt-16 sm:pb-28"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[460px] bg-[radial-gradient(ellipse_65%_55%_at_50%_0%,rgba(79,70,229,0.08),transparent_72%)]"
      />

      <div className="mx-auto max-w-[1176px] px-5 sm:px-6 lg:px-8">
        {/* Centered Editorial Headline + Agent Prompt Composer */}
        <div className="mx-auto max-w-[820px] text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-white px-3.5 py-1.5 font-mono text-[11.5px] font-semibold text-ink-secondary shadow-[0_1px_2px_rgba(20,21,25,0.04)]">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            <span>{HERO_CONTENT.eyebrow}</span>
          </div>

          <h1 className="mt-5 font-display text-[2.45rem] leading-[1.03] font-extrabold tracking-[-0.038em] text-ink sm:text-[3.7rem] lg:text-[4.45rem]">
            {HERO_CONTENT.headlineLead}
            <br />
            <span className="text-accent">{HERO_CONTENT.headlineAccent}</span>
          </h1>

          <p className="mx-auto mt-5 max-w-[600px] text-[16px] leading-[1.6] text-ink-secondary sm:text-[18px]">
            {HERO_CONTENT.subheadline}
          </p>

          {/* Interactive Agent Skill Prompt Composer */}
          <form
            onSubmit={handleFormSubmit}
            className="mx-auto mt-8 max-w-[700px] text-left sm:mt-9"
          >
            <div
              className={`rounded-2xl bg-white p-3 transition-shadow sm:p-3.5 ${
                isFocused
                  ? "shadow-composer ring-2 ring-accent/60"
                  : "shadow-composer"
              }`}
            >
              <label htmlFor="hero-prompt-input" className="sr-only">
                Try a prompt for the slide-generator Agent Skill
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
                <div className="flex items-center gap-2 font-mono text-[11.5px] font-medium text-ink-muted">
                  <Terminal
                    className="h-3.5 w-3.5 text-accent"
                    aria-hidden="true"
                  />
                  <span>SKILL.md · 1280×720 · Offline .pptx &amp; Slides</span>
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

          {/* Quick Real Template Presets */}
          <div
            role="group"
            aria-label="Inspect real slide-generator template outputs"
            className="mt-4 flex flex-wrap items-center justify-center gap-2"
          >
            {HERO_SKILL_PRESETS.map((preset, index) => {
              const selected = preset.id === activePresetId;
              return (
                <motion.button
                  key={preset.id}
                  type="button"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.35,
                    delay: 0.05 * index,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onClick={() => handlePresetSelect(preset.id, true)}
                  aria-pressed={selected}
                  className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-all ${
                    selected
                      ? "border-accent/40 bg-accent-soft text-accent-hover shadow-[0_1px_2px_rgba(79,70,229,0.12)]"
                      : "border-ink/[0.09] bg-white text-ink-secondary hover:border-ink/20 hover:text-ink"
                  }`}
                >
                  {preset.label}
                </motion.button>
              );
            })}
          </div>

          {/* 1-Line Copyable Quick Install Bar */}
          <div className="mx-auto mt-5 flex max-w-[700px] items-center justify-between gap-3 rounded-xl border border-ink/[0.08] bg-white/90 px-3.5 py-2 text-left shadow-[0_1px_2px_rgba(20,21,25,0.04)]">
            <div className="flex min-w-0 items-center gap-2 overflow-x-auto">
              <span className="shrink-0 font-mono text-[12px] font-semibold text-accent">
                $
              </span>
              <code className="whitespace-nowrap font-mono text-[12px] text-ink-secondary">
                {SITE_BRAND.quickInstallCommand}
              </code>
            </div>
            <CopyButton
              text={SITE_BRAND.quickInstallCommand}
              label="Copy"
              ariaLabel="Copy quick install command"
            />
          </div>
        </div>

        {/* Real Agent Skill Output Studio Preview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="mt-12 sm:mt-14"
        >
          <div className="overflow-hidden rounded-[24px] bg-white shadow-studio">
            {/* Studio Window Top Bar */}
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
                    template: {activePreset.templateId}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-medium text-emerald-700 ring-1 ring-emerald-200/80">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Real Playwright 2× QA Output</span>
                </span>
                <span className="hidden rounded-full bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-ink-secondary ring-1 ring-ink/[0.09] md:inline-block">
                  {activePreset.slideTotal} slides · .pptx
                </span>
              </div>
            </div>

            {/* 3-Pane Skill Execution Studio */}
            <div className="grid grid-cols-1 divide-y divide-ink/[0.07] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
              {/* Left Pane: Agent Skill Run Trace */}
              <div className="flex flex-col justify-between gap-5 bg-surface-subtle/35 p-4 sm:p-5 lg:col-span-3">
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                      Agent Execution
                    </span>
                    <span className="rounded-full bg-accent-soft px-2 py-0.5 font-mono text-[10.5px] font-semibold text-accent">
                      SKILL.md
                    </span>
                  </div>

                  <div className="rounded-xl border border-ink/[0.07] bg-white p-3 text-[12.5px] leading-[1.5] text-ink-secondary">
                    <p className="mb-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                      Agent Prompt
                    </p>
                    <p className="line-clamp-3 text-ink">{activePreset.prompt}</p>
                  </div>

                  <div className="rounded-xl border border-accent/15 bg-accent-soft/45 p-3 text-[12.5px] leading-[1.5] text-ink-secondary">
                    <p className="mb-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-accent">
                      Pipeline Summary
                    </p>
                    <p>{activePreset.agentSummary}</p>
                  </div>
                </div>

                {/* Stage Status */}
                <div className="space-y-2 border-t border-ink/[0.07] pt-4">
                  <div className="flex items-center justify-between text-[11.5px] font-medium text-ink-muted">
                    <span>Verification gates</span>
                    <span className="font-mono text-ink">6 / 6 stages</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink/[0.07]">
                    <div className="h-full w-full rounded-full bg-accent" />
                  </div>
                  <ul className="space-y-1.5 pt-1">
                    {PIPELINE_STAGES.map((step) => (
                      <li
                        key={step}
                        className="flex items-center gap-2 text-[11.5px] text-ink-secondary"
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

              {/* Center Pane: Real 2x Retina Rendered PNG Slide + Filmstrip */}
              <div className="flex flex-col justify-between gap-4 bg-[#F5F4F1] p-4 sm:p-6 lg:col-span-6">
                <div className="flex items-center justify-between gap-2 text-[12px] text-ink-muted">
                  <span className="min-w-0 truncate font-mono">
                    {currentSlide.caption} · {currentSlide.layoutTag}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlideIndex((prev) =>
                          prev === 0 ? activePreset.slides.length - 1 : prev - 1
                        )
                      }
                      aria-label="Previous real slide preview"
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
                      aria-label="Next real slide preview"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink/[0.09] bg-white text-ink-secondary transition-colors hover:border-ink/20 hover:text-ink"
                    >
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Real 16:9 PNG Canvas */}
                <div
                  id="hero-slide-panel"
                  role="tabpanel"
                  aria-labelledby={`hero-slide-tab-${activeSlideIndex}`}
                  className="overflow-hidden rounded-xl bg-white shadow-[0_12px_32px_-12px_rgba(20,21,25,0.2),0_0_0_1px_rgba(20,21,25,0.08)]"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={`${activePreset.id}-${currentSlide.src}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="relative aspect-[16/9] w-full"
                    >
                      <Image
                        src={currentSlide.src}
                        alt={currentSlide.alt}
                        fill
                        priority={activePreset.id === HERO_SKILL_PRESETS[0].id && activeSlideIndex === 0}
                        sizes="(max-width: 1024px) 100vw, 560px"
                        className="object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Clickable Real PNG Thumbnail Strip */}
                <div
                  role="tablist"
                  aria-label="Real rendered slides in this template showcase"
                  className="grid grid-cols-4 gap-2 sm:gap-2.5"
                >
                  {activePreset.slides.map((slide, idx) => {
                    const isActive = idx === activeSlideIndex;
                    return (
                      <button
                        key={slide.src}
                        id={`hero-slide-tab-${idx}`}
                        ref={(el) => {
                          thumbRefs.current[idx] = el;
                        }}
                        type="button"
                        role="tab"
                        tabIndex={isActive ? 0 : -1}
                        aria-selected={isActive}
                        aria-controls="hero-slide-panel"
                        aria-label={`View slide ${idx + 1}: ${slide.caption}`}
                        onClick={() => setActiveSlideIndex(idx)}
                        onKeyDown={(e) => handleThumbKeyDown(e, idx)}
                        className={`relative aspect-[16/9] overflow-hidden rounded-lg transition-all ${
                          isActive
                            ? "ring-2 ring-accent ring-offset-2 ring-offset-[#F5F4F1]"
                            : "opacity-80 ring-1 ring-ink/10 hover:opacity-100"
                        }`}
                      >
                        <Image
                          src={slide.src}
                          alt=""
                          fill
                          aria-hidden="true"
                          sizes="(max-width: 1024px) 25vw, 140px"
                          className="object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Pane: Template Switcher & CLI Inspector */}
              <div className="flex flex-col justify-between gap-5 bg-white p-4 sm:p-5 lg:col-span-3">
                <div className="space-y-4">
                  <div>
                    <div className="mb-2.5 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                      <Layers className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      <span>Shipped Templates</span>
                    </div>
                    <div
                      role="group"
                      aria-label="Switch template showcase"
                      className="grid grid-cols-2 gap-1.5 lg:grid-cols-1"
                    >
                      {HERO_SKILL_PRESETS.map((preset) => {
                        const active = preset.id === activePresetId;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => handlePresetSelect(preset.id, false)}
                            className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-[12.5px] font-medium transition-colors ${
                              active
                                ? "border-accent/40 bg-accent-soft text-accent-hover"
                                : "border-ink/[0.08] bg-white text-ink-secondary hover:border-ink/20 hover:text-ink"
                            }`}
                          >
                            <span className="truncate font-mono text-[12px]">
                              {preset.templateId}
                            </span>
                            {active ? (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-xl border border-ink/[0.08] bg-[#141519] p-3 text-white">
                    <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#A1A6B3]">
                      CLI Token Emitter
                    </p>
                    <code className="mt-1.5 block overflow-x-auto whitespace-nowrap font-mono text-[11px] leading-[1.5] text-[#E4E4E7]">
                      {activePreset.cliPreview}
                    </code>
                  </div>
                </div>

                <div className="rounded-xl border border-ink/[0.07] bg-surface-subtle/60 p-3 text-[11.5px] leading-[1.5] text-ink-secondary">
                  <p className="font-mono text-[11px] font-semibold text-ink">
                    {activePreset.palettePreset}
                  </p>
                  <p className="mt-0.5">{activePreset.layoutCountLabel}</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
