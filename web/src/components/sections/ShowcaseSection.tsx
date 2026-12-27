"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  Terminal,
  X,
} from "lucide-react";
import {
  SHOWCASE_CATEGORIES,
  SHOWCASE_DECKS,
  SHOWCASE_HEADER,
  type ShowcaseCategory,
  type ShowcaseDeckExample,
} from "@/content/showcase";
import type { PresentationType, VisualStyleId } from "@/lib/generation/types";
import { CopyButton } from "@/components/ui/CopyButton";
import { RevealSection } from "@/components/ui/MotionPrimitives";
import { withBasePath } from "@/lib/asset-path";

interface ShowcaseSectionProps {
  readonly onTryStyleInDemo: (payload: {
    readonly prompt: string;
    readonly presentationType: PresentationType;
    readonly visualStyle: VisualStyleId;
  }) => void;
}

export function ShowcaseSection({ onTryStyleInDemo }: ShowcaseSectionProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<ShowcaseCategory>("All");
  const [inspectDeck, setInspectDeck] = useState<ShowcaseDeckExample | null>(
    null
  );
  const [modalSlideIndex, setModalSlideIndex] = useState(0);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const visibleDecks =
    selectedCategory === "All"
      ? SHOWCASE_DECKS
      : SHOWCASE_DECKS.filter((deck) => deck.category === selectedCategory);

  const closeInspector = useCallback(() => {
    setInspectDeck(null);
    window.requestAnimationFrame(() => {
      openerRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!inspectDeck) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeInspector();
      } else if (event.key === "ArrowRight") {
        setModalSlideIndex((prev) => (prev + 1) % inspectDeck.slides.length);
      } else if (event.key === "ArrowLeft") {
        setModalSlideIndex((prev) =>
          prev === 0 ? inspectDeck.slides.length - 1 : prev - 1
        );
      } else if (event.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (!dialogRef.current.contains(document.activeElement)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        } else if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [inspectDeck, closeInspector]);

  const openInspector = (deck: ShowcaseDeckExample) => {
    openerRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setInspectDeck(deck);
    setModalSlideIndex(0);
  };

  const activeModalSlide = inspectDeck
    ? inspectDeck.slides[modalSlideIndex] ?? inspectDeck.slides[0]
    : null;

  return (
    <section
      id="showcase"
      className="scroll-mt-20 border-t border-ink/[0.07] bg-white py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1176px] px-5 sm:px-6 lg:px-8">
        <RevealSection className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-[680px]">
            <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.12em] text-accent">
              {SHOWCASE_HEADER.eyebrow}
            </p>
            <h2 className="mt-3 font-display text-[2rem] leading-[1.08] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.75rem]">
              {SHOWCASE_HEADER.headline}
            </h2>
            <p className="mt-4 text-[16px] leading-[1.6] text-ink-secondary sm:text-[17px]">
              {SHOWCASE_HEADER.subheadline}
            </p>
          </div>
          <span className="shrink-0 font-mono text-[12px] text-ink-muted">
            {visibleDecks.length} of {SHOWCASE_DECKS.length} real galleries
          </span>
        </RevealSection>

        {/* Template Category Filter Buttons */}
        <div
          role="group"
          aria-label="Filter real rendered decks by template"
          className="mt-9 flex gap-2 overflow-x-auto pb-2"
        >
          {SHOWCASE_CATEGORIES.map((category) => {
            const active = category === selectedCategory;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCategory(category)}
                className={`shrink-0 rounded-full border px-4 py-2 text-[13.5px] font-medium transition-all ${
                  active
                    ? "border-ink bg-ink text-white"
                    : "border-ink/[0.09] bg-canvas text-ink-secondary hover:border-ink/25 hover:text-ink"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Real 16:9 Rendered Slide PNG Gallery Grid */}
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleDecks.map((deck) => (
            <article
              key={deck.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-ink/[0.08] bg-canvas transition-all duration-200 hover:-translate-y-0.5 hover:border-ink/[0.16] hover:shadow-card"
            >
              {/* Real 16:9 PNG Cover Preview */}
              <button
                type="button"
                onClick={() => openInspector(deck)}
                aria-label={`Inspect ${deck.title} (${deck.slides.length} rendered slides)`}
                className="relative block aspect-[16/9] w-full overflow-hidden border-b border-ink/[0.07] bg-white text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
              >
                <Image
                  src={withBasePath(deck.slides[0].src)}
                  alt={deck.slides[0].alt}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 376px"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-medium text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                  <Eye className="h-3 w-3" aria-hidden="true" />
                  <span>Inspect {deck.slides.length} slides</span>
                </span>
              </button>

              {/* Card Metadata */}
              <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-ink-secondary ring-1 ring-ink/[0.08]">
                      {deck.category}
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted">
                      {deck.slides.length} previews
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-[17.5px] leading-[1.25] font-bold tracking-[-0.02em] text-ink">
                    {deck.title}
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-[1.55] text-ink-secondary">
                    {deck.subtitle}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-ink/[0.07] pt-3.5">
                  <span className="truncate font-mono text-[11px] text-ink-muted">
                    {deck.styleLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => openInspector(deck)}
                    aria-label={`Inspect ${deck.title}`}
                    className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-semibold text-accent transition-colors hover:text-accent-hover"
                  >
                    <span>Inspect</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Interactive Real PNG Slide Lightbox */}
      <AnimatePresence>
        {inspectDeck && activeModalSlide ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-xs sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="showcase-modal-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                closeInspector();
              }
            }}
          >
            <motion.div
              ref={dialogRef}
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 12 }}
              transition={{ duration: 0.2 }}
              className="max-h-[90vh] w-full max-w-[920px] overflow-y-auto rounded-[24px] bg-white shadow-studio"
            >
              <div className="flex items-center justify-between gap-4 border-b border-ink/[0.08] px-5 py-4 sm:px-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                      {inspectDeck.category}
                    </span>
                    <span className="font-mono text-[11.5px] text-ink-muted">
                      {inspectDeck.layoutBadge}
                    </span>
                  </div>
                  <h3
                    id="showcase-modal-title"
                    className="mt-1 truncate font-display text-[19px] font-bold tracking-[-0.02em] text-ink"
                  >
                    {inspectDeck.title}
                  </h3>
                </div>

                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeInspector}
                  aria-label="Close deck preview"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink/[0.1] bg-canvas text-ink transition-colors hover:bg-surface-muted"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-4 bg-[#F5F4F1] p-4 sm:p-6">
                <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-white shadow-[0_14px_34px_-12px_rgba(20,21,25,0.22),0_0_0_1px_rgba(20,21,25,0.08)]">
                  <Image
                    src={withBasePath(activeModalSlide.src)}
                    alt={activeModalSlide.alt}
                    fill
                    sizes="(max-width: 960px) 100vw, 872px"
                    className="object-cover"
                  />
                </div>

                {/* Thumbnail Strip */}
                <div
                  className={`grid gap-2 ${
                    inspectDeck.slides.length <= 3
                      ? "grid-cols-3"
                      : "grid-cols-3 sm:grid-cols-6"
                  }`}
                >
                  {inspectDeck.slides.map((slide, idx) => {
                    const active = idx === modalSlideIndex;
                    return (
                      <button
                        key={slide.src}
                        type="button"
                        onClick={() => setModalSlideIndex(idx)}
                        aria-label={`View slide ${idx + 1}: ${slide.caption}`}
                        aria-current={active ? "true" : undefined}
                        className={`relative aspect-[16/9] overflow-hidden rounded-lg transition-all ${
                          active
                            ? "ring-2 ring-accent ring-offset-2 ring-offset-[#F5F4F1]"
                            : "opacity-75 ring-1 ring-ink/10 hover:opacity-100"
                        }`}
                      >
                        <Image
                          src={withBasePath(slide.src)}
                          alt=""
                          fill
                          aria-hidden="true"
                          sizes="140px"
                          className="object-cover"
                        />
                      </button>
                    );
                  })}
                </div>

                {/* CLI Inspect Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#141519] px-3.5 py-2.5 text-white">
                  <div className="flex min-w-0 items-center gap-2 overflow-x-auto">
                    <Terminal
                      className="h-3.5 w-3.5 shrink-0 text-indigo-400"
                      aria-hidden="true"
                    />
                    <code className="whitespace-nowrap font-mono text-[11.5px] text-[#E4E4E7]">
                      {inspectDeck.cliInspectCommand}
                    </code>
                  </div>
                  <CopyButton
                    text={inspectDeck.cliInspectCommand}
                    variant="dark"
                    label="Copy CLI"
                    ariaLabel={`Copy inspect command for ${inspectDeck.templateId}`}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setModalSlideIndex((prev) =>
                          prev === 0 ? inspectDeck.slides.length - 1 : prev - 1
                        )
                      }
                      aria-label="Previous rendered slide"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-ink/[0.1] bg-white text-ink transition-colors hover:bg-surface-subtle"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="font-mono text-[12px] text-ink-secondary">
                      Slide {modalSlideIndex + 1} / {inspectDeck.slides.length} ·{" "}
                      {activeModalSlide.caption}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setModalSlideIndex(
                          (prev) => (prev + 1) % inspectDeck.slides.length
                        )
                      }
                      aria-label="Next rendered slide"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-ink/[0.1] bg-white text-ink transition-colors hover:bg-surface-subtle"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const deck = inspectDeck;
                      setInspectDeck(null);
                      onTryStyleInDemo({
                        prompt: deck.demoPrompt,
                        presentationType: deck.presentationType,
                        visualStyle: deck.templateId,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-accent-hover"
                  >
                    <span>Simulate with {inspectDeck.templateId}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
