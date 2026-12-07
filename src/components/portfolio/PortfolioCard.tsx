"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Cover } from "@/components/ui/Cover";
import { coverImage } from "@/lib/portfolio/cover";
import type { PortfolioItem } from "@/lib/portfolio/types";
import { parseVideoUrl, previewEmbedUrl } from "@/lib/video";
import { cn } from "@/lib/utils";

const HOVER_DELAY_MS = 350;

/**
 * Portfolio card. On devices with a real pointer, hovering for a moment
 * swaps the thumbnail for a muted, looping preview of the YouTube/Vimeo video.
 */
export function PortfolioCard({
  item,
  categoryLabel,
  priority,
  size = "default",
}: {
  item: PortfolioItem;
  categoryLabel: string;
  priority?: boolean;
  size?: "default" | "large";
}) {
  const video = parseVideoUrl(item.video_url);
  const [preview, setPreview] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const start = (e: React.PointerEvent) => {
    if (!video || e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    timer.current = setTimeout(() => setPreview(true), HOVER_DELAY_MS);
  };
  const stop = () => {
    clearTimeout(timer.current);
    setPreview(false);
    setLoaded(false);
  };

  return (
    <Link
      href={`/portfolio/${item.slug}`}
      onPointerEnter={start}
      onPointerLeave={stop}
      className="group block focus-visible:outline-offset-4"
    >
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl bg-surface",
          size === "large" ? "aspect-[16/10]" : "aspect-video",
        )}
      >
        <Cover
          src={coverImage(item)}
          alt={item.title}
          priority={priority}
          sizes={
            size === "large"
              ? "(min-width: 768px) 60vw, 100vw"
              : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          }
          className="scale-[1.02] transition-transform duration-[1200ms] ease-cinema group-hover:scale-110"
        />

        {preview && video && (
          <iframe
            src={previewEmbedUrl(video)}
            title=""
            aria-hidden
            tabIndex={-1}
            allow="autoplay; encrypted-media"
            onLoad={() => setTimeout(() => setLoaded(true), 600)}
            className={cn(
              "pointer-events-none absolute left-1/2 top-1/2 h-[140%] w-[140%] -translate-x-1/2 -translate-y-1/2 border-0 transition-opacity duration-700",
              loaded ? "opacity-100" : "opacity-0",
            )}
          />
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg/80 via-bg/10 to-transparent" />

        <div className="absolute left-4 top-4 flex items-center gap-2">
          <span className="rounded-full bg-bg/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] backdrop-blur">
            {categoryLabel}
          </span>
          {video && (
            <span
              className={cn(
                "flex items-center gap-1.5 rounded-full bg-bg/70 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] backdrop-blur transition-opacity",
                preview ? "opacity-100" : "opacity-0 group-hover:opacity-100",
              )}
            >
              <span className="size-1.5 rounded-full bg-accent animate-rec" /> Play
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-xl font-semibold tracking-tight transition-colors group-hover:text-accent sm:text-2xl">
            {item.title}
          </h3>
          {item.client_name && <p className="mt-1 text-sm text-muted">{item.client_name}</p>}
        </div>
        {item.year && <span className="pt-1.5 text-sm tabular-nums text-muted">{item.year}</span>}
      </div>
    </Link>
  );
}
