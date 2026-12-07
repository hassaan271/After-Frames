import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@config";
import { PageHero } from "@/components/layout/PageHero";
import { CtaBand } from "@/components/layout/CtaBand";
import { Accent } from "@/components/ui/SectionHeading";
import { Arrow } from "@/components/ui/Button";
import { Reveal } from "@/components/motion/Reveal";

export const metadata: Metadata = {
  title: "Services",
  description: "Video editing, motion graphics and websites for growing businesses.",
};

export default function ServicesPage() {
  return (
    <>
      <PageHero eyebrow="Services" title={<>What we <Accent>make</Accent>.</>}
        intro="Choose one service or combine them. Many clients start with a website and then add monthly video content." />
      <section className="container-page space-y-6 pb-12">
        {siteConfig.services.map((s, i) => (
          <Reveal key={s.key}>
            <Link href={`/services/${s.key}`}
              className="group grid gap-8 rounded-3xl border border-line bg-surface p-8 transition-colors duration-500 hover:border-accent/60 md:grid-cols-[1fr_1.2fr] md:p-12">
              <div>
                <span className="font-display text-sm tabular-nums text-muted">0{i + 1}</span>
                <h2 className="mt-4 font-display text-6xl font-bold tracking-tight md:text-7xl">{s.title}</h2>
                <p className="mt-4 text-lg text-muted">{s.headline}</p>
                <span className="mt-8 inline-flex items-center gap-2 font-semibold group-hover:text-accent">
                  View details <Arrow />
                </span>
              </div>
              <ul className="grid content-start gap-3 sm:grid-cols-2">
                {s.offerings.map((o) => (
                  <li key={o} className="flex items-start gap-3 border-t border-line pt-3">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                    {o}
                  </li>
                ))}
              </ul>
            </Link>
          </Reveal>
        ))}
      </section>
      <CtaBand />
    </>
  );
}
