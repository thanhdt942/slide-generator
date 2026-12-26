"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  HOW_IT_WORKS_HEADER,
  WORKFLOW_MOCKUP_DATA,
  WORKFLOW_STEPS,
  type WorkflowStepContent,
} from "@/content/workflow";
import { RevealSection } from "@/components/ui/MotionPrimitives";
import { SlideFrame16x9 } from "@/components/ui/SlideFrame16x9";
import type { SlideModel } from "@/lib/generation/types";

const STEP_3_SAMPLE_SLIDE: SlideModel = {
  index: 3,
  role: "content",
  layoutType: "architecture-flow",
  eyebrow: "03 · FLEET ROUTING ARCHITECTURE",
  title: "Four-stage orchestration from dock scan to autonomous dispatch",
  steps: [
    { code: "01", title: "Scan", detail: "Capture pallet dimensions at inbound bay" },
    { code: "02", title: "Route", detail: "Assign lowest-congestion aisle path" },
    { code: "03", title: "Balance", detail: "Re-allocate robots during peak surges" },
    { code: "04", title: "Confirm", detail: "Sync slot completion back to WMS" },
  ],
  takeaway: "Each slide gets a layout matched to its structural argument.",
  notes: "Step 03 design preview.",
};

function WorkflowMockupStage({
  stepId,
}: {
  readonly stepId: WorkflowStepContent["id"];
}) {
  if (stepId === "describe") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-ink/[0.08] pb-3">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">
              Step 01 · Brief Intake
            </p>
            <p className="text-[14px] font-semibold text-ink">
              Capture topic, audience, and source files
            </p>
          </div>
          <span className="rounded-full bg-surface-subtle px-2.5 py-1 font-mono text-[11px] text-ink-muted">
            Stage 1 Input
          </span>
        </div>

        <div className="rounded-2xl border border-accent/20 bg-accent-soft/35 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-accent">
            Prompt
          </p>
          <p className="mt-1.5 text-[14px] leading-[1.6] font-medium text-ink">
            &ldquo;{WORKFLOW_MOCKUP_DATA.brief.prompt}&rdquo;
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/50 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
              Target Audience
            </p>
            <p className="mt-1 text-[13.5px] font-semibold text-ink">
              {WORKFLOW_MOCKUP_DATA.brief.audience}
            </p>
          </div>
          <div className="rounded-xl border border-ink/[0.08] bg-surface-subtle/50 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
              Core Goal
            </p>
            <p className="mt-1 text-[13.5px] font-semibold text-ink">
              {WORKFLOW_MOCKUP_DATA.brief.goal}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
            Source Material Context
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {WORKFLOW_MOCKUP_DATA.brief.attachments.map((file, idx) => (
              <div
                key={file.name}
                className="flex items-center gap-3 rounded-xl border border-ink/[0.08] bg-white px-3.5 py-2.5"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                  {idx === 0 ? (
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-mono text-[12px] font-semibold text-ink">
                    {file.name}
                  </p>
                  <p className="text-[11.5px] text-ink-muted">{file.meta}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (stepId === "story") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/[0.08] pb-3">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">
              Step 02 · Narrative Plan
            </p>
            <p className="text-[14px] font-semibold text-ink">
              Validated story spine (plan.json)
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-medium text-emerald-700 ring-1 ring-emerald-200/80">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>0 repeated consecutive layouts</span>
          </span>
        </div>

        <ol className="space-y-2">
          {WORKFLOW_MOCKUP_DATA.outline.map((item) => (
            <li
              key={item.slide}
              className="flex items-center justify-between gap-3 rounded-xl border border-ink/[0.08] bg-surface-subtle/40 px-3.5 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="font-mono text-[12px] font-bold text-accent">
                  {item.slide}
                </span>
                <span className="hidden rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-ink-secondary ring-1 ring-ink/[0.08] sm:inline-block">
                  {item.role}
                </span>
                <span className="truncate text-[13px] font-medium text-ink">
                  {item.title}
                </span>
              </div>
              <span className="shrink-0 rounded-md bg-accent-soft px-2 py-0.5 font-mono text-[10.5px] font-medium text-accent-hover">
                {item.layout}
              </span>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  if (stepId === "design") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/[0.08] pb-3">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">
              Step 03 · 16:9 Visual Composition
            </p>
            <p className="text-[14px] font-semibold text-ink">
              Token-driven layout & hierarchy
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 font-mono text-[11px] font-semibold text-accent">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>1280×720px Canvas</span>
          </span>
        </div>

        <div className="overflow-hidden rounded-xl shadow-[0_12px_28px_-12px_rgba(20,21,25,0.16),0_0_0_1px_rgba(20,21,25,0.08)]">
          <SlideFrame16x9
            slide={STEP_3_SAMPLE_SLIDE}
            visualStyle="clean-minimal"
            palettePreset="strategic-indigo"
            totalSlides={6}
            size="stage"
          />
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {[
            { label: "Layout Type", value: "architecture-flow" },
            { label: "Contrast Floor", value: "WCAG AA verified" },
            { label: "Word Density", value: "36 / 50 words" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-ink/[0.08] bg-surface-subtle/50 px-3 py-2"
            >
              <p className="text-[10.5px] font-medium text-ink-muted">
                {stat.label}
              </p>
              <p className="mt-0.5 truncate font-mono text-[11.5px] font-semibold text-ink">
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/[0.08] pb-3">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">
            Step 04 · Visual QA & Export
          </p>
          <p className="text-[14px] font-semibold text-ink">
            Automated layout audit before native compilation
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-medium text-emerald-700 ring-1 ring-emerald-200/80">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>2× Retina QA clean</span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {WORKFLOW_MOCKUP_DATA.qaChecks.map((item) => (
          <div
            key={item.slide}
            className="flex items-start justify-between gap-2 rounded-xl border border-ink/[0.08] bg-surface-subtle/45 p-3"
          >
            <div>
              <p className="text-[12.5px] font-semibold text-ink">{item.slide}</p>
              <p className="mt-0.5 text-[11.5px] text-ink-muted">{item.check}</p>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-emerald-700">
              {item.status}
            </span>
          </div>
        ))}
      </div>

      <div className="space-y-2 pt-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
          Supported Editable Outputs
        </p>
        <div className="space-y-2">
          {WORKFLOW_MOCKUP_DATA.exports.map((exp, idx) => (
            <div
              key={exp.format}
              className="flex items-center justify-between gap-3 rounded-xl border border-ink/[0.08] bg-white px-3.5 py-2.5"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                  {idx === 2 ? (
                    <FileCode2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-ink">
                    {exp.format}
                  </p>
                  <p className="text-[11.5px] text-ink-muted">{exp.detail}</p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-ink/[0.1] bg-surface-subtle px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-ink-secondary">
                {exp.badge}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HowItWorksSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeStep = WORKFLOW_STEPS[activeIndex] ?? WORKFLOW_STEPS[0];

  const handleKeyDown = (event: React.KeyboardEvent, idx: number) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((idx + 1) % WORKFLOW_STEPS.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex(
        (idx - 1 + WORKFLOW_STEPS.length) % WORKFLOW_STEPS.length
      );
    }
  };

  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-t border-ink/[0.07] bg-white py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1176px] px-5 sm:px-6 lg:px-8">
        <RevealSection className="max-w-[660px]">
          <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.12em] text-accent">
            {HOW_IT_WORKS_HEADER.eyebrow}
          </p>
          <h2 className="mt-3 font-display text-[2rem] leading-[1.08] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.75rem]">
            {HOW_IT_WORKS_HEADER.headline}
          </h2>
          <p className="mt-4 text-[16px] leading-[1.6] text-ink-secondary sm:text-[17px]">
            {HOW_IT_WORKS_HEADER.subheadline}
          </p>
        </RevealSection>

        <div className="mt-12 grid grid-cols-1 items-start gap-10 lg:mt-16 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Clickable Hairline Step Selector (MyClaw 01-04 rhythm) */}
          <div
            role="tablist"
            aria-label="How SlideFlow AI works"
            aria-orientation="vertical"
            className="divide-y divide-ink/[0.09] border-y border-ink/[0.09] lg:col-span-5"
          >
            {WORKFLOW_STEPS.map((step, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={step.id}
                  id={`workflow-tab-${step.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`workflow-panel-${step.id}`}
                  onClick={() => setActiveIndex(idx)}
                  onKeyDown={(e) => handleKeyDown(e, idx)}
                  className={`group w-full py-5 text-left transition-colors focus-visible:rounded-lg ${
                    isActive ? "opacity-100" : "opacity-75 hover:opacity-100"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <div className="flex items-baseline gap-4">
                      <span
                        className={`font-mono text-[14px] font-bold transition-colors ${
                          isActive ? "text-accent" : "text-ink-muted"
                        }`}
                      >
                        {step.number}
                      </span>
                      <span
                        className={`font-display text-[19px] font-bold tracking-[-0.02em] transition-colors sm:text-[21px] ${
                          isActive
                            ? "text-ink"
                            : "text-ink-secondary group-hover:text-ink"
                        }`}
                      >
                        {step.title}
                      </span>
                    </div>
                    <span className="hidden rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-ink-muted sm:inline-block">
                      {step.detailTag}
                    </span>
                  </div>

                  {isActive ? (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      transition={{ duration: 0.24 }}
                      className="overflow-hidden pl-9"
                    >
                      <p className="mt-2.5 text-[14.5px] leading-[1.6] text-ink-secondary">
                        {step.summary}
                      </p>
                      <div className="mt-4 h-0.5 w-16 rounded-full bg-accent" />
                    </motion.div>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Right Column: Synchronized Realistic UI Stage */}
          <div
            id={`workflow-panel-${activeStep.id}`}
            role="tabpanel"
            aria-labelledby={`workflow-tab-${activeStep.id}`}
            className="lg:col-span-7"
          >
            <div className="rounded-[24px] border border-ink/[0.08] bg-canvas p-4 shadow-studio sm:p-6">
              <div className="rounded-2xl border border-ink/[0.07] bg-white p-5 sm:p-6">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStep.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <WorkflowMockupStage stepId={activeStep.id} />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
