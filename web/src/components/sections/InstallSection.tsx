"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Bot, Sparkles, Terminal } from "lucide-react";
import {
  INSTALL_HEADER,
  INSTALL_METHODS,
  OPTIONAL_ENV_VARS,
} from "@/content/install";
import { SITE_BRAND } from "@/content/site";
import { CopyButton } from "@/components/ui/CopyButton";
import { RevealSection } from "@/components/ui/MotionPrimitives";

export function InstallSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [activeScopeIdx, setActiveScopeIdx] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeMethod = INSTALL_METHODS[activeIdx] ?? INSTALL_METHODS[0];
  const activeScope = activeMethod.scopes
    ? activeMethod.scopes[activeScopeIdx] ?? activeMethod.scopes[0]
    : null;
  const activeCode = activeScope ? activeScope.code : activeMethod.primaryCode;

  const selectMethod = (idx: number) => {
    setActiveIdx(idx);
    setActiveScopeIdx(0);
  };

  const handleTabKeyDown = (event: React.KeyboardEvent, idx: number) => {
    const count = INSTALL_METHODS.length;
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
      selectMethod(nextIdx);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <section
      id="install"
      className="scroll-mt-20 border-t border-ink/[0.07] bg-white py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1176px] px-5 sm:px-6 lg:px-8">
        <RevealSection className="max-w-[700px]">
          <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.12em] text-accent">
            {INSTALL_HEADER.eyebrow}
          </p>
          <h2 className="mt-3 font-display text-[2rem] leading-[1.08] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.75rem]">
            {INSTALL_HEADER.headline}
          </h2>
          <p className="mt-4 text-[16px] leading-[1.6] text-ink-secondary sm:text-[17px]">
            {INSTALL_HEADER.subheadline}
          </p>
        </RevealSection>

        {/* Tabbed Installation Selector: Ask a Coding Agent | Claude Code | Codex */}
        <div className="mt-10 rounded-[24px] border border-ink/[0.08] bg-canvas p-4 shadow-studio sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/[0.08] pb-4">
            <div
              role="tablist"
              aria-label="Choose how to install slide-generator"
              className="flex flex-wrap gap-2"
            >
              {INSTALL_METHODS.map((method, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={method.id}
                    id={`install-tab-${method.id}`}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    tabIndex={isActive ? 0 : -1}
                    aria-selected={isActive}
                    aria-controls="install-method-panel"
                    onClick={() => selectMethod(idx)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13.5px] font-semibold transition-all ${
                      isActive
                        ? "border-ink bg-ink text-white"
                        : "border-ink/[0.1] bg-white text-ink-secondary hover:border-ink/25 hover:text-ink"
                    }`}
                  >
                    {method.id === "agent-prompt" ? (
                      <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{method.label}</span>
                    {method.badge ? (
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          isActive
                            ? "bg-accent text-white"
                            : "bg-accent-soft text-accent"
                        }`}
                      >
                        {method.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <a
              href={SITE_BRAND.repositoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[12px] font-medium text-ink-secondary transition-colors hover:text-accent"
            >
              <span>thanhdt942/slide-generator</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div
            id="install-method-panel"
            role="tabpanel"
            aria-labelledby={`install-tab-${activeMethod.id}`}
            className="mt-6"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeMethod.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="space-y-5"
              >
                <div className="max-w-[760px]">
                  <h3 className="font-display text-[20px] font-bold tracking-[-0.02em] text-ink sm:text-[22px]">
                    {activeMethod.headline}
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-[1.6] text-ink-secondary">
                    {activeMethod.summary}
                  </p>
                </div>

                {/* Quick 3-step visual strip for Auto-Install Agent tab */}
                {activeMethod.steps ? (
                  <ol className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {activeMethod.steps.map((step, i) => (
                      <li
                        key={step}
                        className="flex items-start gap-2.5 rounded-xl border border-ink/[0.08] bg-white px-3.5 py-3 text-[13px] leading-[1.5] text-ink-secondary"
                      >
                        <span className="font-mono text-[11.5px] font-bold text-accent">
                          0{i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                ) : null}

                {/* Scope switcher for terminal tabs (Global vs Project workspace) */}
                {activeMethod.scopes && activeScope ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                      role="group"
                      aria-label={`Choose installation scope for ${activeMethod.label}`}
                      className="inline-flex flex-wrap rounded-xl border border-ink/[0.09] bg-white p-1"
                    >
                      {activeMethod.scopes.map((scope, sIdx) => {
                        const isScopeActive = sIdx === activeScopeIdx;
                        return (
                          <button
                            key={scope.id}
                            type="button"
                            onClick={() => setActiveScopeIdx(sIdx)}
                            aria-pressed={isScopeActive}
                            className={`rounded-lg px-3 py-1.5 font-mono text-[12px] font-medium transition-colors ${
                              isScopeActive
                                ? "bg-accent text-white"
                                : "text-ink-secondary hover:text-ink"
                            }`}
                          >
                            {scope.label}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[12.5px] text-ink-muted">
                      {activeScope.note}
                    </p>
                  </div>
                ) : null}

                {/* Primary Copyable Prompt / Runnable Terminal Block */}
                <div className="overflow-hidden rounded-2xl bg-[#141519] text-white">
                  <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5">
                    <span className="inline-flex min-w-0 items-center gap-2 font-mono text-[11.5px] text-[#B6B9C5]">
                      {activeMethod.primaryBlockLang === "prompt" ? (
                        <Sparkles
                          className="h-3.5 w-3.5 shrink-0 text-indigo-400"
                          aria-hidden="true"
                        />
                      ) : (
                        <Terminal
                          className="h-3.5 w-3.5 shrink-0 text-indigo-400"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">
                        {activeScope
                          ? `${activeMethod.primaryBlockTitle} · ${activeScope.label}`
                          : activeMethod.primaryBlockTitle}
                      </span>
                    </span>
                    <CopyButton
                      key={`${activeMethod.id}-${activeScope?.id ?? "default"}`}
                      text={activeCode}
                      variant="dark"
                      label={
                        activeMethod.primaryBlockLang === "prompt"
                          ? "Copy prompt"
                          : "Copy"
                      }
                      ariaLabel={activeMethod.primaryCopyAriaLabel}
                    />
                  </div>
                  <pre
                    className={`p-4 font-mono text-[12.5px] leading-[1.7] text-[#F1F1F4] sm:p-5 ${
                      activeMethod.primaryBlockLang === "prompt"
                        ? "whitespace-pre-wrap break-words"
                        : "overflow-x-auto"
                    }`}
                  >
                    <code>{activeCode}</code>
                  </pre>
                </div>

                {/* Ready-to-Use First Deck Prompt */}
                <div className="flex flex-col justify-between gap-3 rounded-2xl border border-accent/20 bg-white p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold text-accent">
                      {activeMethod.followUpTitle}
                    </p>
                    <p className="mt-1 text-[13.5px] leading-[1.55] font-medium text-ink">
                      &ldquo;{activeMethod.followUpPrompt}&rdquo;
                    </p>
                  </div>
                  <CopyButton
                    text={activeMethod.followUpPrompt}
                    label="Copy prompt"
                    ariaLabel={activeMethod.followUpCopyAriaLabel}
                  />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Optional Environment Variables Table */}
        <RevealSection className="mt-10">
          <div className="overflow-hidden rounded-2xl border border-ink/[0.08] bg-canvas">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/[0.08] bg-white px-5 py-3.5">
              <p className="text-[14px] font-semibold text-ink">
                Optional{" "}
                <code className="font-mono text-[12.5px] text-accent">
                  .env
                </code>{" "}
                configuration
              </p>
              <span className="font-mono text-[11.5px] text-emerald-700">
                .pptx export works 100% offline without env vars
              </span>
            </div>
            <div className="overflow-x-auto">
              <table
                aria-label="Optional environment variables"
                className="w-full border-collapse text-left"
              >
                <thead>
                  <tr className="border-b border-ink/[0.08] bg-surface-subtle/60 text-[12px] font-semibold text-ink">
                    <th scope="col" className="px-5 py-3">
                      Variable
                    </th>
                    <th scope="col" className="px-5 py-3">
                      Used By
                    </th>
                    <th scope="col" className="px-5 py-3">
                      Behavior
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/[0.07] text-[13px]">
                  {OPTIONAL_ENV_VARS.map((row) => (
                    <tr key={row.name} className="bg-white/70">
                      <td className="whitespace-nowrap px-5 py-3 font-mono text-[12px] font-semibold text-ink">
                        {row.name}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 font-mono text-[12px] text-ink-secondary">
                        {row.requiredFor}
                      </td>
                      <td className="px-5 py-3 text-ink-secondary">
                        {row.note}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </RevealSection>
      </div>
    </section>
  );
}
