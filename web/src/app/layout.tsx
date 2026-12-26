import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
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
  title: "SlideFlow AI — Turn your ideas into stunning slides",
  description:
    "Describe your topic. SlideFlow AI researches, structures your narrative, designs every 16:9 slide with visual QA, and exports editable PowerPoint and Google Slides.",
  keywords: [
    "AI slide generator",
    "AI presentation maker",
    "pitch deck generator",
    "editable PowerPoint export",
    "Google Slides AI",
    "SlideFlow AI",
  ],
  openGraph: {
    title: "SlideFlow AI — Turn your ideas into stunning slides",
    description:
      "Transform a rough idea or source material into a clear story and a professionally designed, editable presentation.",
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
