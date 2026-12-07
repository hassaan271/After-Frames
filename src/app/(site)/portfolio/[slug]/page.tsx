import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPortfolioItem, getPublishedPortfolio } from "@/lib/portfolio/queries";
import { coverImage } from "@/lib/portfolio/cover";
import { categoryLabel } from "@/lib/portfolio/categories";
import { parseVideoUrl } from "@/lib/video";
import { VideoPlayer } from "@/components/portfolio/VideoPlayer";
import { PortfolioCard } from "@/components/portfolio/PortfolioCard";
import { Cover } from "@/components/ui/Cover";
import { Eyebrow } from "@/components/ui/SectionHeading";
import { Arrow, buttonClass } from "@/components/ui/Button";
import { Reveal } from "@/components/motion/Reveal";
import { CtaBand } from "@/components/layout/CtaBand";

const PLACEHOLDER = "__placeholder__";

export async function generateStaticParams() {
  const items = await getPublishedPortfolio();
  return items.length ? items.map((i) => ({ slug: i.slug })) : [{ slug: PLACEHOLDER }];
}

export async function generateMetadata({ params }: PageProps<"/portfolio/[slug]">): Promise<Metadata> {
  const item = await getPortfolioItem((await params).slug);
  if (!item) return {};
  const image = coverImage(item);
  return {
    title: item.title,
    description: item.summary,
    openGraph: { title: item.title, description: item.summary, images: image && !image.endsWith(".svg") ? [image] : undefined },
  };
}

export default function ProjectPage(props: PageProps<"/portfolio/[slug]">) {
  return (
    <Suspense fallback={<div className="container-page min-h-screen pt-44" />}>
      <ProjectDetails params={props.params} />
    </Suspense>
  );
}

async function ProjectDetails({ params }: Pick<PageProps<"/portfolio/[slug]">, "params">) {
  const { slug } = await params;
  if (slug === PLACEHOLDER) notFound();
  const item = await getPortfolioItem(slug);
  if (!item) notFound();

  const video = parseVideoUrl(item.video_url);
  const poster = coverImage(item);
  const more = (await getPublishedPortfolio()).filter((i) => i.slug !== item.slug).slice(0, 2);

  return (
    <article>
      <header className="container-page pb-10 pt-32 md:pt-40">
        <Reveal>
          <Link href="/portfolio" className="text-sm text-muted transition-colors hover:text-fg">
            ← All work
          </Link>
          <Eyebrow className="mt-8">
            {categoryLabel(item.category)}
            {item.year ? ` · ${item.year}` : ""}
          </Eyebrow>
          <h1 className="mt-5 max-w-5xl font-display text-5xl font-bold leading-[0.95] tracking-tight text-balance sm:text-7xl md:text-8xl">
            {item.title}
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-muted md:text-xl">{item.summary}</p>
        </Reveal>
      </header>

      <Reveal className="container-page">
        {video ? (
          <VideoPlayer video={video} poster={poster} title={item.title} />
        ) : (
          <div className="relative aspect-video overflow-hidden rounded-2xl bg-surface">
            <Cover src={poster} alt={item.title} priority sizes="(min-width: 1280px) 1200px, 100vw" />
          </div>
        )}
      </Reveal>

      <section className="container-page grid gap-12 py-20 md:grid-cols-[1fr_2fr] md:py-28">
        <dl className="space-y-6 text-sm">
          {item.client_name && <Meta label="Client" value={item.client_name} />}
          <Meta label="Category" value={categoryLabel(item.category)} />
          {item.tags.length > 0 && <Meta label="Scope" value={item.tags.join(", ")} />}
          {item.live_url && (
            <div>
              <a href={item.live_url} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "mt-2")}>
                Visit live site <Arrow />
              </a>
            </div>
          )}
        </dl>

        <div className="space-y-14">
          <Reveal>
            <Eyebrow>The goal</Eyebrow>
            <p className="mt-4 font-display text-2xl font-medium leading-snug tracking-tight md:text-3xl">{item.goal}</p>
          </Reveal>
          <Reveal>
            <Eyebrow>The result</Eyebrow>
            <p className="mt-4 font-display text-2xl font-medium leading-snug tracking-tight md:text-3xl">{item.result}</p>
          </Reveal>
          {item.metrics.length > 0 && (
            <Reveal>
              <ul className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
                {item.metrics.map((m) => (
                  <li key={m.label} className="bg-bg p-6">
                    <p className="font-display text-4xl font-bold tracking-tight text-accent">{m.value}</p>
                    <p className="mt-2 text-sm text-muted">{m.label}</p>
                  </li>
                ))}
              </ul>
            </Reveal>
          )}
        </div>
      </section>

      {item.gallery.length > 0 && (
        <section className="container-page grid gap-6 pb-20 md:grid-cols-2">
          {item.gallery.map((src, i) => (
            <Reveal key={src} delay={i * 0.06} className={i === 0 && item.gallery.length % 2 ? "md:col-span-2" : ""}>
              <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-surface">
                <Cover src={src} alt={`${item.title}: image ${i + 1}`} sizes="(min-width: 768px) 50vw, 100vw" />
              </div>
            </Reveal>
          ))}
        </section>
      )}

      {more.length > 0 && (
        <section className="container-page border-t border-line pt-20">
          <Eyebrow>More work</Eyebrow>
          <div className="mt-10 grid gap-x-6 gap-y-12 md:grid-cols-2">
            {more.map((m) => (
              <PortfolioCard key={m.id} item={m} categoryLabel={categoryLabel(m.category)} />
            ))}
          </div>
        </section>
      )}

      <CtaBand />
    </article>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-t border-line pt-4">
      <dt className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">{label}</dt>
      <dd className="mt-1.5 text-base">{value}</dd>
    </div>
  );
}
