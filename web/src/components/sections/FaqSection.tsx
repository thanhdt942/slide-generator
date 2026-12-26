"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { FAQ_HEADER, FAQ_ITEMS } from "@/content/faq";
import { RevealSection } from "@/components/ui/MotionPrimitives";

export function FaqSection() {
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(
    () => new Set([FAQ_ITEMS[0].id])
  );

  const toggleItem = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <section
      id="faq"
      className="scroll-mt-20 border-t border-ink/[0.07] bg-white py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1176px] px-5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Sticky Column (MyClaw asymmetric FAQ layout) */}
          <RevealSection className="lg:col-span-4 lg:sticky lg:top-28 lg:self-start">
            <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.12em] text-accent">
              {FAQ_HEADER.eyebrow}
            </p>
            <h2 className="mt-3 font-display text-[2rem] leading-[1.08] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.5rem]">
              {FAQ_HEADER.headline}
            </h2>
            <p className="mt-3 text-[15.5px] leading-[1.6] text-ink-secondary">
              {FAQ_HEADER.subheadline}
            </p>
          </RevealSection>

          {/* Right Hairline Accordion */}
          <div className="divide-y divide-ink/[0.09] border-y border-ink/[0.09] lg:col-span-8">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openIds.has(item.id);
              const panelId = `faq-panel-${item.id}`;
              const triggerId = `faq-trigger-${item.id}`;
              return (
                <div key={item.id} className="py-5 sm:py-6">
                  <h3>
                    <button
                      id={triggerId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleItem(item.id)}
                      className="flex w-full items-center justify-between gap-6 text-left focus-visible:rounded-lg"
                    >
                      <span className="font-display text-[17.5px] leading-[1.35] font-bold tracking-[-0.015em] text-ink sm:text-[19px]">
                        {item.question}
                      </span>
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isOpen
                            ? "border-accent/30 bg-accent-soft text-accent"
                            : "border-ink/[0.12] bg-canvas text-ink-secondary"
                        }`}
                        aria-hidden="true"
                      >
                        {isOpen ? (
                          <Minus className="h-4 w-4" />
                        ) : (
                          <Plus className="h-4 w-4" />
                        )}
                      </span>
                    </button>
                  </h3>

                  {isOpen ? (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      className="mt-3.5 pr-10 text-[15px] leading-[1.68] text-ink-secondary"
                    >
                      {item.answer}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
