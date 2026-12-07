import type { ReactNode } from "react";
import { Eyebrow } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/motion/Reveal";

export function PageHero({ eyebrow, title, intro }: { eyebrow: string; title: ReactNode; intro?: ReactNode }) {
  return (
    <section className="container-page pb-12 pt-32 md:pb-20 md:pt-44">
      <Reveal>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-5 max-w-5xl font-display text-5xl font-bold leading-[0.95] tracking-tight text-balance sm:text-7xl md:text-8xl">
          {title}
        </h1>
        {intro && <p className="mt-6 max-w-2xl text-lg text-muted text-pretty md:text-xl">{intro}</p>}
      </Reveal>
    </section>
  );
}
