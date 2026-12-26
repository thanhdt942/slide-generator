"use client";

import { Terminal } from "lucide-react";
import {
  INSTALL_HEADER,
  INSTALL_STEPS,
  OPTIONAL_ENV_VARS,
} from "@/content/install";
import { CopyButton } from "@/components/ui/CopyButton";
import { RevealSection } from "@/components/ui/MotionPrimitives";

export function InstallSection() {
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

        {/* 3 Numbered Install Cards */}
        <div className="mt-12 space-y-5">
          {INSTALL_STEPS.map((step) => (
            <RevealSection key={step.number}>
              <div className="rounded-[22px] border border-ink/[0.08] bg-canvas p-5 shadow-card sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="max-w-[680px]">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[13px] font-bold text-accent">
                        {step.number}
                      </span>
                      <h3 className="font-display text-[19px] font-bold tracking-[-0.02em] text-ink">
                        {step.title}
                      </h3>
                    </div>
                    <p className="mt-2 text-[14.5px] leading-[1.6] text-ink-secondary">
                      {step.description}
                    </p>
                  </div>
                  <span className="rounded-full border border-ink/[0.09] bg-white px-3 py-1 font-mono text-[11px] font-medium text-ink-muted">
                    {step.hint}
                  </span>
                </div>

                <div className="mt-4 overflow-hidden rounded-xl bg-[#141519] text-white">
                  <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#A1A6B3]">
                      <Terminal className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                      <span>bash</span>
                    </span>
                    <CopyButton
                      text={step.command}
                      variant="dark"
                      label="Copy"
                      ariaLabel={`Copy Step ${step.number} ${step.title} commands`}
                    />
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-[12px] leading-[1.65] text-[#E4E4E7]">
                    <code>{step.command}</code>
                  </pre>
                </div>
              </div>
            </RevealSection>
          ))}
        </div>

        {/* Optional Environment Variables Table */}
        <RevealSection className="mt-10">
          <div className="overflow-hidden rounded-2xl border border-ink/[0.08] bg-canvas">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/[0.08] bg-white px-5 py-3.5">
              <p className="text-[14px] font-semibold text-ink">
                Optional <code className="font-mono text-[12.5px] text-accent">.env</code> configuration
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
                    <th scope="col" className="px-5 py-3">Variable</th>
                    <th scope="col" className="px-5 py-3">Used By</th>
                    <th scope="col" className="px-5 py-3">Behavior</th>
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
                      <td className="px-5 py-3 text-ink-secondary">{row.note}</td>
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
