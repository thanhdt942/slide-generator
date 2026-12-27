"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { HERO_CONTENT, HERO_TEMPLATE_OVERVIEW } from "@/content/site";

interface HeroSectionProps {
  readonly onInstallClick: () => void;
  readonly onBrowseTemplatesClick: () => void;
}

export function HeroSection({
  onInstallClick,
  onBrowseTemplatesClick,
}: HeroSectionProps) {
  const [activeTemplateIdx, setActiveTemplateIdx] = useState(0);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const templateTabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeTemplate =
    HERO_TEMPLATE_OVERVIEW[activeTemplateIdx] ?? HERO_TEMPLATE_OVERVIEW[0];
  const activeSlide =
    activeTemplate.previewSlides[activeSlideIdx] ??
    activeTemplate.previewSlides[0];

  const selectTemplate = (idx: number) => {
    setActiveTemplateIdx(idx);
    setActiveSlideIdx(0);
  };

  const handleTemplateKeyDown = (event: React.KeyboardEvent, idx: number) => {
    const count = HERO_TEMPLATE_OVERVIEW.length;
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
      selectTemplate(nextIdx);
      templateTabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <section
      id="top"
      className="relative overflow-x-clip pt-10 pb-18 sm:pt-14 sm:pb-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[440px] bg-[radial-gradient(ellipse_65%_55%_at_50%_0%,rgba(79,70,229,0.08),transparent_72%)]"
      />

      <div className="mx-auto max-w-[1176px] px-5 sm:px-6 lg:px-8">
        {/* Clean Editorial Headline + Primary CTAs */}
        <div className="mx-auto max-w-[780px] text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-white px-3.5 py-1.5 font-mono text-[11px] font-semibold text-ink-secondary shadow-[0_1px_2px_rgba(20,21,25,0.04)] sm:text-[11.5px]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
            <span>{HERO_CONTENT.eyebrow}</span>
          </div>

          <h1 className="mt-4 font-display text-[2.4rem] leading-[1.03] font-extrabold tracking-[-0.038em] text-ink sm:text-[3.6rem] lg:text-[4.35rem]">
            {HERO_CONTENT.headlineLead}
            <br />
            <span className="text-accent">{HERO_CONTENT.headlineAccent}</span>
          </h1>

          <p className="mx-auto mt-4 max-w-[600px] text-[15.5px] leading-[1.6] text-ink-secondary sm:text-[17.5px]">
            {HERO_CONTENT.subheadline}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onInstallClick}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-[15px] font-semibold text-white shadow-[0_6px_20px_-6px_rgba(79,70,229,0.45)] transition-all hover:bg-accent-hover active:scale-[0.99]"
            >
              <span>{HERO_CONTENT.primaryCtaLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onBrowseTemplatesClick}
              className="inline-flex items-center gap-1.5 rounded-full border border-ink/[0.12] bg-white px-6 py-3.5 text-[15px] font-semibold text-ink transition-colors hover:border-ink/25 hover:bg-surface-subtle"
            >
              <span>{HERO_CONTENT.secondaryCtaLabel}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Simple, Scannable 5-Template Visual Overview */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-10 max-w-[1080px] sm:mt-12"
        >
          <div className="overflow-hidden rounded-[24px] border border-ink/[0.08] bg-white p-4 shadow-studio sm:p-6">
            {/* Top 5-Template Overview Strip (immediately scannable above the fold) */}
            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                <span className="font-semibold text-ink">
                  5 built-in slide templates
                  <span className="ml-2 hidden font-normal text-ink-muted sm:inline">
                    — click any style to preview real slides
                  </span>
                </span>
                <button
                  type="button"
                  onClick={onBrowseTemplatesClick}
                  className="inline-flex items-center gap-1 font-medium text-accent transition-colors hover:text-accent-hover"
                >
                  <span>Full gallery</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div
                role="tablist"
                aria-label="Overview of the 5 built-in slide-generator templates"
                className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5"
              >
                {HERO_TEMPLATE_OVERVIEW.map((tpl, idx) => {
                  const isActive = idx === activeTemplateIdx;
                  return (
                    <button
                      key={tpl.id}
                      id={`hero-template-tab-${tpl.id}`}
                      ref={(el) => {
                        templateTabRefs.current[idx] = el;
                      }}
                      type="button"
                      role="tab"
                      tabIndex={isActive ? 0 : -1}
                      aria-selected={isActive}
                      aria-controls="hero-template-panel"
                      onClick={() => selectTemplate(idx)}
                      onKeyDown={(e) => handleTemplateKeyDown(e, idx)}
                      className={`group overflow-hidden rounded-xl border text-left transition-all ${
                        isActive
                          ? "border-accent bg-accent-soft/45 ring-2 ring-accent/25"
                          : "border-ink/[0.08] bg-canvas/70 hover:border-ink/20 hover:bg-white"
                      }`}
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-ink/[0.07] bg-white">
                        <Image
                          src={tpl.coverSrc}
                          alt=""
                          fill
                          aria-hidden="true"
                          priority
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 200px"
                          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="px-2.5 py-2">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: tpl.accentColor }}
                            />
                            <span className="truncate text-[11.5px] font-semibold text-ink lg:text-[12.5px]">
                              {tpl.name}
                            </span>
                          </span>
                          <span className="hidden shrink-0 font-mono text-[10px] text-ink-muted lg:inline">
                            {tpl.layoutCount}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                          {tpl.bestFor}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Balanced Spotlight Preview for Selected Template */}
            <div
              id="hero-template-panel"
              role="tabpanel"
              aria-labelledby={`hero-template-tab-${activeTemplate.id}`}
              className="mt-5 grid grid-cols-1 gap-5 border-t border-ink/[0.07] pt-5 lg:grid-cols-[1.65fr_1fr] lg:items-center"
            >
              {/* Main 16:9 Real Slide Preview */}
              <div className="overflow-hidden rounded-2xl bg-[#F5F4F1] shadow-[0_14px_34px_-14px_rgba(20,21,25,0.22),0_0_0_1px_rgba(20,21,25,0.08)]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeSlide.src}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    className="relative aspect-[16/9] w-full"
                  >
                    <Image
                      src={activeSlide.src}
                      alt={activeSlide.alt}
                      fill
                      priority={activeTemplateIdx === 0 && activeSlideIdx === 0}
                      sizes="(max-width: 1024px) 100vw, 640px"
                      className="object-cover"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Concise Template Summary + Slide Picker */}
              <div className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: activeTemplate.accentColor }}
                    />
                    <p className="font-display text-[20px] font-bold tracking-[-0.02em] text-ink">
                      {activeTemplate.name}
                    </p>
                    <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink-secondary">
                      {activeTemplate.layoutCount} layouts
                    </span>
                  </div>

                  <p className="mt-1.5 text-[13px] font-medium text-accent">
                    Best for: {activeTemplate.bestFor}
                  </p>

                  <p className="mt-2.5 text-[14px] leading-[1.6] text-ink-secondary">
                    {activeTemplate.summary}
                  </p>
                </div>

                {/* Clickable Sample Slides for Active Template */}
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                      Sample slides
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveSlideIdx((prev) =>
                            prev === 0
                              ? activeTemplate.previewSlides.length - 1
                              : prev - 1
                          )
                        }
                        aria-label="Previous slide in template preview"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink/[0.1] bg-canvas text-ink-secondary transition-colors hover:border-ink/25 hover:text-ink"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="min-w-[38px] text-center font-mono text-[11px] text-ink-muted">
                        {activeSlideIdx + 1} / {activeTemplate.previewSlides.length}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveSlideIdx(
                            (prev) =>
                              (prev + 1) % activeTemplate.previewSlides.length
                          )
                        }
                        aria-label="Next slide in template preview"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink/[0.1] bg-canvas text-ink-secondary transition-colors hover:border-ink/25 hover:text-ink"
                      >
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    {activeTemplate.previewSlides.map((slide, sIdx) => {
                      const isSlideActive = sIdx === activeSlideIdx;
                      return (
                        <button
                          key={slide.src}
                          type="button"
                          onClick={() => setActiveSlideIdx(sIdx)}
                          aria-pressed={isSlideActive}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-[13px] transition-all ${
                            isSlideActive
                              ? "border-accent bg-accent-soft/50 font-semibold text-ink"
                              : "border-ink/[0.08] bg-canvas/70 text-ink-secondary hover:border-ink/20 hover:bg-white hover:text-ink"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 truncate">
                            <span className="font-mono text-[11px] font-semibold text-accent">
                              0{sIdx + 1}
                            </span>
                            <span className="truncate">{slide.caption}</span>
                          </span>
                          {isSlideActive ? (
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
