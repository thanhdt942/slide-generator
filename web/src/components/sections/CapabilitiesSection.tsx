"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Check,
  FileText,
  LayoutGrid,
  Palette,
  Sparkles,
  Type,
} from "lucide-react";
import {
  BRAND_PREVIEW_SLIDE,
  BRAND_THEME_OPTIONS,
  CAPABILITIES_HEADER,
  CAPABILITY_CHAPTERS,
  DATA_VIZ_SCENARIOS,
  LAYOUT_SWITCHER_VARIANTS,
  RESEARCH_SYNTHESIS_DEMO,
} from "@/content/capabilities";
import { RevealSection } from "@/components/ui/MotionPrimitives";
import { SlideFrame16x9 } from "@/components/ui/SlideFrame16x9";

function ResearchMockup() {
  return (
    <div className="rounded-[24px] border border-ink/[0.08] bg-white p-4 shadow-studio sm:p-6">
      <div className="flex items-center justify-between border-b border-ink/[0.07] pb-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-accent" aria-hidden="true" />
          <span className="text-[13px] font-semibold text-ink">
            {RESEARCH_SYNTHESIS_DEMO.sourceLabel}
          </span>
        </div>
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200/80">
          {RESEARCH_SYNTHESIS_DEMO.wordBudget}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12">
        {/* Raw Notes */}
        <div className="space-y-2.5 rounded-2xl border border-ink/[0.07] bg-surface-subtle/60 p-4 sm:col-span-5">
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
            Raw Input Notes
          </p>
          <ul className="space-y-2.5">
            {RESEARCH_SYNTHESIS_DEMO.rawNotes.map((note) => (
              <li
                key={note}
                className="rounded-xl bg-white p-2.5 text-[12px] leading-[1.5] text-ink-secondary ring-1 ring-ink/[0.06]"
              >
                {note}
              </li>
            ))}
          </ul>
        </div>

        {/* Synthesized Slide Copy */}
        <div className="flex flex-col justify-between rounded-2xl border border-accent/20 bg-white p-4 shadow-[0_8px_24px_-12px_rgba(79,70,229,0.16)] sm:col-span-7">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-accent">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>Slide-Ready Synthesis</span>
              </span>
              <ArrowRight
                className="h-3.5 w-3.5 text-ink-muted"
                aria-hidden="true"
              />
            </div>

            <h4 className="mt-2 font-display text-[16px] leading-[1.25] font-bold tracking-[-0.02em] text-ink">
              {RESEARCH_SYNTHESIS_DEMO.extractedTitle}
            </h4>

            <div className="mt-3.5 space-y-2">
              {RESEARCH_SYNTHESIS_DEMO.extractedPoints.map((pt) => (
                <div
                  key={pt.tag}
                  className="rounded-xl border border-ink/[0.07] bg-surface-subtle/45 px-3 py-2"
                >
                  <span className="font-mono text-[10.5px] font-semibold text-accent">
                    {pt.tag}
                  </span>
                  <p className="mt-0.5 text-[12.5px] leading-[1.45] text-ink-secondary">
                    {pt.copy}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-accent-soft/65 px-3 py-2 text-[12px] font-medium text-accent-hover">
            Takeaway: {RESEARCH_SYNTHESIS_DEMO.takeaway}
          </div>
        </div>
      </div>
    </div>
  );
}

function IntelligentDesignMockup() {
  const [activeVariantIndex, setActiveVariantIndex] = useState(0);
  const currentVariant =
    LAYOUT_SWITCHER_VARIANTS[activeVariantIndex] ?? LAYOUT_SWITCHER_VARIANTS[0];

  return (
    <div className="rounded-[24px] border border-ink/[0.08] bg-white p-4 shadow-studio sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
          <LayoutGrid className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>Same content · 4 layouts</span>
        </div>

        <div
          role="tablist"
          aria-label="Slide layout variations"
          className="flex flex-wrap gap-1.5"
        >
          {LAYOUT_SWITCHER_VARIANTS.map((variant, idx) => {
            const active = idx === activeVariantIndex;
            return (
              <button
                key={variant.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveVariantIndex(idx)}
                className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                  active
                    ? "bg-ink text-white"
                    : "bg-surface-subtle text-ink-secondary hover:bg-surface-muted hover:text-ink"
                }`}
              >
                {variant.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl shadow-[0_12px_28px_-12px_rgba(20,21,25,0.16),0_0_0_1px_rgba(20,21,25,0.08)]">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentVariant.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
          >
            <SlideFrame16x9
              slide={currentVariant.slide}
              visualStyle="clean-minimal"
              palettePreset="strategic-indigo"
              size="stage"
            />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-subtle/70 px-3.5 py-2.5 text-[12.5px] text-ink-secondary">
        <span>{currentVariant.rationale}</span>
        <span className="font-mono text-[11px] font-semibold text-accent">
          {currentVariant.id}
        </span>
      </div>
    </div>
  );
}

function DataVisualizationMockup() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const activeScenario =
    DATA_VIZ_SCENARIOS[scenarioIdx] ?? DATA_VIZ_SCENARIOS[0];

  return (
    <div className="rounded-[24px] border border-ink/[0.08] bg-white p-4 shadow-studio sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
        <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
          <BarChart3 className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>Native charts & structured tables</span>
        </div>

        <div
          role="tablist"
          aria-label="Data visualization views"
          className="inline-flex rounded-full bg-surface-subtle p-1"
        >
          {DATA_VIZ_SCENARIOS.map((scenario, idx) => {
            const active = idx === scenarioIdx;
            return (
              <button
                key={scenario.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setScenarioIdx(idx)}
                className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                  active
                    ? "bg-white text-ink shadow-[0_1px_2px_rgba(20,21,25,0.08)]"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                {scenario.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl shadow-[0_12px_28px_-12px_rgba(20,21,25,0.16),0_0_0_1px_rgba(20,21,25,0.08)]">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeScenario.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
          >
            <SlideFrame16x9
              slide={activeScenario.slide}
              visualStyle="mission-brief"
              palettePreset="midnight-signal"
              totalSlides={10}
              size="stage"
            />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-muted">
        <span>Sample figures illustrate layout structure — compiled as editable vectors & cells.</span>
        <span className="font-mono text-[11px] font-semibold text-ink">
          Native PPTX / Slides
        </span>
      </div>
    </div>
  );
}

function BrandConsistencyMockup() {
  const [selectedThemeId, setSelectedThemeId] = useState<string>(
    BRAND_THEME_OPTIONS[0].id
  );
  const [fontStyle, setFontStyle] = useState<"sans" | "editorial">("sans");

  const activeTheme =
    BRAND_THEME_OPTIONS.find((item) => item.id === selectedThemeId) ??
    BRAND_THEME_OPTIONS[0];

  return (
    <div className="rounded-[24px] border border-ink/[0.08] bg-white p-4 shadow-studio sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
          <Palette className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>Live brand system preview</span>
        </div>

        <div className="inline-flex items-center gap-1 rounded-full bg-surface-subtle p-1">
          <button
            type="button"
            onClick={() => setFontStyle("sans")}
            aria-pressed={fontStyle === "sans"}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
              fontStyle === "sans"
                ? "bg-white text-ink shadow-[0_1px_2px_rgba(20,21,25,0.08)]"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            <Type className="h-3 w-3" aria-hidden="true" />
            <span>Geometric Sans</span>
          </button>
          <button
            type="button"
            onClick={() => setFontStyle("editorial")}
            aria-pressed={fontStyle === "editorial"}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
              fontStyle === "editorial"
                ? "bg-white text-ink shadow-[0_1px_2px_rgba(20,21,25,0.08)]"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            <span>Editorial Serif</span>
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl shadow-[0_12px_28px_-12px_rgba(20,21,25,0.16),0_0_0_1px_rgba(20,21,25,0.08)]">
        <SlideFrame16x9
          slide={BRAND_PREVIEW_SLIDE}
          visualStyle={activeTheme.template}
          palettePreset={activeTheme.palettePreset}
          fontFamily={fontStyle}
          totalSlides={8}
          size="stage"
        />
      </div>

      {/* Clickable Brand Theme Swatches */}
      <div
        role="radiogroup"
        aria-label="Select brand identity theme"
        className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3"
      >
        {BRAND_THEME_OPTIONS.map((theme) => {
          const active = theme.id === selectedThemeId;
          return (
            <button
              key={theme.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setSelectedThemeId(theme.id)}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-all ${
                active
                  ? "border-accent bg-accent-soft/55"
                  : "border-ink/[0.08] bg-surface-subtle/40 hover:border-ink/20 hover:bg-white"
              }`}
            >
              <div className="min-w-0">
                <p className="truncate text-[12px] font-semibold text-ink">
                  {theme.name}
                </p>
                <p className="truncate font-mono text-[10px] text-ink-muted">
                  {theme.template}
                </p>
              </div>
              <div className="flex shrink-0 items-center -space-x-1">
                {theme.swatches.map((hex) => (
                  <span
                    key={`${theme.id}-${hex}`}
                    className="h-3.5 w-3.5 rounded-full ring-1 ring-black/15"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CapabilitiesSection() {
  const visualMap = {
    research: <ResearchMockup />,
    design: <IntelligentDesignMockup />,
    data: <DataVisualizationMockup />,
    brand: <BrandConsistencyMockup />,
  } as const;

  return (
    <section
      id="capabilities"
      className="scroll-mt-20 border-t border-ink/[0.07] bg-canvas py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1176px] px-5 sm:px-6 lg:px-8">
        <RevealSection className="mx-auto max-w-[660px] text-center">
          <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.12em] text-accent">
            {CAPABILITIES_HEADER.eyebrow}
          </p>
          <h2 className="mt-3 font-display text-[2rem] leading-[1.08] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.75rem]">
            {CAPABILITIES_HEADER.headline}
          </h2>
          <p className="mt-4 text-[16px] leading-[1.6] text-ink-secondary sm:text-[17px]">
            {CAPABILITIES_HEADER.subheadline}
          </p>
        </RevealSection>

        <div className="mt-16 space-y-20 sm:mt-24 sm:space-y-28">
          {CAPABILITY_CHAPTERS.map((chapter, index) => {
            const reverseDesktop = index % 2 === 1;
            return (
              <RevealSection key={chapter.id}>
                <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
                  {/* Text Column */}
                  <div
                    className={`lg:col-span-5 ${
                      reverseDesktop ? "lg:order-2" : "lg:order-1"
                    }`}
                  >
                    <p className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.1em] text-accent">
                      {chapter.eyebrow}
                    </p>
                    <h3 className="mt-3 font-display text-[1.7rem] leading-[1.12] font-bold tracking-[-0.028em] text-ink sm:text-[2.1rem]">
                      {chapter.headline}
                    </h3>
                    <p className="mt-4 text-[15.5px] leading-[1.65] text-ink-secondary">
                      {chapter.description}
                    </p>

                    <ul className="mt-6 space-y-3 border-t border-ink/[0.08] pt-5">
                      {chapter.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-[14px] leading-[1.5] text-ink"
                        >
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                            <Check className="h-3 w-3" aria-hidden="true" />
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Interactive Product Visual Column */}
                  <div
                    className={`lg:col-span-7 ${
                      reverseDesktop ? "lg:order-1" : "lg:order-2"
                    }`}
                  >
                    {visualMap[chapter.id]}
                  </div>
                </div>
              </RevealSection>
            );
          })}
        </div>
      </div>
    </section>
  );
}
