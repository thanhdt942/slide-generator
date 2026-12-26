import { ArrowUpRight } from "lucide-react";
import { FOOTER_CONTENT, SITE_BRAND } from "@/content/site";
import { LogoMark } from "@/components/ui/LogoMark";

export function Footer() {
  return (
    <footer className="border-t border-ink/[0.08] bg-white">
      <div className="mx-auto max-w-[1176px] px-5 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand & Truthful Product Info */}
          <div className="md:col-span-5">
            <a href="#top" className="inline-flex items-center gap-2.5 text-ink">
              <LogoMark className="h-7 w-7" />
              <span className="font-display text-[17px] font-bold tracking-[-0.025em]">
                {SITE_BRAND.name}
              </span>
            </a>
            <p className="mt-3.5 max-w-[340px] text-[14px] leading-[1.6] text-ink-secondary">
              {SITE_BRAND.tagline}
            </p>
            <p className="mt-2.5 max-w-[360px] text-[12.5px] leading-[1.55] text-ink-muted">
              {SITE_BRAND.skillAttribution}
            </p>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
              Navigation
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

          {/* Product & Contact */}
          <div className="md:col-span-4">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
              Skill & Contact
            </p>
            <ul className="mt-3.5 space-y-2.5">
              {FOOTER_CONTENT.productLinks.map((link) => (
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
              <li>
                <a
                  href={SITE_BRAND.contactHref}
                  className="text-[14px] text-ink-secondary transition-colors hover:text-ink"
                >
                  {SITE_BRAND.contactLabel}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-ink/[0.08] pt-6 text-[12.5px] text-ink-muted sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {SITE_BRAND.name}. Built on the Slide Generator skill.</p>
          <p>16:9 HTML/CSS · Visual QA · Editable .pptx & Google Slides</p>
        </div>
      </div>
    </footer>
  );
}
