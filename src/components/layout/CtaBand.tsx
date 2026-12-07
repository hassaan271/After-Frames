import { ButtonLink } from "@/components/ui/Button";
import { Accent } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/motion/Reveal";
import { whatsappLink } from "@/lib/contact";

export function CtaBand() {
  return (
    <section className="container-page py-24 md:py-32">
      <Reveal className="grain relative overflow-hidden rounded-[2rem] border border-line bg-surface px-6 py-16 text-center sm:px-12 md:py-24">
        <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-accent/20 blur-[120px]" />
        <h2 className="relative mx-auto max-w-4xl font-display text-4xl font-bold leading-[1] tracking-tight text-balance sm:text-6xl md:text-7xl">
          Got a story worth <Accent>telling?</Accent>
        </h2>
        <p className="relative mx-auto mt-6 max-w-xl text-lg text-muted">
          Tell us what you&apos;re building. We&apos;ll come back with ideas, a timeline and a clear quote, usually within a day.
        </p>
        <div className="relative mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="/contact" arrow>Start a project</ButtonLink>
          <a href={whatsappLink()} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-line px-6 py-3 text-sm font-semibold transition-colors hover:border-fg">
            Chat on WhatsApp
          </a>
        </div>
      </Reveal>
    </section>
  );
}
