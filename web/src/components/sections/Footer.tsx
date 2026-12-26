import { ArrowUpRight } from "lucide-react";
import { FOOTER_CONTENT, SITE_BRAND } from "@/content/site";
import { LogoMark } from "@/components/ui/LogoMark";

export function Footer() {
  return (
    <footer className="border-t border-ink/[0.08] bg-white">
      <div className="mx-auto max-w-[1176px] px-5 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand & Skill Overview */}
          <div className="md:col-span-5">
            <a href="#top" className="inline-flex items-center gap-2.5 text-ink">
              <LogoMark className="h-8 w-8" />
              <span className="font-display text-[17px] font-bold tracking-[-0.025em]">
                {SITE_BRAND.name}
              </span>
              <span className="rounded-full border border-accent/20 bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-accent">
                {SITE_BRAND.skillSlug}
              </span>
            </a>
            <p className="mt-3.5 max-w-[360px] text-[14px] font-medium leading-[1.6] text-ink">
              {SITE_BRAND.tagline}
            </p>
            <p className="mt-2 max-w-[380px] text-[13px] leading-[1.6] text-ink-secondary">
              {SITE_BRAND.description}
            </p>
          </div>

          {/* Page Navigation */}
          <div className="md:col-span-3">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
              Sections
            </p>
            <ul className="mt-3.5 space-y-2.5">
              {FOOTER_CONTENT.navigation.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-[14px] text-ink-secondary transition-colors hover:text-ink"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Documentation & Source */}
          <div className="md:col-span-4">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
              Skill Documentation
            </p>
            <ul className="mt-3.5 space-y-2.5">
              {FOOTER_CONTENT.docsLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[14px] text-ink-secondary transition-colors hover:text-ink"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-ink/[0.08] pt-6 text-[12.5px] text-ink-muted sm:flex-row sm:items-center">
          <p>
            © {SITE_BRAND.copyrightYear} {SITE_BRAND.name} ({SITE_BRAND.skillSlug} Agent Skill).
          </p>
          <p>HTML/CSS 1280×720 · Playwright 2× QA · Offline .pptx &amp; Google Slides</p>
        </div>
      </div>
    </footer>
  );
}
