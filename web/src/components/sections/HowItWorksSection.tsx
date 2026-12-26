"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  Code2,
  Layers,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import {
  HOW_IT_WORKS_HEADER,
  WORKFLOW_MOCKUP_DATA,
  WORKFLOW_STEPS,
  type WorkflowStepContent,
} from "@/content/workflow";
import { RevealSection } from "@/components/ui/MotionPrimitives";

function WorkflowMockupStage({
  stepId,
}: {
  readonly stepId: WorkflowStepContent["id"];
}) {
  if (stepId === "plan") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/[0.08] pb-3">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">
              Stages 1–2 · Outline &amp; Asset Verification
            </p>
            <p className="text-[14px] font-semibold text-ink">
              Zod-validated plan.json before HTML authoring
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200/80">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{WORKFLOW_MOCKUP_DATA.plan.validationBadge}</span>
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-[#141519] px-3.5 py-2.5 font-mono text-[11.5px] text-[#E4E4E7]">
          <Terminal className="h-3.5 w-3.5 shrink-0 text-indigo-400" aria-hidden="true" />
          <code className="overflow-x-auto whitespace-nowrap">
            {WORKFLOW_MOCKUP_DATA.plan.command}
          </code>
        </div>

        <ol className="space-y-2">
          {WORKFLOW_MOCKUP_DATA.plan.outline.map((item) => (
            <li
              key={item.slide}
              className="flex items-center justify-between gap-3 rounded-xl border border-ink/[0.08] bg-surface-subtle/40 px-3.5 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="font-mono text-[12px] font-bold text-accent">
                  {item.slide}
                </span>
                <span className="hidden rounded-md bg-white px-2 py-0.5 font-mono text-[10.5px] font-semibold text-ink-secondary ring-1 ring-ink/[0.08] sm:inline-block">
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

  if (stepId === "author") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/[0.08] pb-3">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">
              Stage 3 · Deterministic HTML/CSS Deck
            </p>
            <p className="text-[14px] font-semibold text-ink">
              Tokenized CSS variables on a fixed 1280×720 canvas
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 font-mono text-[11px] font-semibold text-accent">
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>template.css → deck.html</span>
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-[#141519] px-3.5 py-2.5 font-mono text-[11.5px] text-[#E4E4E7]">
          <Terminal className="h-3.5 w-3.5 shrink-0 text-indigo-400" aria-hidden="true" />
          <code className="overflow-x-auto whitespace-nowrap">
            {WORKFLOW_MOCKUP_DATA.author.command}
          </code>
        </div>

        <pre className="overflow-x-auto rounded-xl border border-ink/[0.08] bg-[#141519] p-4 font-mono text-[12px] leading-[1.6] text-[#E4E4E7]">
          {WORKFLOW_MOCKUP_DATA.author.cssSnippet}
        </pre>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {WORKFLOW_MOCKUP_DATA.author.frameRules.map((rule) => (
            <div
              key={rule.label}
              className="rounded-xl border border-ink/[0.08] bg-surface-subtle/50 px-3 py-2.5"
            >
              <p className="text-[11px] font-semibold text-ink">{rule.label}</p>
              <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                {rule.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (stepId === "qa") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/[0.08] pb-3">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">
              Stage 4 · Playwright 2× Visual QA Loop
            </p>
            <p className="text-[14px] font-semibold text-ink">
              Automated DOM overflow detection &amp; Retina capture
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-medium text-emerald-700 ring-1 ring-emerald-200/80">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>overflow_slides: []</span>
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-[#141519] px-3.5 py-2.5 font-mono text-[11.5px] text-[#E4E4E7]">
          <Terminal className="h-3.5 w-3.5 shrink-0 text-indigo-400" aria-hidden="true" />
          <code className="overflow-x-auto whitespace-nowrap">
            {WORKFLOW_MOCKUP_DATA.qa.command}
          </code>
        </div>

        <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
          <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-ink/[0.1] bg-white shadow-card sm:col-span-7">
            <Image
              src={WORKFLOW_MOCKUP_DATA.qa.screenshotSrc}
              alt={WORKFLOW_MOCKUP_DATA.qa.screenshotAlt}
              fill
              sizes="(max-width: 768px) 100vw, 420px"
              className="object-cover"
            />
          </div>

          <div className="space-y-2.5 sm:col-span-5">
            <pre className="overflow-x-auto rounded-xl bg-[#141519] p-3 font-mono text-[11px] leading-[1.55] text-[#E4E4E7]">
              {WORKFLOW_MOCKUP_DATA.qa.reportJson}
            </pre>
            <ul className="space-y-1.5">
              {WORKFLOW_MOCKUP_DATA.qa.checks.map((item) => (
                <li
                  key={item.slide}
                  className="flex items-center justify-between gap-2 rounded-lg border border-ink/[0.07] bg-surface-subtle/50 px-2.5 py-1.5 text-[11.5px]"
                >
                  <span className="text-ink-secondary">{item.slide}</span>
                  <span className="font-mono text-[10.5px] font-semibold text-emerald-700">
                    {item.status}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/[0.08] pb-3">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-accent">
            Stages 5–6 · LayoutIR → Native Compilation
          </p>
          <p className="text-[14px] font-semibold text-ink">
            Every element compiled into editable shapes, text &amp; tables
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 font-mono text-[11px] font-semibold text-accent">
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Zod LayoutIR</span>
        </span>
      </div>

      <div className="flex items-center gap-2 rounded-xl bg-[#141519] px-3.5 py-2.5 font-mono text-[11.5px] text-[#E4E4E7]">
        <Terminal className="h-3.5 w-3.5 shrink-0 text-indigo-400" aria-hidden="true" />
        <code className="overflow-x-auto whitespace-nowrap">
          {WORKFLOW_MOCKUP_DATA.compile.command}
        </code>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {WORKFLOW_MOCKUP_DATA.compile.primitives.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-ink/[0.08] bg-surface-subtle/45 p-3"
          >
            <p className="text-[12.5px] font-semibold text-ink">{item.label}</p>
            <p className="mt-0.5 text-[11.5px] text-ink-muted">{item.detail}</p>
          </div>
        ))}
      </div>

      <div className="space-y-2 pt-1">
        {WORKFLOW_MOCKUP_DATA.compile.exports.map((exp) => (
          <div
            key={exp.format}
            className="flex items-center justify-between gap-3 rounded-xl border border-ink/[0.08] bg-white px-3.5 py-2.5"
          >
            <div>
              <p className="text-[13px] font-semibold text-ink">{exp.format}</p>
              <p className="text-[11.5px] text-ink-muted">{exp.detail}</p>
            </div>
            <span className="shrink-0 rounded-full border border-ink/[0.1] bg-surface-subtle px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-ink-secondary">
              {exp.badge}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HowItWorksSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeStep = WORKFLOW_STEPS[activeIndex] ?? WORKFLOW_STEPS[0];

  const handleKeyDown = (event: React.KeyboardEvent, idx: number) => {
    let nextIdx: number | null = null;
    if (event.key === "ArrowDown") {
      nextIdx = (idx + 1) % WORKFLOW_STEPS.length;
    } else if (event.key === "ArrowUp") {
      nextIdx = (idx - 1 + WORKFLOW_STEPS.length) % WORKFLOW_STEPS.length;
    } else if (event.key === "Home") {
      nextIdx = 0;
    } else if (event.key === "End") {
      nextIdx = WORKFLOW_STEPS.length - 1;
    }
    if (nextIdx !== null) {
      event.preventDefault();
      setActiveIndex(nextIdx);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-t border-ink/[0.07] bg-white py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1176px] px-5 sm:px-6 lg:px-8">
        <RevealSection className="max-w-[700px]">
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
          {/* Left Column: Clickable Hairline Step Selector */}
          <div
            role="tablist"
            aria-label="How the slide-generator pipeline works"
            aria-orientation="vertical"
            className="divide-y divide-ink/[0.09] border-y border-ink/[0.09] lg:col-span-5"
          >
            {WORKFLOW_STEPS.map((step, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={step.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  id={`workflow-tab-${step.id}`}
                  type="button"
                  role="tab"
                  tabIndex={isActive ? 0 : -1}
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
                        className={`font-display text-[18.5px] font-bold tracking-[-0.02em] transition-colors sm:text-[20px] ${
                          isActive
                            ? "text-ink"
                            : "text-ink-secondary group-hover:text-ink"
                        }`}
                      >
                        {step.title}
                      </span>
                    </div>
                    <span className="hidden shrink-0 rounded-full bg-surface-subtle px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-ink-muted sm:inline-block">
                      {step.stagesLabel}
                    </span>
                  </div>

                  {isActive ? (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden pl-9"
                    >
                      <p className="mt-2.5 text-[14.5px] leading-[1.6] text-ink-secondary">
                        {step.summary}
                      </p>
                      <p className="mt-2 font-mono text-[11.5px] font-medium text-accent">
                        {step.detailTag}
                      </p>
                      <div className="mt-3.5 h-0.5 w-16 rounded-full bg-accent" />
                    </motion.div>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Right Column: Synchronized Stage Artifact Panel */}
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
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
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
