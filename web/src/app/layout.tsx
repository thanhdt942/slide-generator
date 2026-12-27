import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { SITE_BRAND } from "@/content/site";
import { withBasePath } from "@/lib/asset-path";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Slide Generator — Agent Skill for Visually Verified Editable Slides",
  icons: {
    icon: withBasePath(SITE_BRAND.logoSrc),
  },
  description:
    "Design in HTML/CSS. Verify in Playwright. Ship editable slides. An open Agent Skill that turns prompts and documents into 16:9 HTML/CSS decks and compiles native PowerPoint (.pptx) or Google Slides.",
  keywords: [
    "slide-generator",
    "Agent Skill",
    "AI slide generator",
    "Playwright visual QA",
    "HTML to PPTX",
    "editable PowerPoint",
    "Google Slides API",
  ],
  openGraph: {
    title: "Slide Generator — Agent Skill for Visually Verified Editable Slides",
    description:
      "Design in HTML/CSS, verify at 2x Retina in Playwright, and compile every element into natively editable PowerPoint (.pptx) or Google Slides.",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#FAF9F7",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-canvas text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
