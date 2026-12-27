"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";
import { HERO_CONTENT, NAV_ITEMS, SITE_BRAND } from "@/content/site";
import { LogoMark } from "@/components/ui/LogoMark";

interface NavbarProps {
  readonly onInstallClick: () => void;
}

export function Navbar({ onInstallClick }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileToggleRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        window.requestAnimationFrame(() => {
          mobileToggleRef.current?.focus();
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const handleCtaClick = () => {
    setMobileOpen(false);
    onInstallClick();
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-200 ${
        scrolled
          ? "border-b border-ink/[0.08] bg-canvas/90 backdrop-blur-md"
          : "border-b border-transparent bg-canvas/75 backdrop-blur-sm"
      }`}
    >
      <div className="mx-auto flex h-18 max-w-[1176px] items-center justify-between gap-3 px-5 sm:px-6 lg:px-8">
        {/* Left: Official Slide Generator Brand */}
        <a
          href="#top"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg py-1 text-ink transition-opacity hover:opacity-85"
        >
          <LogoMark className="h-8 w-8 shrink-0" />
          <span className="font-display text-[16px] font-bold tracking-[-0.025em] lg:text-[17px]">
            {SITE_BRAND.name}
          </span>
          <span className="hidden rounded-full border border-accent/20 bg-accent-soft px-2 py-0.5 font-mono text-[10.5px] font-semibold text-accent xl:inline-block">
            {SITE_BRAND.badge}
          </span>
        </a>

        {/* Center: Floating pill nav (desktop lg+) */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-full border border-ink/[0.08] bg-white/95 px-2 py-1.5 shadow-[0_1px_2px_rgba(20,21,25,0.04)] lg:flex"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap rounded-full px-3 py-1.5 text-[13.5px] font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right: GitHub + Primary CTA + Mobile trigger */}
        <div className="flex shrink-0 items-center gap-2">
          <a
            href={SITE_BRAND.repositoryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-ink/[0.1] bg-white px-3 py-2 text-[13px] font-medium text-ink-secondary transition-colors hover:border-ink/25 hover:text-ink lg:inline-flex"
          >
            <span>GitHub</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={handleCtaClick}
            className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-accent sm:inline-flex lg:px-4 lg:text-[13.5px]"
          >
            <span>{HERO_CONTENT.navCtaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>

          <button
            ref={mobileToggleRef}
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls={mobileOpen ? "mobile-navigation" : undefined}
            aria-label={
              mobileOpen ? "Close navigation menu" : "Open navigation menu"
            }
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ink/[0.1] bg-white text-ink transition-colors hover:bg-surface-subtle lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            ) : (
              <Menu className="h-4.5 w-4.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Navigation Drawer */}
      {mobileOpen ? (
        <div
          id="mobile-navigation"
          className="border-t border-ink/[0.08] bg-white px-5 py-4 shadow-card lg:hidden"
        >
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-[15px] font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
              >
                {item.label}
              </a>
            ))}
            <a
              href={SITE_BRAND.repositoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between rounded-xl px-3 py-2.5 text-[15px] font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
            >
              <span>GitHub Repository</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={handleCtaClick}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-[15px] font-medium text-white transition-colors hover:bg-accent-hover"
            >
              <span>{HERO_CONTENT.navCtaLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
