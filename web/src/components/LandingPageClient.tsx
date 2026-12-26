"use client";

import { useCallback, useRef, useState } from "react";
import type { PresentationType, VisualStyleId } from "@/lib/generation/types";
import { Navbar } from "@/components/sections/Navbar";
import { HeroSection } from "@/components/sections/HeroSection";
import { HowItWorksSection } from "@/components/sections/HowItWorksSection";
import { CapabilitiesSection } from "@/components/sections/CapabilitiesSection";
import { ShowcaseSection } from "@/components/sections/ShowcaseSection";
import {
  InteractiveDemoSection,
  type DemoIncomingTrigger,
} from "@/components/sections/InteractiveDemoSection";
import { InstallSection } from "@/components/sections/InstallSection";
import { FaqSection } from "@/components/sections/FaqSection";
import { FinalCtaSection } from "@/components/sections/FinalCtaSection";
import { Footer } from "@/components/sections/Footer";

export function LandingPageClient() {
  const demoTopicInputRef = useRef<HTMLTextAreaElement | null>(null);
  const triggerSeqRef = useRef(0);
  const [demoTrigger, setDemoTrigger] = useState<DemoIncomingTrigger | null>(
    null
  );

  const scrollToSection = useCallback((sectionId: string, focusDemoInput = false) => {
    const el = document.getElementById(sectionId);
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    el?.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "start",
    });
    if (focusDemoInput) {
      window.setTimeout(
        () => {
          demoTopicInputRef.current?.focus({ preventScroll: true });
        },
        prefersReduced ? 0 : 360
      );
    }
  }, []);

  const handleHeroSubmit = useCallback(
    (payload: {
      readonly prompt: string;
      readonly presentationType?: PresentationType;
      readonly visualStyle?: VisualStyleId;
    }) => {
      setDemoTrigger({
        id: ++triggerSeqRef.current,
        prompt: payload.prompt,
        presentationType: payload.presentationType,
        visualStyle: payload.visualStyle,
        autoRun: true,
      });
      scrollToSection("demo", false);
    },
    [scrollToSection]
  );

  const handleTryShowcaseStyle = useCallback(
    (payload: {
      readonly prompt: string;
      readonly presentationType: PresentationType;
      readonly visualStyle: VisualStyleId;
    }) => {
      setDemoTrigger({
        id: ++triggerSeqRef.current,
        prompt: payload.prompt,
        presentationType: payload.presentationType,
        visualStyle: payload.visualStyle,
        autoRun: true,
      });
      scrollToSection("demo", false);
    },
    [scrollToSection]
  );

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <Navbar onInstallClick={() => scrollToSection("install")} />

      <main id="main-content">
        <HeroSection onSubmitPrompt={handleHeroSubmit} />
        <HowItWorksSection />
        <CapabilitiesSection />
        <ShowcaseSection onTryStyleInDemo={handleTryShowcaseStyle} />
        <InteractiveDemoSection
          incomingTrigger={demoTrigger}
          topicInputRef={demoTopicInputRef}
        />
        <InstallSection />
        <FaqSection />
        <FinalCtaSection onInstallClick={() => scrollToSection("install")} />
      </main>

      <Footer />
    </div>
  );
}
