"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  CheckCircle2,
  FileCode2,
  FileSpreadsheet,
  FolderOpen,
  Layers,
  Repeat,
  Sparkles,
} from "lucide-react";
import {
  HOW_TO_USE_HEADER,
  HOW_TO_USE_WORKFLOWS,
  LOCAL_TEMPLATE_PREVIEW,
  PPTX_MATCH_PREVIEW,
  WAY1_TEMPLATE_PICKS,
  type HowToUseWorkflowId,
} from "@/content/how-to-use";
import { CopyButton } from "@/components/ui/CopyButton";
import { RevealSection } from "@/components/ui/MotionPrimitives";
import { withBasePath } from "@/lib/asset-path";

function workflowIcon(id: HowToUseWorkflowId) {
  switch (id) {
    case "choose-template":
      return <Layers className="h-4 w-4" aria-hidden="true" />;
    case "copy-pptx":
      return <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />;
    case "local-template":
      return <Repeat className="h-4 w-4" aria-hidden="true" />;
  }
}

export function HowToUseSection() {
  const [activeWorkflowIdx, setActiveWorkflowIdx] = useState(0);
  const [selectedWay1Idx, setSelectedWay1Idx] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeWorkflow =
    HOW_TO_USE_WORKFLOWS[activeWorkflowIdx] ?? HOW_TO_USE_WORKFLOWS[0];
  const activeWay1Pick =
    WAY1_TEMPLATE_PICKS[selectedWay1Idx] ?? WAY1_TEMPLATE_PICKS[0];

  const activePrompt =
    activeWorkflow.id === "choose-template"
      ? activeWay1Pick.samplePrompt
      : activeWorkflow.examplePrompt;

  const handleTabKeyDown = (event: React.KeyboardEvent, idx: number) => {
    const count = HOW_TO_USE_WORKFLOWS.length;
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
      setActiveWorkflowIdx(nextIdx);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <section
      id="how-to-use"
      className="scroll-mt-20 border-t border-ink/[0.07] bg-canvas py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1176px] px-5 sm:px-6 lg:px-8">
        <RevealSection className="max-w-[720px]">
          <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.12em] text-accent">
            {HOW_TO_USE_HEADER.eyebrow}
          </p>
          <h2 className="mt-3 font-display text-[2rem] leading-[1.08] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.75rem]">
            {HOW_TO_USE_HEADER.headline}
          </h2>
          <p className="mt-4 text-[16px] leading-[1.6] text-ink-secondary sm:text-[17px]">
            {HOW_TO_USE_HEADER.subheadline}
          </p>
        </RevealSection>

        {/* Top 3-Way Overview Selector Strip */}
        <div
          role="tablist"
          aria-label="Three ways to use slide-generator"
          className="mt-10 grid grid-cols-1 gap-3 md:grid-cols-3"
        >
          {HOW_TO_USE_WORKFLOWS.map((wf, idx) => {
            const isActive = idx === activeWorkflowIdx;
            return (
              <button
                key={wf.id}
                id={`how-to-use-tab-${wf.id}`}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                tabIndex={isActive ? 0 : -1}
                aria-selected={isActive}
                aria-controls="how-to-use-panel"
                aria-labelledby={`how-to-use-tab-title-${wf.id}`}
                aria-describedby={`how-to-use-tab-desc-${wf.id}`}
                onClick={() => setActiveWorkflowIdx(idx)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`rounded-2xl border p-4 text-left transition-all sm:p-5 ${
                  isActive
                    ? "border-accent bg-white shadow-card ring-2 ring-accent/20"
                    : "border-ink/[0.08] bg-white/75 hover:border-ink/20 hover:bg-white"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-mono text-[11.5px] font-bold ${
                      isActive ? "text-accent" : "text-ink-muted"
                    }`}
                  >
                    {workflowIcon(wf.id)}
                    <span>WAY {wf.number}</span>
                  </span>
                  <span
                    className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-semibold ${
                      isActive
                        ? "bg-accent-soft text-accent"
                        : "bg-surface-subtle text-ink-secondary"
                    }`}
                  >
                    {wf.badge}
                  </span>
                </span>
                <span
                  id={`how-to-use-tab-title-${wf.id}`}
                  className="mt-2.5 block font-display text-[17px] font-bold tracking-[-0.02em] text-ink"
                >
                  {wf.shortTitle}
                </span>
                <span
                  id={`how-to-use-tab-desc-${wf.id}`}
                  className="mt-1 block text-[13.5px] leading-[1.55] text-ink-secondary"
                >
                  {wf.shortSummary}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Workflow Detail Panel */}
        <div
          id="how-to-use-panel"
          role="tabpanel"
          tabIndex={0}
          aria-labelledby={`how-to-use-tab-title-${activeWorkflow.id}`}
          className="mt-5 rounded-[24px] border border-ink/[0.08] bg-white p-5 shadow-studio sm:p-7"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeWorkflow.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-center"
            >
              {/* Left Column: Steps & Ready-to-Paste Agent Prompt */}
              <div className="space-y-5 lg:col-span-6">
                <div>
                  <h3 className="font-display text-[1.45rem] leading-[1.15] font-extrabold tracking-[-0.025em] text-ink sm:text-[1.75rem]">
                    {activeWorkflow.headline}
                  </h3>
                  <p className="mt-2.5 text-[15px] leading-[1.65] text-ink-secondary">
                    {activeWorkflow.description}
                  </p>
                </div>

                <ol className="space-y-2.5">
                  {activeWorkflow.steps.map((step, sIdx) => (
                    <li
                      key={step}
                      className="flex items-start gap-3 text-[14px] leading-[1.55] text-ink-secondary"
                    >
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft font-mono text-[11px] font-bold text-accent">
                        {sIdx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>

                {/* Copyable Agent Prompt Box */}
                <div className="overflow-hidden rounded-2xl bg-[#141519] text-white">
                  <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5">
                    <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-[11px] text-[#B6B9C5]">
                      <Sparkles
                        className="h-3.5 w-3.5 shrink-0 text-indigo-400"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {activeWorkflow.examplePromptLabel}
                      </span>
                    </span>
                    <CopyButton
                      key={`${activeWorkflow.id}-${activePrompt}`}
                      text={activePrompt}
                      variant="dark"
                      label="Copy"
                      ariaLabel={
                        activeWorkflow.id === "choose-template"
                          ? `Copy example prompt for ${activeWay1Pick.name}`
                          : activeWorkflow.copyAriaLabel
                      }
                    />
                  </div>
                  <pre className="whitespace-pre-wrap break-words p-4 font-mono text-[12.5px] leading-[1.65] text-[#F1F1F4]">
                    <code>{activePrompt}</code>
                  </pre>
                </div>
              </div>

              {/* Right Column: Purpose-Built Visual Preview for Each Way */}
              <div className="lg:col-span-6">
                {activeWorkflow.id === "choose-template" ? (
                  <div className="rounded-2xl border border-ink/[0.08] bg-canvas p-4 sm:p-5">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                        Choose template in your prompt
                      </span>
                      <span className="font-mono text-[11px] text-accent">
                        {activeWay1Pick.id} · {activeWay1Pick.palettePreset}
                      </span>
                    </div>

                    <div
                      role="group"
                      aria-label="Preview prompt with each built-in template"
                      className="mb-4 flex flex-wrap gap-1.5"
                    >
                      {WAY1_TEMPLATE_PICKS.map((tpl, idx) => {
                        const isPicked = idx === selectedWay1Idx;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => setSelectedWay1Idx(idx)}
                            aria-pressed={isPicked}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-all ${
                              isPicked
                                ? "border-accent bg-accent text-white"
                                : "border-ink/[0.1] bg-white text-ink-secondary hover:border-ink/25 hover:text-ink"
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{
                                backgroundColor: isPicked
                                  ? "#FFFFFF"
                                  : tpl.accentColor,
                              }}
                            />
                            <span>{tpl.name}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="overflow-hidden rounded-xl border border-ink/[0.08] bg-white shadow-card">
                      <div className="relative aspect-[16/9] w-full">
                        <Image
                          src={withBasePath(activeWay1Pick.previewSrc)}
                          alt={activeWay1Pick.previewAlt}
                          fill
                          sizes="(max-width: 1024px) 100vw, 520px"
                          className="object-cover"
                        />
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-ink-muted">
                      <span>Output: editable .pptx &amp; Google Slides</span>
                      <span className="text-emerald-700">1280×720 verified</span>
                    </div>
                  </div>
                ) : activeWorkflow.id === "copy-pptx" ? (
                  <div className="rounded-2xl border border-ink/[0.08] bg-canvas p-4 sm:p-5">
                    {/* Input .pptx Card */}
                    <div className="rounded-xl border border-ink/[0.09] bg-white p-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 font-mono text-[11px] font-bold text-amber-700 ring-1 ring-amber-200">
                            PPTX
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-mono text-[12.5px] font-semibold text-ink">
                              {PPTX_MATCH_PREVIEW.sourceFile}
                            </p>
                            <p className="text-[11.5px] text-ink-muted">
                              {PPTX_MATCH_PREVIEW.sourceMeta}
                            </p>
                          </div>
                        </div>
                        <div
                          aria-hidden="true"
                          className="flex shrink-0 items-center gap-1"
                        >
                          {PPTX_MATCH_PREVIEW.swatches.map((hex) => (
                            <span
                              key={hex}
                              title={hex}
                              className="h-4 w-4 rounded-full border border-ink/15"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-ink/[0.07] pt-2.5">
                        {PPTX_MATCH_PREVIEW.extractedTokens.map((token) => (
                          <span
                            key={token}
                            className="rounded-full bg-surface-subtle px-2.5 py-0.5 font-mono text-[10.5px] text-ink-secondary"
                          >
                            {token}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="my-2.5 flex items-center justify-center gap-2 font-mono text-[11px] text-accent">
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>extract-pptx → match palette &amp; layout → new deck</span>
                    </div>

                    {/* Matched Output Slide */}
                    <div className="overflow-hidden rounded-xl border border-ink/[0.08] bg-white shadow-card">
                      <div className="relative aspect-[16/9] w-full">
                        <Image
                          src={withBasePath(PPTX_MATCH_PREVIEW.resultSrc)}
                          alt={PPTX_MATCH_PREVIEW.resultAlt}
                          fill
                          sizes="(max-width: 1024px) 100vw, 520px"
                          className="object-cover"
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/[0.07] bg-white px-3.5 py-2 font-mono text-[11px]">
                        <span className="font-semibold text-ink">
                          {PPTX_MATCH_PREVIEW.resultFile}
                        </span>
                        <span className="text-emerald-700">
                          {PPTX_MATCH_PREVIEW.resultBadge}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-ink/[0.08] bg-canvas p-4 sm:p-5">
                    {/* Local Template Package Tree */}
                    <div className="rounded-xl border border-ink/[0.09] bg-white p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/[0.07] pb-3">
                        <span className="inline-flex items-center gap-2 font-mono text-[12px] font-semibold text-ink">
                          <FolderOpen
                            className="h-4 w-4 shrink-0 text-accent"
                            aria-hidden="true"
                          />
                          <span className="break-all">
                            {LOCAL_TEMPLATE_PREVIEW.folderPath}
                          </span>
                        </span>
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-emerald-700">
                          {LOCAL_TEMPLATE_PREVIEW.upgradeBadge}
                        </span>
                      </div>

                      <ul className="mt-3 divide-y divide-ink/[0.06]">
                        {LOCAL_TEMPLATE_PREVIEW.files.map((file) => (
                          <li
                            key={file.name}
                            className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                          >
                            <span className="inline-flex items-center gap-2 font-mono text-[12px] font-semibold text-ink">
                              <FileCode2
                                className="h-3.5 w-3.5 shrink-0 text-accent"
                                aria-hidden="true"
                              />
                              <span>{file.name}</span>
                            </span>
                            <span className="text-[12px] text-ink-muted">
                              {file.desc}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-subtle px-3 py-2 font-mono text-[11px]">
                        <span className="min-w-0 break-all text-ink-secondary">
                          $ {LOCAL_TEMPLATE_PREVIEW.checkCommand}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{LOCAL_TEMPLATE_PREVIEW.checkResult}</span>
                        </span>
                      </div>
                    </div>

                    {/* Future Reuse Banner */}
                    <div className="mt-3 rounded-xl border border-accent/25 bg-accent-soft/50 p-3.5">
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-accent">
                        Reuse anytime across all projects
                      </p>
                      <p className="mt-1 text-[13px] font-medium text-ink">
                        &ldquo;{LOCAL_TEMPLATE_PREVIEW.reusePrompt}&rdquo;
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
