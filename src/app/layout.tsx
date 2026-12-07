import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { Bricolage_Grotesque, Inter, Instrument_Serif } from "next/font/google";
import { siteConfig } from "@config";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display" });
const body = Inter({ subsets: ["latin"], variable: "--font-body" });
const accent = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-accent",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: `${siteConfig.name} | Video & Websites`, template: `%s | ${siteConfig.name}` },
  description: siteConfig.description,
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    title: siteConfig.name,
    description: siteConfig.description,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: siteConfig.colors.background,
};

/** site.config colours → CSS variables consumed by Tailwind (see globals.css). */
const c = siteConfig.colors;
const brandVars = {
  "--brand-background": c.background,
  "--brand-surface": c.surface,
  "--brand-surface-raised": c.surfaceRaised,
  "--brand-border": c.border,
  "--brand-foreground": c.foreground,
  "--brand-muted": c.muted,
  "--brand-accent": c.accent,
  "--brand-accent-hover": c.accentHover,
  "--brand-accent-foreground": c.accentForeground,
  "--brand-highlight": c.highlight,
} as CSSProperties;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      style={brandVars}
      className={`${display.variable} ${body.variable} ${accent.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
