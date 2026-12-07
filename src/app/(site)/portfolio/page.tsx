import type { Metadata } from "next";
import { getPublishedPortfolio } from "@/lib/portfolio/queries";
import { PageHero } from "@/components/layout/PageHero";
import { CtaBand } from "@/components/layout/CtaBand";
import { PortfolioGrid } from "@/components/portfolio/PortfolioGrid";
import { Accent } from "@/components/ui/SectionHeading";

export const metadata: Metadata = {
  title: "Work",
  description: "Selected video, motion graphics and website projects.",
};

export default async function PortfolioPage() {
  const items = await getPublishedPortfolio();
  return (
    <>
      <PageHero eyebrow="Portfolio" title={<>Selected <Accent>work</Accent>.</>}
        intro="Brand films, reels, motion graphics and websites, each made to achieve a specific goal for the client." />
      <section className="container-page pb-12">
        {items.length ? (
          <PortfolioGrid items={items} />
        ) : (
          <p className="py-24 text-center text-muted">New work is coming soon.</p>
        )}
      </section>
      <CtaBand />
    </>
  );
}
