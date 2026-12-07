import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteConfig } from "@config";
import { getPublishedPortfolio } from "@/lib/portfolio/queries";
import { categoryLabel } from "@/lib/portfolio/categories";
import { PageHero } from "@/components/layout/PageHero";
import { CtaBand } from "@/components/layout/CtaBand";
import { PortfolioCard } from "@/components/portfolio/PortfolioCard";
import { Accent, SectionHeading } from "@/components/ui/SectionHeading";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/motion/Reveal";

const findService = (key: string) => siteConfig.services.find((s) => s.key === key);

export function generateStaticParams() {
  return siteConfig.services.map((s) => ({ service: s.key }));
}

export async function generateMetadata({ params }: PageProps<"/services/[service]">): Promise<Metadata> {
  const service = findService((await params).service);
  return service ? { title: `${service.title} services`, description: service.summary } : {};
}

export default async function ServicePage({ params }: PageProps<"/services/[service]">) {
  const service = findService((await params).service);
  if (!service) notFound();

  const categories: readonly string[] = service.portfolioCategories;
  const work = (await getPublishedPortfolio()).filter((i) => categories.includes(i.category)).slice(0, 4);

  return (
    <>
      <PageHero eyebrow={`Services / ${service.title}`} title={service.headline} intro={service.summary} />

      <section className="container-page pb-20">
        <ul className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {service.offerings.map((o, i) => (
            <Reveal as="li" key={o} delay={i * 0.05} className="bg-bg p-8">
              <span className="font-serif text-3xl italic text-accent">{String(i + 1).padStart(2, "0")}</span>
              <p className="mt-4 font-display text-xl font-semibold">{o}</p>
            </Reveal>
          ))}
        </ul>
        <div className="mt-10">
          <ButtonLink href={`/contact?service=${service.key}`} arrow>
            Get a quote for {service.title.toLowerCase()}
          </ButtonLink>
        </div>
      </section>

      {work.length > 0 && (
        <section className="container-page border-t border-line py-24">
          <SectionHeading eyebrow="Recent work" title={<>{service.title} <Accent>projects</Accent>.</>} />
          <div className="mt-12 grid gap-x-6 gap-y-12 md:grid-cols-2">
            {work.map((item) => (
              <Reveal key={item.id}>
                <PortfolioCard item={item} categoryLabel={categoryLabel(item.category)} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <CtaBand />
    </>
  );
}
