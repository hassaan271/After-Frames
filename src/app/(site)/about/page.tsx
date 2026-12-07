import type { Metadata } from "next";
import { siteConfig } from "@config";
import { PageHero } from "@/components/layout/PageHero";
import { CtaBand } from "@/components/layout/CtaBand";
import { Accent, SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/motion/Reveal";

export const metadata: Metadata = {
  title: "About",
  description: `About ${siteConfig.name}, a video and web studio.`,
};

const VALUES = [
  { title: "Story first", text: "Every cut, frame and page has a job to do. We start from what your audience needs to feel, then design backwards." },
  { title: "Fast, not rushed", text: "Clear timelines, organised review rounds and quick replies on WhatsApp. You always know where your project stands." },
  { title: "Built to perform", text: "We measure success by views, enquiries and sales, and we design for mobile first because that's where your customers are." },
  { title: "Local and global", text: "We work with local businesses across India and with brands in the US, UK and EU, across time zones and in your currency." },
];

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow="About" title={<>A small studio for <Accent>ambitious</Accent> brands.</>}
        intro={`${siteConfig.name} is a team of editors, motion designers and web developers. We help new and growing businesses look as good as they really are, on screen and online.`} />

      <section className="container-page grid gap-12 border-t border-line py-24 md:grid-cols-2">
        <SectionHeading eyebrow="Why the name" title={<>What happens <Accent>after</Accent> the frame.</>} />
        <Reveal className="space-y-5 text-lg text-muted">
          <p>A good frame catches the eye. What matters is what happens after it: the viewer stops scrolling, watches to the end, clicks, books or buys.</p>
          <p>That is what we design for. Videos are edited for retention, motion graphics explain your product quickly, and websites turn interest into enquiries.</p>
        </Reveal>
      </section>

      <section className="container-page pb-12">
        <ul className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2">
          {VALUES.map((v, i) => (
            <Reveal as="li" key={v.title} delay={i * 0.06} className="bg-bg p-8 md:p-10">
              <h3 className="font-display text-3xl font-semibold tracking-tight">{v.title}</h3>
              <p className="mt-3 text-muted">{v.text}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      <CtaBand />
    </>
  );
}
