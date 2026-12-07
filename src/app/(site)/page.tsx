import Link from "next/link";
import { siteConfig } from "@config";
import { getFeaturedPortfolio } from "@/lib/portfolio/queries";
import { categoryLabel } from "@/lib/portfolio/categories";
import { PortfolioCard } from "@/components/portfolio/PortfolioCard";
import { ButtonLink, Arrow } from "@/components/ui/Button";
import { Accent, Eyebrow, SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/motion/Reveal";
import { CtaBand } from "@/components/layout/CtaBand";

const PROCESS = [
  { step: "01", title: "Brief", text: "A 20-minute call to understand your goal, audience and deadline. You get a clear quote the same week." },
  { step: "02", title: "Shape", text: "Script, moodboard or wireframe first, so you approve the direction before we start production." },
  { step: "03", title: "Make", text: "Editing, motion and build, shared on a private review link with timestamped feedback." },
  { step: "04", title: "Launch", text: "Final files for every platform, or your website live, plus a check-in once the results come in." },
];

export default async function HomePage() {
  const featured = await getFeaturedPortfolio(4);
  const [lead, ...rest] = featured;
  const marquee = siteConfig.services.flatMap((s) => s.offerings);

  return (
    <>
      {/* Hero */}
      <section className="grain relative flex min-h-[100svh] items-end overflow-hidden pb-16 pt-32 md:pb-24">
        <div aria-hidden className="pointer-events-none absolute -right-40 top-10 size-[42rem] rounded-full bg-accent/15 blur-[140px]" />
        <div aria-hidden className="pointer-events-none absolute -left-60 bottom-0 size-[36rem] rounded-full bg-highlight/10 blur-[140px]" />
        <div className="container-page relative">
          <Reveal>
            <p className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.3em] text-muted">
              <span className="size-2 rounded-full bg-accent animate-rec" /> Rec · Video &amp; Web studio
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <h1 className="mt-6 font-display text-[clamp(3.25rem,11vw,10.5rem)] font-extrabold leading-[0.88] tracking-[-0.04em]">
              We make brands
              <br />
              <Accent>impossible</Accent> to
              <br />
              scroll past.
            </h1>
          </Reveal>
          <Reveal delay={0.2} className="mt-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <p className="max-w-md text-lg text-muted md:text-xl">{siteConfig.tagline} For businesses in India and around the world.</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/contact" arrow className="py-4">Start a project</ButtonLink>
              <ButtonLink href="/portfolio" variant="outline" className="py-4">See our work</ButtonLink>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Marquee */}
      <div className="overflow-hidden border-y border-line py-5" aria-hidden>
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap">
          {[...marquee, ...marquee].map((item, i) => (
            <span key={i} className="flex items-center gap-10 font-display text-2xl font-semibold tracking-tight text-muted md:text-3xl">
              {item} <span className="size-2 rounded-full bg-accent" />
            </span>
          ))}
        </div>
      </div>

      {/* Featured work */}
      {lead && (
        <section className="container-page py-24 md:py-32">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading eyebrow="Selected work" title={<>Work that <Accent>moves</Accent> numbers.</>} />
            <Link href="/portfolio" className="group inline-flex items-center gap-2 font-semibold hover:text-accent">
              All projects <Arrow />
            </Link>
          </div>
          <div className="mt-14 grid gap-x-6 gap-y-14 md:grid-cols-2">
            <Reveal className="md:col-span-2">
              <PortfolioCard item={lead} categoryLabel={categoryLabel(lead.category)} size="large" priority />
            </Reveal>
            {rest.map((item, i) => (
              <Reveal key={item.id} delay={0.08 * i} className={rest.length === 3 && i === 2 ? "md:col-span-2" : ""}>
                <PortfolioCard item={item} categoryLabel={categoryLabel(item.category)} size={rest.length === 3 && i === 2 ? "large" : "default"} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Services */}
      <section className="border-t border-line py-24 md:py-32">
        <div className="container-page">
          <SectionHeading eyebrow="What we do" title={<>Two crafts. <Accent>One</Accent> studio.</>}
            intro="Most growing businesses need both: content that gets attention, and a website that turns that attention into enquiries." />
          <div className="mt-14 grid gap-6 md:grid-cols-2">
            {siteConfig.services.map((s, i) => (
              <Reveal key={s.key} delay={i * 0.1}>
                <Link href={`/services/${s.key}`}
                  className="group flex h-full flex-col rounded-3xl border border-line bg-surface p-8 transition-colors duration-500 hover:border-accent/60 md:p-10">
                  <span className="font-display text-sm font-semibold tabular-nums text-muted">0{i + 1}</span>
                  <h3 className="mt-8 font-display text-5xl font-bold tracking-tight md:text-6xl">{s.title}</h3>
                  <p className="mt-4 max-w-md text-lg text-muted">{s.summary}</p>
                  <ul className="mt-8 flex flex-wrap gap-2">
                    {s.offerings.slice(0, 4).map((o) => (
                      <li key={o} className="rounded-full border border-line px-3 py-1 text-sm text-muted">{o}</li>
                    ))}
                  </ul>
                  <span className="mt-auto inline-flex items-center gap-2 pt-10 font-semibold group-hover:text-accent">
                    Explore {s.title.toLowerCase()} <Arrow />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="container-page py-24 md:py-32">
        <SectionHeading eyebrow="How we work" title={<>Simple process. <Accent>No</Accent> surprises.</>} />
        <ol className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS.map((p, i) => (
            <Reveal as="li" key={p.step} delay={i * 0.08} className="bg-bg p-8">
              <span className="font-serif text-5xl italic text-accent">{p.step}</span>
              <h3 className="mt-6 font-display text-2xl font-semibold">{p.title}</h3>
              <p className="mt-3 text-muted">{p.text}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Markets */}
      <section className="container-page pb-8">
        <Reveal className="flex flex-col items-start justify-between gap-6 border-y border-line py-10 md:flex-row md:items-center">
          <Eyebrow>Trusted by businesses in</Eyebrow>
          <p className="font-display text-2xl font-semibold tracking-tight text-muted md:text-3xl">
            India · United States · United Kingdom · Europe
          </p>
        </Reveal>
      </section>

      <CtaBand />
    </>
  );
}
