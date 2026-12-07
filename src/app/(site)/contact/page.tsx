import type { Metadata } from "next";
import { Suspense } from "react";
import { siteConfig } from "@config";
import { PageHero } from "@/components/layout/PageHero";
import { EnquiryForm } from "@/components/enquiry/EnquiryForm";
import { Accent, Eyebrow } from "@/components/ui/SectionHeading";
import { whatsappLink } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Contact",
  description: "Tell us about your project and get a quote within one working day.",
};

export default function ContactPage(props: PageProps<"/contact">) {
  return (
    <>
      <PageHero eyebrow="Start a project" title={<>Let&apos;s make something <Accent>worth</Accent> watching.</>}
        intro="Share a few details and we'll reply within one working day with ideas, a timeline and a clear quote." />
      <section className="container-page grid gap-16 pb-28 lg:grid-cols-[1.6fr_1fr]">
        <Suspense fallback={<EnquiryForm />}>
          <FormWithService searchParams={props.searchParams} />
        </Suspense>
        <aside className="space-y-10 lg:pt-2">
          <div>
            <Eyebrow>Email</Eyebrow>
            <a href={`mailto:${siteConfig.contact.email}`} className="mt-3 block font-display text-2xl font-semibold hover:text-accent">
              {siteConfig.contact.email}
            </a>
          </div>
          <div>
            <Eyebrow>WhatsApp</Eyebrow>
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="mt-3 block font-display text-2xl font-semibold hover:text-accent">
              Message us
            </a>
          </div>
          <div>
            <Eyebrow>Based in</Eyebrow>
            <p className="mt-3 font-display text-2xl font-semibold">{siteConfig.contact.location}</p>
          </div>
          <p className="border-t border-line pt-6 text-sm text-muted">
            We work with clients in India (INR) and internationally (USD, GBP, EUR). The budget ranges in the form are shown in both rupees and dollars.
          </p>
        </aside>
      </section>
    </>
  );
}

/** Pre-selects the service when arriving from a service page (?service=websites). */
async function FormWithService({ searchParams }: Pick<PageProps<"/contact">, "searchParams">) {
  const raw = (await searchParams).service;
  const key = typeof raw === "string" ? raw : undefined;
  const valid = siteConfig.enquiryServices.some((s) => s.key === key) ? key : undefined;
  return <EnquiryForm defaultService={valid} />;
}
