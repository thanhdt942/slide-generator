"use client";

import { ArrowRight, ArrowUpRight } from "lucide-react";
import { FINAL_CTA_CONTENT, SITE_BRAND } from "@/content/site";
import { RevealSection } from "@/components/ui/MotionPrimitives";

interface FinalCtaSectionProps {
  readonly onInstallClick: () => void;
}

export function FinalCtaSection({ onInstallClick }: FinalCtaSectionProps) {
  return (
    <section className="border-t border-ink/[0.07] bg-canvas py-20 sm:py-28">
      <div className="mx-auto max-w-[1176px] px-5 sm:px-6 lg:px-8">
        <RevealSection>
          <div className="relative overflow-hidden rounded-[28px] bg-[#141519] px-6 py-16 text-center text-white shadow-studio sm:px-12 sm:py-22">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-64 max-w-[540px] rounded-full bg-accent/25 blur-3xl"
            />

            <div className="relative mx-auto max-w-[680px]">
              <h2 className="font-display text-[2rem] leading-[1.06] font-extrabold tracking-[-0.032em] text-white sm:text-[3rem]">
                {FINAL_CTA_CONTENT.headline}
              </h2>
              <p className="mt-4 text-[16px] leading-[1.6] text-[#B6B9C5] sm:text-[18px]">
                {FINAL_CTA_CONTENT.supportingCopy}
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onInstallClick}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-[15px] font-semibold text-ink shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)] transition-all hover:bg-accent-soft hover:text-accent-hover active:scale-[0.99]"
                >
                  <span>{FINAL_CTA_CONTENT.primaryCtaLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <a
                  href={SITE_BRAND.repositoryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-6 py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-white/15"
                >
                  <span>{FINAL_CTA_CONTENT.secondaryCtaLabel}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </RevealSection>
      </div>
    </section>
  );
}
